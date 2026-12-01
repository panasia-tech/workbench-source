#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 内容分发中心（双路线生产：授权搬运二创 + Agent 代码生成动画 -> 抖店/快手/小红书小店挂车 & MCN私域）
核心业务口径：
1. 路线 A（授权搬运二创）：搬运外网（YouTube/X/TikTok）或国内已授权达人/品牌官方素材，必须登记授权类型与授权凭据后才允许入库二创，禁止无授权裸搬；
2. 路线 B（Agent 代码生成动画）：由 Codex/Agent 编写 Remotion / Manim / HTML Canvas / Playwright 录屏脚本，配合千问 Serena 异步后台渲染，保留「主用槽 + 备选槽 A/B」赛马机制，客户/数据不佳一键切备选模版重产；
3. 发布防风控铁律：抖店、快手小店、小红书小店及 MCN 账号严禁调用第三方非官方协议 API 自动发帖，一律走「真机发布」或「AdsPower 本地模拟」。
"""

from __future__ import annotations
import json
import sqlite3

CONTENT_HUB_DDL = """
CREATE TABLE IF NOT EXISTS content_pipelines (
    pipeline_key TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    route_type TEXT NOT NULL CHECK (route_type IN ('licensed_repost', 'agent_code_anim')),
    route_label TEXT NOT NULL DEFAULT '',
    source_or_engine TEXT NOT NULL DEFAULT '',
    source_url TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    license_type TEXT NOT NULL DEFAULT 'self_code' CHECK (license_type IN ('written_auth', 'rev_share', 'cc_by', 'brand_kit', 'self_code')),
    license_proof TEXT NOT NULL DEFAULT '',
    license_expires_at TEXT NOT NULL DEFAULT '长期有效',
    voice_preset TEXT NOT NULL DEFAULT '千问 Serena（官方女声）',
    daily_capacity INTEGER NOT NULL DEFAULT 10,
    target_channels_json TEXT NOT NULL DEFAULT '[]',
    racing_slots_json TEXT NOT NULL DEFAULT '{}',
    active_slot TEXT NOT NULL DEFAULT 'primary' CHECK (active_slot IN ('primary', 'backup_a', 'backup_b')),
    steps_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'racing', 'paused')),
    assigned_staff TEXT NOT NULL DEFAULT '林婷',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    CONSTRAINT chk_licensed_has_proof CHECK (
        route_type != 'licensed_repost'
        OR (license_type IN ('written_auth', 'rev_share', 'cc_by', 'brand_kit') AND length(trim(license_proof)) > 0)
    )
);

CREATE TABLE IF NOT EXISTS content_dispatch_jobs (
    id TEXT PRIMARY KEY,
    job_title TEXT NOT NULL,
    pipeline_key TEXT NOT NULL,
    target_platform TEXT NOT NULL CHECK (target_platform IN ('douyin_shop', 'kuaishou_shop', 'xhs_shop', 'wechat_channels', 'x_twitter', 'bilibili')),
    target_store_name TEXT NOT NULL DEFAULT '',
    dispatch_goal TEXT NOT NULL DEFAULT 'shop_cart' CHECK (dispatch_goal IN ('shop_cart', 'mcn_ip', 'private_funnel')),
    publish_method TEXT NOT NULL DEFAULT 'mobile_real' CHECK (publish_method IN ('mobile_real', 'local_rpa')),
    views_7d INTEGER NOT NULL DEFAULT 0,
    leads_or_orders_7d INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'publishing' CHECK (status IN ('queued', 'producing', 'publishing', 'live', 'archived')),
    assigned_staff TEXT NOT NULL DEFAULT '林婷',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_cp_route_status ON content_pipelines(route_type, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_cdj_platform ON content_dispatch_jobs(target_platform, dispatch_goal, status);
"""

CONTENT_FLOW_STEPS = {
    "licensed_repost": [
        {"step_no": 1, "title": "查授权凭据", "desc": "核对书面授权、CPS分成或品牌官方素材包凭据并建档。", "guard": "无授权凭据严禁入库"},
        {"step_no": 2, "title": "去重深度二创", "desc": "重配千问 Serena 中文旁白、重排镜头节奏并重绘封面。", "guard": "禁止原片直接去水印硬发"},
        {"step_no": 3, "title": "挂商品/私域钩", "desc": "抖店/快手挂小黄车，小红书挂商品卡，MCN 挂主页钩子。", "guard": "一店一窗禁止串平台混发"},
        {"step_no": 4, "title": "真机发布盯转化", "desc": "用一主4副 5G 真机或本地模拟定时发出，追 7 天完播与成交。", "guard": "严禁接第三方非官方发帖 API"},
    ],
    "agent_code_anim": [
        {"step_no": 1, "title": "挑模板脚本", "desc": "Agent 按 SKU 卖点选 Remotion / Manim / SVG 动效源码模板。", "guard": "手绘纸墨/清爽工程风，无萌宠贴纸"},
        {"step_no": 2, "title": "异步合成渲染", "desc": "后台进程批量渲染 16:9 / 9:16 成片并配千问 Serena 语音。", "guard": "耗时渲染全部后台异步跑，不堵对话"},
        {"step_no": 3, "title": "3 槽位赛马挑优", "desc": "主用槽与备选槽 A/B 同跑测点击率，效果差一键切备选模版。", "guard": "7 天无曝光立即切槽不死磕"},
        {"step_no": 4, "title": "直推小店与矩阵", "desc": "成片直发抖店、快手小店、小红书小店及 MCN 引流号。", "guard": "保留可编辑源码便于局部重渲染"},
    ],
}

CONTENT_GOVERNANCE_RULES = [
    {
        "title": "授权搬运先存凭据再二创，禁止无证硬搬",
        "level": "red",
        "detail": "凡引用 YouTube、X(Twitter)、TikTok 或国内达人原片，必须在「授权类型 + 凭据编号/链接」登记后才允许立项，成片须二次配音剪辑并替换封面。",
    },
    {
        "title": "Agent 代码生成动画保留「主用槽 + 备选槽 A/B」赛马",
        "level": "amber",
        "detail": "Remotion / Manim / SVG 动画属于复杂 Agent 工作流，统一配 3 个模板槽位，某条线自然流量或点击率不理想时直接一键切备选槽重出片。",
    },
    {
        "title": "内容分发与 MCN 发帖严禁接非官方协议 API",
        "level": "red",
        "detail": "无论是抖店、快手小店、小红书小店挂车视频，还是 MCN 矩阵号，只允许走「手机 5G 真机」或「AdsPower 本地模拟」，选中 API 一律系统拦截。",
    },
    {
        "title": "动画渲染与 TTS 配音强制异步后台执行",
        "level": "amber",
        "detail": "超过 30 秒的渲染与 Serena 配音任务全部写后台任务日志异步产出，操作员先去盯店铺出单与回复，出片后再抽检上架。",
    },
]

CONTENT_ROUTE_COMPARE = [
    {"dimension": "产能来源", "licensed": "外网/站内授权原片 + 二次配音混剪", "code_anim": "Codex/Agent 编写代码程序化渲染（零实拍成本）"},
    {"dimension": "版权与合规", "licensed": "强依赖书面授权 / 分成 / CC-BY 凭据", "code_anim": "源码与合成成片 100% 原创自持，永久可商业分发"},
    {"dimension": "是否需要赛马", "licensed": "无需复杂模型赛马，只看授权素材原片质量", "code_anim": "必须保留「主用槽 + 备选槽 A/B」按数据一键切换"},
    {"dimension": "重点承接店铺", "licensed": "抖店/快手爆款带货、海外趋势种草、X/油管搬运切片", "code_anim": "虚拟卡券教程、CAD/AI 工具演示、知识与私域科普"},
]

LICENSE_TYPE_LABELS = {
    "written_auth": "书面独家授权",
    "rev_share": "切片CPS分成",
    "cc_by": "CC-BY 署名开源",
    "brand_kit": "官方品牌素材包",
    "self_code": "自研代码 100% 原创",
}


def _make_pipeline(
    pipeline_key: str,
    title: str,
    route_type: str,
    *,
    source_or_engine: str,
    source_url: str = "",
    cover_image: str = "",
    theme_color: str = "#2563EB",
    license_type: str = "self_code",
    license_proof: str = "",
    license_expires_at: str = "长期有效",
    voice_preset: str = "千问 Serena（官方女声）",
    daily_capacity: int = 12,
    target_channels: list[str] | None = None,
    racing_slots: dict | None = None,
    active_slot: str = "primary",
    steps: list[str] | None = None,
    status: str = "active",
    assigned_staff: str = "林婷",
    ops_note: str = "",
    sort_order: int = 10,
) -> dict:
    return {
        "pipeline_key": pipeline_key,
        "title": title,
        "route_type": route_type,
        "route_label": "授权搬运二创" if route_type == "licensed_repost" else "Agent 代码动画",
        "source_or_engine": source_or_engine,
        "source_url": source_url,
        "cover_image": cover_image,
        "theme_color": theme_color,
        "license_type": license_type,
        "license_proof": license_proof,
        "license_expires_at": license_expires_at,
        "voice_preset": voice_preset,
        "daily_capacity": daily_capacity,
        "target_channels": target_channels or [],
        "racing_slots": racing_slots or {},
        "active_slot": active_slot,
        "steps": steps or [],
        "status": status,
        "assigned_staff": assigned_staff,
        "ops_note": ops_note,
        "sort_order": sort_order,
    }


CONTENT_PIPELINES: list[dict] = [
    # ---- 路线 A：授权搬运二创 (5 条) ----
    _make_pipeline(
        "repost_yt_ai_review",
        "YouTube 开源工具与 AI 测评 · 授权切片",
        "licensed_repost",
        source_or_engine="YouTube CC-BY & 博主白名单",
        source_url="https://www.youtube.com/",
        cover_image="/assets/saas_portals/ai_token_hub.webp",
        theme_color="#DC2626",
        license_type="cc_by",
        license_proof="AUTH-YT-CC-2026-01（注明原作者出处 + 邮箱书面确认）",
        license_expires_at="2027-12-31",
        daily_capacity=18,
        target_channels=["小红书小店", "抖店", "B站 MCN"],
        steps=["拉取授权白名单频道新片与英文字幕", "提取痛点片段并替换千问 Serena 中文配音", "重绘竖屏 9:16 封面卡 + 叠加对比角标", "小红书挂商品卡 · 抖店挂小黄车发出"],
        assigned_staff="林婷",
        ops_note="优先挑 3 分钟内实操对比类原片，转化 AI 与虚拟服务成交最稳。",
        sort_order=11,
    ),
    _make_pipeline(
        "repost_x_tech_clips",
        "Twitter (X) 科技与效率短片 · 授权二创",
        "licensed_repost",
        source_or_engine="X 创作者合作协议",
        source_url="https://x.com/",
        cover_image="/assets/opening_portals/xiaohongshu_1.webp",
        theme_color="#0F172A",
        license_type="written_auth",
        license_proof="AUTH-X-2026-04（创作者 DM + 合同附件已归档）",
        license_expires_at="2027-06-30",
        daily_capacity=24,
        target_channels=["X 油条矩阵", "小红书出闲置/小店", "抖音"],
        steps=["每天上午汇总 X 授权创作者爆款短演示", "剪成 30~45 秒快节奏中文解说 + 双语字幕", "同步投喂给 X 矩阵号做公域截流 + 小红书小店", "低完播片段当天归档不再续投"],
        assigned_staff="赵宇",
        ops_note="外网新奇效率插件先在 X 测互动，点赞破百立刻转回小红书小店挂车。",
        sort_order=12,
    ),
    _make_pipeline(
        "repost_tiktok_gadgets",
        "TikTok 桌面好物与收纳实拍 · 书面授权搬运",
        "licensed_repost",
        source_or_engine="TikTok 合作供应链与 MCN 授权池",
        source_url="https://www.douyin.com/",
        cover_image="/assets/opening_portals/douyin_1.webp",
        theme_color="#E11D48",
        license_type="rev_share",
        license_proof="AUTH-TK-CPS-2026-09（供应链工厂官方混剪授权）",
        license_expires_at="2027-09-30",
        daily_capacity=20,
        target_channels=["抖店", "快手小店"],
        steps=["挑工厂授权的高清桌面外设/潮玩实拍原素材", "倒放开头 2 秒抓眼球卡点 + AI 重构文案", "抖店 / 快手小店挂高佣金同款实物链接", "真机 5G 按黄金时段错峰发布"],
        assigned_staff="陈晓雯",
        ops_note="实物货盘搬运严禁原画直接发，必须过节奏重剪与新配音。",
        sort_order=13,
    ),
    _make_pipeline(
        "repost_brand_catering",
        "连锁品牌官方素材库 · 卡券推广授权混剪",
        "licensed_repost",
        source_or_engine="品牌方推广包 & 分销联盟白名单",
        source_url="https://shop.kuaishou.com/",
        cover_image="/assets/opening_portals/kuaishou_1.webp",
        theme_color="#EA580C",
        license_type="brand_kit",
        license_proof="AUTH-BRAND-2026-12（官方分销后台下载授权素材）",
        license_expires_at="长期随活动更新",
        daily_capacity=30,
        target_channels=["快手小店", "抖店", "微信小店"],
        steps=["下载餐饮/茶饮官方授权高清门店与饮品空镜", "叠加今日低价对比贴片 + 阿奇索秒发说明", "分别导出适配快手/抖店/微信小店的竖版成片", "评论区置顶下单教程与售后保障"],
        assigned_staff="林婷",
        ops_note="配合虚拟中心 91 卡券与阿奇索秒发，白天集中推快手与抖店。",
        sort_order=14,
    ),
    _make_pipeline(
        "repost_bilibili_creator",
        "B站工具极客 & 教程分销 · 切片分成授权",
        "licensed_repost",
        source_or_engine="B站合作 UP 主联合分成池",
        source_url="https://www.bilibili.com/",
        cover_image="/assets/saas_portals/live_recorder_saas.webp",
        theme_color="#0284C7",
        license_type="rev_share",
        license_proof="AUTH-BILI-REV-2026-03（7:3 佣金分账协议）",
        license_expires_at="2027-08-31",
        daily_capacity=12,
        target_channels=["抖店（虚拟服务）", "小红书小店", "微信社群"],
        steps=["挑合作 UP 主已授权的长视频拆成 3 个精华痛点片段", "片尾接我司远程排障 / 刷机 / CAD 咨询入口", "按月统计带货/引流成交额给原作者结算 30% 分成", "每条切片保留溯源编号备查"],
        assigned_staff="赵宇",
        ops_note="专门对接高客单技术服务与私域加粉，评论区转化率极高。",
        sort_order=15,
    ),

    # ---- 路线 B：Agent 代码生成动画 (5 条 · 带 3 槽位赛马) ----
    _make_pipeline(
        "code_remotion_sku",
        "Remotion React 编程商品解说动画（赛马主干）",
        "agent_code_anim",
        source_or_engine="Remotion (React Video Code)",
        source_url="https://www.remotion.dev/",
        cover_image="/assets/content_portals/remotion.webp",
        theme_color="#2563EB",
        license_type="self_code",
        license_proof="SELF-CODE-REMOTION-V2",
        daily_capacity=40,
        target_channels=["抖店", "快手小店", "小红书小店", "微信小店"],
        racing_slots={
            "primary": "清爽手绘白板卡（白底黑字 + 动态价格划重点 · Serena 配音）",
            "backup_a": "30 秒极速对比卡片（左右分屏对比原价 vs 到手价 + 秒发演示）",
            "backup_b": "微信聊天实景气泡剧场（痛点提问 → 当场搞定售后闭环）",
        },
        active_slot="primary",
        steps=["输入商品标题、3 个卖点与到手价 JSON", "Agent 自动填参生成 Remotion TSX 分镜代码", "后台异步渲染 MP4 + 千问 Serena 合成配音", "对比 3 组赛马模板点击率，自动淘汰低点击版"],
        status="racing",
        assigned_staff="林婷",
        ops_note="主力全自动化流水线：1 个商品脚本 2 分钟批产 3 个版本投不同门店测图。",
        sort_order=21,
    ),
    _make_pipeline(
        "code_manim_whiteboard",
        "Manim 纸墨手绘流程图与原理科普动画",
        "agent_code_anim",
        source_or_engine="Manim Python 动画引擎",
        source_url="https://www.manim.community/",
        cover_image="/assets/content_portals/manim.webp",
        theme_color="#0F766E",
        license_type="self_code",
        license_proof="SELF-CODE-MANIM-V1",
        daily_capacity=15,
        target_channels=["X 油条主 IP", "小红书行家", "视频号"],
        racing_slots={
            "primary": "纸墨白底工程手绘流（流程图连线 + 红笔圈重点）",
            "backup_a": "黑板粉笔极客推导版（适合技术排障 / 刷机原理科普）",
            "backup_b": "紧凑阶梯卡片版（45 秒 4 步一镜到底讲清避坑）",
        },
        active_slot="primary",
        steps=["用 Markdown 写清业务步骤或技术排障原理", "Agent 编译为 Manim Python 场景脚本", "异步渲染干净矢量动画并叠 Serena 解说", "发至 MCN 主 IP 与小红书笔记沉淀高粘性私域粉"],
        status="racing",
        assigned_staff="周安",
        ops_note="完全遵守清爽纸墨风，严禁叠加萌宠贴纸，专门用来立「专业靠谱专家」人设。",
        sort_order=22,
    ),
    _make_pipeline(
        "code_svg_carousel",
        "SVG / Canvas 代码动效卡与小红书多图笔记引擎",
        "agent_code_anim",
        source_or_engine="HTML Canvas + SVG 程序化动效",
        source_url="https://github.com/remotion-dev/remotion",
        cover_image="",
        theme_color="#7C3AED",
        license_type="self_code",
        license_proof="SELF-CODE-CANVAS-SVG",
        daily_capacity=60,
        target_channels=["小红书小店", "小红书出闲置", "X 图文"],
        racing_slots={
            "primary": "极简大字高对比首图（白底大黑字 + 核心省钱数字标红）",
            "backup_a": "清单打勾手账卡片（3~5 步实操清单图，收藏率最高）",
            "backup_b": "动态滚动 GIF / 6 秒微动效封面",
        },
        active_slot="primary",
        steps=["抽取商品或私域引流钩子的核心 3 句话", "代码批量导出 3:4 小红书首图 + 4 页步骤长图", "同步输出 15 秒微动效视频版发抖快", "每天凌晨后台跑完，早 9 点直接发布"],
        assigned_staff="林婷",
        ops_note="代码一次渲染 60 套不重样配色，彻底解决搬货首图同质化限流。",
        sort_order=23,
    ),
    _make_pipeline(
        "code_playwright_demo",
        "Playwright / Headless 自动实操录屏配音流水线",
        "agent_code_anim",
        source_or_engine="Playwright 自动录屏 + FFmpeg 剪辑",
        source_url="https://www.capcut.cn/",
        cover_image="/assets/saas_portals/jianying_batch.webp",
        theme_color="#D97706",
        license_type="self_code",
        license_proof="SELF-CODE-PW-RECORDER",
        daily_capacity=20,
        target_channels=["抖店（工具服务）", "小红书小店", "工作台教程"],
        racing_slots={
            "primary": "真实操作录屏 + 红色光标圈注（按步骤 00:00 直入操作）",
            "backup_a": "画中画先结果后过程版（开头 3 秒先亮成功结果画面）",
            "backup_b": "双倍速快进实录版（25 秒极速演示搞定全流程）",
        },
        active_slot="backup_a",
        steps=["写好脱敏页面操作脚本自动录制 1080P 画面", "FFmpeg 自动裁掉加载等待空白帧，压缩至 35 秒内", "叠加手绘高亮圈注框与 Serena 配音", "既发前台小店商品详情，也同步回工作台做客服售后片"],
        status="racing",
        assigned_staff="赵宇",
        ops_note="一鱼两吃：同套自动录屏同时服务外网引流视频与客户售后 1 分钟指引。",
        sort_order=24,
    ),
    _make_pipeline(
        "code_ai_storyboard_pool",
        "AI 编剧 + image2image 首尾帧代码剪辑池（Serena配音）",
        "agent_code_anim",
        source_or_engine="Qwen TTS + image2image + FFmpeg 代码合成",
        source_url="https://bailian.console.aliyun.com/",
        cover_image="/assets/saas_portals/qwen_tts_pool.webp",
        theme_color="#4F46E5",
        license_type="self_code",
        license_proof="SELF-CODE-AI-STORYBOARD",
        daily_capacity=25,
        target_channels=["抖店", "快手小店", "X / 油管矩阵"],
        racing_slots={
            "primary": "官方 Serena 女声冷静实操口播 + 实景/AI 洗图混剪",
            "backup_a": "紧凑字幕节奏卡点版（无长口播，纯大字幕+音效抓完播）",
            "backup_b": "双语字幕同步出海版（1 套代码同时产中文与英文两版）",
        },
        active_slot="primary",
        steps=["复用 SaaS 中心 image2image 洗过的产品图", "代码自动编排平移动效与缩放转场", "千问百炼异步合成 Serena 旁白与 SRV 字幕", "生成中文+英文双版分别投国内三小店与海外 X"],
        assigned_staff="陈晓雯",
        ops_note="专门把原本静止的产品图做成动态短视频，适合没有实拍原片的虚拟与实物款。",
        sort_order=25,
    ),
]


CONTENT_DISPATCH_JOBS: list[dict] = [
    {
        "id": "job-dy-01",
        "job_title": "抖店·咖啡奶茶秒发券 Remotion 每日批产挂车",
        "pipeline_key": "code_remotion_sku",
        "target_platform": "douyin_shop",
        "target_store_name": "青川餐饮权益抖店1号",
        "dispatch_goal": "shop_cart",
        "publish_method": "mobile_real",
        "views_7d": 38400,
        "leads_or_orders_7d": 146,
        "status": "live",
        "assigned_staff": "林婷",
        "notes": "主用槽清爽白板卡日均带来 20+ 小黄车订单，全自动接阿奇索发货。",
    },
    {
        "id": "job-ks-02",
        "job_title": "快手小店·官方授权美食混剪日更挂车",
        "pipeline_key": "repost_brand_catering",
        "target_platform": "kuaishou_shop",
        "target_store_name": "星河快手权益小店",
        "dispatch_goal": "shop_cart",
        "publish_method": "mobile_real",
        "views_7d": 26900,
        "leads_or_orders_7d": 112,
        "status": "live",
        "assigned_staff": "陈晓雯",
        "notes": "用快手真机 5G 午晚高峰发出，单条转化稳定在 15~25 单。",
    },
    {
        "id": "job-xhs-03",
        "job_title": "小红书小店·SVG 大字清单卡片 + 出闲置双发",
        "pipeline_key": "code_svg_carousel",
        "target_platform": "xhs_shop",
        "target_store_name": "青川好物小红书店",
        "dispatch_goal": "shop_cart",
        "publish_method": "mobile_real",
        "views_7d": 19200,
        "leads_or_orders_7d": 68,
        "status": "live",
        "assigned_staff": "林婷",
        "notes": "小红书千帆挂载商品卡 + 评论区置顶售后直达企微。",
    },
    {
        "id": "job-mcn-04",
        "job_title": "X 油条矩阵·外网 AI 工具授权切片早晚截流",
        "pipeline_key": "repost_x_tech_clips",
        "target_platform": "x_twitter",
        "target_store_name": "X 先锋矩阵组（12号）",
        "dispatch_goal": "private_funnel",
        "publish_method": "local_rpa",
        "views_7d": 64500,
        "leads_or_orders_7d": 215,
        "status": "live",
        "assigned_staff": "赵宇",
        "notes": "统一 AdsPower 本地模拟定时发布，主页 Link 跳转导流至私域。",
    },
    {
        "id": "job-mcn-05",
        "job_title": "MCN 主 IP·Manim 工程原理科普长视频周更",
        "pipeline_key": "code_manim_whiteboard",
        "target_platform": "wechat_channels",
        "target_store_name": "泛亚工具实验室（视频号）",
        "dispatch_goal": "mcn_ip",
        "publish_method": "mobile_real",
        "views_7d": 14800,
        "leads_or_orders_7d": 54,
        "status": "publishing",
        "assigned_staff": "周安",
        "notes": "用纸墨动画树立专业心智，视频号主页挂企微加粉名片。",
    },
    {
        "id": "job-dy-06",
        "job_title": "抖店·CAD/系统排障 Playwright 实操录屏挂车",
        "pipeline_key": "code_playwright_demo",
        "target_platform": "douyin_shop",
        "target_store_name": "智绘工程技术抖店",
        "dispatch_goal": "shop_cart",
        "publish_method": "mobile_real",
        "views_7d": 11200,
        "leads_or_orders_7d": 39,
        "status": "producing",
        "assigned_staff": "赵宇",
        "notes": "已切换至备选槽 A（开头先放成功截图），观察未来 7 天点击变化。",
    },
]


def ensure_content_hub_seeded(conn: sqlite3.Connection) -> None:
    """幂等初始化内容分发中心（10 条双路线流水线 + 6 条分发任务）"""
    conn.executescript(CONTENT_HUB_DDL)
    for p in CONTENT_PIPELINES:
        conn.execute(
            """INSERT INTO content_pipelines (
                pipeline_key, title, route_type, route_label, source_or_engine, source_url,
                cover_image, theme_color, license_type, license_proof, license_expires_at,
                voice_preset, daily_capacity, target_channels_json, racing_slots_json,
                active_slot, steps_json, status, assigned_staff, ops_note, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(pipeline_key) DO UPDATE SET
                title = excluded.title,
                route_type = excluded.route_type,
                route_label = excluded.route_label,
                source_or_engine = excluded.source_or_engine,
                source_url = excluded.source_url,
                cover_image = CASE
                    WHEN COALESCE(content_pipelines.cover_image, '') = '' THEN excluded.cover_image
                    ELSE content_pipelines.cover_image
                END,
                theme_color = excluded.theme_color,
                license_type = excluded.license_type,
                license_proof = excluded.license_proof,
                license_expires_at = excluded.license_expires_at,
                voice_preset = excluded.voice_preset,
                target_channels_json = excluded.target_channels_json,
                racing_slots_json = excluded.racing_slots_json,
                steps_json = excluded.steps_json,
                sort_order = excluded.sort_order""",
            (
                p["pipeline_key"], p["title"], p["route_type"], p["route_label"],
                p["source_or_engine"], p["source_url"], p["cover_image"], p["theme_color"],
                p["license_type"], p["license_proof"], p["license_expires_at"], p["voice_preset"],
                p["daily_capacity"],
                json.dumps(p["target_channels"], ensure_ascii=False),
                json.dumps(p["racing_slots"], ensure_ascii=False),
                p["active_slot"],
                json.dumps(p["steps"], ensure_ascii=False),
                p["status"], p["assigned_staff"], p["ops_note"], p["sort_order"],
            ),
        )
    job_cnt = conn.execute("SELECT COUNT(*) FROM content_dispatch_jobs").fetchone()[0]
    if job_cnt == 0:
        for j in CONTENT_DISPATCH_JOBS:
            conn.execute(
                """INSERT INTO content_dispatch_jobs (
                    id, job_title, pipeline_key, target_platform, target_store_name,
                    dispatch_goal, publish_method, views_7d, leads_or_orders_7d,
                    status, assigned_staff, notes
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    j["id"], j["job_title"], j["pipeline_key"], j["target_platform"],
                    j["target_store_name"], j["dispatch_goal"], j["publish_method"],
                    j["views_7d"], j["leads_or_orders_7d"], j["status"],
                    j["assigned_staff"], j["notes"],
                ),
            )
    conn.commit()


def validate_new_content_pipeline(conn: sqlite3.Connection, body: dict) -> dict:
    """校验新建内容生产线：授权搬运必须有合法授权类型与凭据，严禁无证搬运"""
    ensure_content_hub_seeded(conn)
    pkey = (body.get("pipeline_key") or "").strip().lower()
    title = (body.get("title") or "").strip()
    route_type = (body.get("route_type") or "").strip()
    if not pkey or not title:
        raise ValueError("请填写流水线英文标识与标题")
    if route_type not in ("licensed_repost", "agent_code_anim"):
        raise ValueError("制作路线必须是授权搬运 (licensed_repost) 或代码生成动画 (agent_code_anim)")

    license_type = (body.get("license_type") or ("written_auth" if route_type == "licensed_repost" else "self_code")).strip()
    license_proof = (body.get("license_proof") or "").strip()
    if route_type == "licensed_repost":
        if license_type not in ("written_auth", "rev_share", "cc_by", "brand_kit"):
            raise ValueError("硬规拦截：授权搬运路线必须选择合法授权类型（written_auth/rev_share/cc_by/brand_kit）")
        if not license_proof:
            raise ValueError("硬规拦截：搬运外部内容必须填写授权凭据号或授权函链接，严禁无授权裸搬！")

    try:
        daily_cap = max(1, int(body.get("daily_capacity", 10) or 10))
    except (TypeError, ValueError) as exc:
        raise ValueError("日产能条数必须为正整数") from exc

    channels = body.get("target_channels")
    if isinstance(channels, str):
        channels = [x.strip() for x in channels.replace("，", ",").split(",") if x.strip()]
    elif not isinstance(channels, list):
        channels = ["抖店", "快手小店", "小红书小店"]

    racing_slots = body.get("racing_slots")
    if not isinstance(racing_slots, dict) and route_type == "agent_code_anim":
        racing_slots = {
            "primary": "清爽手绘主模板（千问 Serena 配音）",
            "backup_a": "30 秒强对比快节奏备选槽",
            "backup_b": "步骤清单微动效备选槽",
        }

    return {
        "pipeline_key": pkey,
        "title": title,
        "route_type": route_type,
        "route_label": "授权搬运二创" if route_type == "licensed_repost" else "Agent 代码动画",
        "source_or_engine": (body.get("source_or_engine") or ("合作授权原片池" if route_type == "licensed_repost" else "Remotion / 代码引擎")).strip(),
        "source_url": (body.get("source_url") or "").strip(),
        "cover_image": (body.get("cover_image") or "").strip(),
        "theme_color": (body.get("theme_color") or "#2563EB").strip(),
        "license_type": license_type,
        "license_proof": license_proof or "SELF-CODE-CUSTOM",
        "license_expires_at": (body.get("license_expires_at") or "长期有效").strip(),
        "voice_preset": (body.get("voice_preset") or "千问 Serena（官方女声）").strip(),
        "daily_capacity": daily_cap,
        "target_channels": channels,
        "racing_slots": racing_slots or {},
        "active_slot": "primary",
        "steps": body.get("steps") if isinstance(body.get("steps"), list) else [],
        "status": "racing" if route_type == "agent_code_anim" else "active",
        "assigned_staff": (body.get("assigned_staff") or "林婷").strip(),
        "ops_note": (body.get("ops_note") or "").strip(),
    }


def validate_new_dispatch_job(conn: sqlite3.Connection, body: dict) -> dict:
    """校验新建分发任务：抖店/快手/小红书/MCN严禁选用非官方 API 发布"""
    ensure_content_hub_seeded(conn)
    title = (body.get("job_title") or "").strip()
    pkey = (body.get("pipeline_key") or "").strip()
    target_plat = (body.get("target_platform") or "douyin_shop").strip()
    goal = (body.get("dispatch_goal") or "shop_cart").strip()
    method = (body.get("publish_method") or "mobile_real").strip()
    if not title or not pkey:
        raise ValueError("请填写分发任务名称并关联内容流水线")
    if method == "api" or method not in ("mobile_real", "local_rpa"):
        raise ValueError("硬规拦截：短视频与社媒分发严禁使用第三方协议 API 发帖，只允许「手机真机」或「本地 RPA 模拟」！")
    if target_plat not in ("douyin_shop", "kuaishou_shop", "xhs_shop", "wechat_channels", "x_twitter", "bilibili"):
        raise ValueError("不支持的目标分发平台")
    if goal not in ("shop_cart", "mcn_ip", "private_funnel"):
        raise ValueError("无效的分发目标类型")
    row = conn.execute("SELECT pipeline_key FROM content_pipelines WHERE pipeline_key = ?", (pkey,)).fetchone()
    if not row:
        raise ValueError("所选内容流水线不存在")
    return {
        "job_title": title,
        "pipeline_key": pkey,
        "target_platform": target_plat,
        "target_store_name": (body.get("target_store_name") or "待分配店铺/账号").strip(),
        "dispatch_goal": goal,
        "publish_method": method,
        "assigned_staff": (body.get("assigned_staff") or "林婷").strip(),
        "notes": (body.get("notes") or "").strip(),
    }


def _loads_safe(val: str | None, default):
    if not val:
        return default
    try:
        return json.loads(val)
    except Exception:
        return default


def build_content_hub_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    """构建 /api/bootstrap 使用的内容分发中心全量数据"""
    ensure_content_hub_seeded(conn)
    if viewer_role == "gm_office":
        return {}

    p_rows = conn.execute(
        "SELECT * FROM content_pipelines ORDER BY route_type DESC, sort_order ASC, pipeline_key ASC"
    ).fetchall()
    pipelines = []
    licensed_cnt = 0
    anim_cnt = 0
    daily_total = 0
    for r in p_rows:
        if r["route_type"] == "licensed_repost":
            licensed_cnt += 1
        else:
            anim_cnt += 1
        daily_total += r["daily_capacity"]
        pipelines.append({
            "pipeline_key": r["pipeline_key"],
            "title": r["title"],
            "route_type": r["route_type"],
            "route_label": r["route_label"],
            "source_or_engine": r["source_or_engine"],
            "source_url": r["source_url"],
            "cover_image": r["cover_image"],
            "theme_color": r["theme_color"],
            "license_type": r["license_type"],
            "license_label": LICENSE_TYPE_LABELS.get(r["license_type"], r["license_type"]),
            "license_proof": r["license_proof"],
            "license_expires_at": r["license_expires_at"],
            "voice_preset": r["voice_preset"],
            "daily_capacity": r["daily_capacity"],
            "target_channels": _loads_safe(r["target_channels_json"], []),
            "racing_slots": _loads_safe(r["racing_slots_json"], {}),
            "active_slot": r["active_slot"],
            "steps": _loads_safe(r["steps_json"], []),
            "status": r["status"],
            "assigned_staff": r["assigned_staff"],
            "ops_note": r["ops_note"],
            "sort_order": r["sort_order"],
            "updated_at": r["updated_at"],
        })

    j_rows = conn.execute(
        "SELECT * FROM content_dispatch_jobs ORDER BY CASE status WHEN 'live' THEN 1 WHEN 'publishing' THEN 2 WHEN 'producing' THEN 3 ELSE 4 END, id ASC"
    ).fetchall()
    jobs = [dict(jr) for jr in j_rows]

    return {
        "viewer_role": viewer_role,
        "pipelines": pipelines,
        "jobs": jobs,
        "flow_steps": CONTENT_FLOW_STEPS,
        "governance_rules": CONTENT_GOVERNANCE_RULES,
        "route_compare": CONTENT_ROUTE_COMPARE,
        "summary": {
            "pipeline_count": len(pipelines),
            "licensed_count": licensed_cnt,
            "code_anim_count": anim_cnt,
            "job_count": len(jobs),
            "daily_capacity_total": daily_total,
        },
    }
