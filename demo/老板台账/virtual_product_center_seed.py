#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 虚拟产品中心（自动发卡平台评分 · 阿奇索 × 91卡券 × 卡盟供货链路）
涵盖：
1. 阿奇索（自动发货总控）、91卡券仓库（多店共享库存/对接上游货源）、阿奇索开放平台（AppId/Secret/Sign）、亿乐/彩虹卡盟供货池；
2. 国内商业发卡 SaaS（链动小铺 / 16688鲸发卡 / 数卡5188 / 云猫寄售 / 发卡啦等）；
3. 开源自建系统（独角数卡 Dujiao-Next / 异次元 ACG-Faka / 红盟云卡）；
4. 合规工具与创作变现（码速达 / 爱发电 / 面包多）；
5. 海外数字变现与查封禁区（Whop / Lemon Squeezy 2027关停迁移公告 / Paddle / Gumroad / Sell.app / Sellix查封禁区 / Shoppy高危禁区）。
硬防呆规则：
- 严禁启用已查封或高危清退平台（Sellix/Billgang/Sellpass、Shoppy.gg）；
- 对中小卡盟（亿乐/彩虹协议）单卡盟预存余额与额度上限强制锁死 ≤ 500 元，实行“随用随充 + 备选源一键切换”。
"""

from __future__ import annotations
import json
import sqlite3
import uuid

SMALL_KAMENG_KEYS = ("kameng_yile", "kameng_rainbow")
BANNED_VIRTUAL_KEYS = ("sellix_blocked", "shoppy_blocked")
SMALL_KAMENG_MAX_YUAN = 500

VIRTUAL_CENTER_DDL = """
CREATE TABLE IF NOT EXISTS virtual_platforms (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    category_key TEXT NOT NULL CHECK (category_key IN ('agiso_kameng', 'domestic_saas', 'open_source', 'compliant_tools', 'overseas_and_risk')),
    category_name TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    cover_mode TEXT NOT NULL DEFAULT 'arch_card' CHECK (cover_mode IN ('official_web', 'arch_card')),
    cover_image TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL DEFAULT '',
    open_doc_url TEXT NOT NULL DEFAULT '',
    score_total REAL NOT NULL DEFAULT 0.0,
    heat_level TEXT NOT NULL DEFAULT 'high' CHECK (heat_level IN ('core', 'high', 'medium', 'low', 'banned')),
    risk_grade TEXT NOT NULL DEFAULT 'safe' CHECK (risk_grade IN ('safe', 'caution', 'blocked')),
    fee_summary TEXT NOT NULL DEFAULT '',
    settlement_cycle TEXT NOT NULL DEFAULT '',
    best_for TEXT NOT NULL DEFAULT '',
    scores_json TEXT NOT NULL DEFAULT '{}',
    pros_json TEXT NOT NULL DEFAULT '[]',
    cons_json TEXT NOT NULL DEFAULT '[]',
    setup_steps_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    arch_badges_json TEXT NOT NULL DEFAULT '[]',
    boss_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS virtual_supply_routes (
    id TEXT PRIMARY KEY,
    route_name TEXT NOT NULL,
    sku_category TEXT NOT NULL,
    sales_channels TEXT NOT NULL DEFAULT '',
    delivery_engine_key TEXT NOT NULL REFERENCES virtual_platforms(platform_key) ON DELETE RESTRICT,
    warehouse_middleware TEXT NOT NULL DEFAULT '91卡券仓库',
    upstream_source_key TEXT NOT NULL REFERENCES virtual_platforms(platform_key) ON DELETE RESTRICT,
    backup_source_key TEXT REFERENCES virtual_platforms(platform_key) ON DELETE SET NULL,
    active_source TEXT NOT NULL DEFAULT 'primary' CHECK (active_source IN ('primary', 'backup')),
    prepaid_balance_yuan INTEGER NOT NULL DEFAULT 0,
    prepaid_cap_yuan INTEGER NOT NULL DEFAULT 500,
    failover_status TEXT NOT NULL DEFAULT 'ready' CHECK (failover_status IN ('ready', 'switched', 'paused')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    CONSTRAINT chk_route_small_kameng_cap CHECK (
        NOT (upstream_source_key IN ('kameng_yile', 'kameng_rainbow')
             AND (prepaid_balance_yuan > 500 OR prepaid_cap_yuan > 500))
    )
);

CREATE INDEX IF NOT EXISTS idx_virtual_platforms_cat ON virtual_platforms(category_key, sort_order);
CREATE INDEX IF NOT EXISTS idx_virtual_routes_source ON virtual_supply_routes(upstream_source_key, failover_status);
"""


VIRTUAL_CATEGORIES = [
    {"key": "all", "label": "全部平台与渠道", "short": "全部"},
    {"key": "agiso_kameng", "label": "阿奇索 & 卡盟供货枢纽", "short": "阿奇索/卡盟"},
    {"key": "domestic_saas", "label": "国内商业发卡 SaaS", "short": "国内SaaS"},
    {"key": "open_source", "label": "开源自建发卡系统", "short": "开源自建"},
    {"key": "compliant_tools", "label": "合规工具与创作变现", "short": "合规/创作"},
    {"key": "overseas_and_risk", "label": "海外变现 & 高危禁区", "short": "海外/禁区"},
]


AGISO_KAMENG_PIPELINE_STAGES = [
    {
        "step_no": 1,
        "title": "全渠道接单监听",
        "actor": "买家付款 -> 阿奇索",
        "summary": "淘宝、拼多多、闲鱼、抖店、快手、小红书、微信小店付款瞬间触发抓单",
        "rule": "只收软件月租，不抽 GMV 流水",
    },
    {
        "step_no": 2,
        "title": "91卡券统一库存路由",
        "actor": "91卡券总仓",
        "summary": "全平台多店共用一个卡密库存池，优先扣自有/一级直连货源，防超卖",
        "rule": "中小卡盟单仓预存硬锁 ≤ ¥500",
    },
    {
        "step_no": 3,
        "title": "卡密 / 自助页 / API 发货",
        "actor": "自动回传交付",
        "summary": "聊天框自动发卡密、自动发『自助提货链接』、或 Open API Webhook 回调脚本执行",
        "rule": "AppId + Secret + Sign 验签防重放",
    },
    {
        "step_no": 4,
        "title": "缺货异常一键切备",
        "actor": "备选供货池兜底",
        "summary": "主卡盟缺货或接口超时，台账一键切换至备选货源（backup_source），不卡单不退款",
        "rule": "严禁接 Sellix / Shoppy 高危渠道",
    },
]


PERSONA_DECISION_MATRIX = [
    {
        "persona": "泛亚日用标品（餐饮券/电影票）",
        "recommended": "阿奇索 + 91卡券仓库 + 一级直连",
        "why": "不抽 GMV 流水，多店共用卡密库防超卖；搭配餐饮/影院一级券源 3 步极速闭环",
        "tone": "core",
    },
    {
        "persona": "多店工具服务（刷机/消虚拟化）",
        "recommended": "阿奇索（自助提货）+ 开放平台 API",
        "why": "下单自动推预约链接与操作指南，减少人工重复回复，异常随时切备选链路",
        "tone": "core",
    },
    {
        "persona": "小额试水卡密（点卡/短效会员）",
        "recommended": "91卡券对接亿乐/彩虹卡盟（≤¥500）",
        "why": "先拿现成批发货源测试转化；单卡盟严格卡死 ≤ 500 元预存，随用随充防风险",
        "tone": "caution",
    },
    {
        "persona": "中高频国内虚拟 SaaS 托管",
        "recommended": "16688(鲸发卡) / 链动小铺",
        "why": "免搭服务器，自带支付接口与黑名单防刷；注意核实持牌清分凭证与提现周期",
        "tone": "safe",
    },
    {
        "persona": "懂技术自建私域发卡站",
        "recommended": "ACG-Faka 3.8+ / Dujiao-Next",
        "why": "费率仅付支付通道（0.6%起），无平台抽成（注：原 DujiaoKa 已于 2026-10 归档，选活跃分支）",
        "tone": "safe",
    },
    {
        "persona": "内容创作者 / 教程与 AI 模板",
        "recommended": "爱发电 / 面包多 / 码速达",
        "why": "适合电子书、会员订阅与轻量合规数字作品分发，平台风控极低",
        "tone": "safe",
    },
    {
        "persona": "海外数字商品 / SaaS 全球收款",
        "recommended": "Whop / Paddle（避开 Lemon 新注）",
        "why": "Whop 适合海外社区订阅，Paddle 代扣全球税；Lemon 已公告 2027-03 关停迁移至 Stripe",
        "tone": "safe",
    },
]


RISK_CHECKLIST = [
    {
        "title": "资金跑路与超额预存红线",
        "level": "red",
        "detail": "中小发卡网与个人卡盟严禁存放大额预付款。我司对亿乐/彩虹等中小卡盟实行“单仓预存硬上限 ≤ ¥500、随用随充、日结清账”，触发超限系统直接拦截。",
    },
    {
        "title": "高危查封禁区一票否决",
        "level": "red",
        "detail": "Sellix / Billgang / Sellpass 已于 2026-08 被美国司法部/FBI 查封关停；Shoppy.gg 因高灰产率极易冻资。台账禁止将这两类列入任何供货路线。",
    },
    {
        "title": "91卡券签名防重放与超卖校验",
        "level": "amber",
        "detail": "对接标准货源/自有货源接口时，必须启用 AppId + Secret + Sign（MD5/Timestamp）验签与库存原子扣减，禁止直接裸跑无鉴权 Webhook。",
    },
    {
        "title": "第三方停服/归档动态跟踪",
        "level": "amber",
        "detail": "Lemon Squeezy 官网已挂出停止新注册及 2027-03-31 关停公告；独角数卡原仓已归档。发单选品前先在「虚拟产品中心」看实景官网快照与公告栏。",
    },
]


def _make_platform(
    platform_key: str,
    platform_name: str,
    category_key: str,
    category_name: str,
    *,
    theme_color: str = "#2563EB",
    cover_mode: str = "arch_card",
    cover_image: str = "",
    official_url: str = "",
    open_doc_url: str = "",
    score_total: float = 4.0,
    heat_level: str = "high",
    risk_grade: str = "safe",
    fee_summary: str = "",
    settlement_cycle: str = "",
    best_for: str = "",
    scores: dict | None = None,
    pros: list[str] | None = None,
    cons: list[str] | None = None,
    setup_steps: list[str] | None = None,
    tutorial_videos: list[dict] | None = None,
    arch_badges: list[str] | None = None,
    boss_note: str = "",
    sort_order: int = 10,
) -> dict:
    return {
        "platform_key": platform_key,
        "platform_name": platform_name,
        "category_key": category_key,
        "category_name": category_name,
        "theme_color": theme_color,
        "cover_mode": cover_mode,
        "cover_image": cover_image,
        "official_url": official_url,
        "open_doc_url": open_doc_url,
        "score_total": float(score_total),
        "heat_level": heat_level,
        "risk_grade": risk_grade,
        "fee_summary": fee_summary,
        "settlement_cycle": settlement_cycle,
        "best_for": best_for,
        "scores": scores or {
            "settlement_stability": 4,
            "fee_cost": 4,
            "compliance_risk": 4,
            "traffic_convert": 4,
            "automation_api": 4,
        },
        "pros": pros or [],
        "cons": cons or [],
        "setup_steps": setup_steps or [],
        "tutorial_videos": tutorial_videos or [],
        "arch_badges": arch_badges or [],
        "boss_note": boss_note,
        "sort_order": sort_order,
    }


VIRTUAL_PLATFORMS: list[dict] = [
    # ---- 1. 阿奇索 & 卡盟供货枢纽 (agiso_kameng) ----
    _make_platform(
        "agiso",
        "阿奇索 · 自动发货总控",
        "agiso_kameng",
        "阿奇索 & 卡盟供货枢纽",
        theme_color="#2563EB",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/agiso.webp",
        official_url="https://www.agiso.com/",
        open_doc_url="https://www.agiso.com/detail/378",
        score_total=4.7,
        heat_level="core",
        risk_grade="safe",
        fee_summary="软件月租/年租（约¥15~45/店/月），0 流水抽成",
        settlement_cycle="电商平台原路结算（无二清滞留）",
        best_for="淘宝/天猫/拼多多/闲鱼/抖店/小红书/微信小店全渠道秒发总控",
        scores={"settlement_stability": 5, "fee_cost": 5, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 5},
        pros=[
            "电商平台资金原路走官方店，阿奇索不经手货款、0 GMV 抽成",
            "一个工作台打通淘系/拼多多/闲鱼/抖店/小红书/快手，避免多套发卡脚本割裂",
            "支持聊天下发卡密、自助提货网页与发货前置核验话术",
        ],
        cons=[
            "闲鱼/小红书等部分渠道需配合挂机或鱼店长桌面助手维持在线状态",
            "需要按店铺数量订购授权或奇豆（接口/短信补单）",
        ],
        setup_steps=[
            "在阿奇索官方后台绑定各平台店铺授权（淘宝/拼多多/闲鱼/抖店）",
            "商品模板绑定对应『91卡券库存』或『阿奇索自助提货链接』",
            "开启付款即发、防重复发货与异常人工接管提醒",
        ],
        tutorial_videos=[
            {
                "id": "vid-agiso-91",
                "channel": "bilibili",
                "title": "91卡券小程序操作回库卡密 - 阿奇索官方小课堂",
                "author": "阿奇索小课堂",
                "duration": "00:44",
                "raw_url": "https://www.bilibili.com/video/BV1mAa6zsEfv/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1mAa6zsEfv&page=1&high_quality=1&autoplay=0",
                "scope": "阿奇索与91卡券回库实操",
                "review_status": "official",
                "verify_record": "官方频道实操短片 · 已核验可用",
            },
            {
                "id": "vid-agiso-doc",
                "channel": "official",
                "title": "阿奇索官方帮助中心：自动发货与卡密配置图文指南",
                "author": "阿奇索官网文档",
                "duration": "官方图文",
                "raw_url": "https://www.agiso.com/detail/378",
                "embed_url": "",
                "scope": "全平台商品配置规则",
                "review_status": "official",
                "verify_record": "agiso.com 官方直链",
            },
        ],
        arch_badges=["淘宝/拼多多/闲鱼", "0 GMV抽成", "全渠道总控"],
        boss_note="泛亚所有电商平台店铺发货唯一总控枢纽；卡券/电影票/工具服务一律先接阿奇索再分发。",
        sort_order=1,
    ),
    _make_platform(
        "kami91",
        "91卡券仓库 · 统一库存路由",
        "agiso_kameng",
        "阿奇索 & 卡盟供货枢纽",
        theme_color="#1D4ED8",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/kami91.webp",
        official_url="https://mai.91kami.com/",
        open_doc_url="https://open.agiso.com/",
        score_total=4.6,
        heat_level="core",
        risk_grade="safe",
        fee_summary="共享库存免费接入；超额 API/短信消耗奇豆",
        settlement_cycle="库存路由层（不经手卖家货款）",
        best_for="多平台多店铺共享卡密库存池 · 自动防超卖 · 备选货源一键切换",
        scores={"settlement_stability": 5, "fee_cost": 5, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 5},
        pros=[
            "淘宝+拼多多+闲鱼十家店共用同一套 91 卡券库，再也不用人工拆分成十份发卡表",
            "同时兼容「本地录入卡密库」、「自有货源直连 API」与「标准货源（对接卡盟）」",
            "卡券被退款时支持按单一键回库，降低错删损益",
        ],
        cons=[
            "初次配置『自有货源回调协议』需要看清 AppId / Secret 与商品映射编码",
            "奇豆不足时会自动限制接口补单与短信提醒，需提前留意余量预警",
        ],
        setup_steps=[
            "用阿奇索同账号登录 mai.91kami.com，把所有在售店铺一次性授权进仓",
            "新建卡券类目或绑定上游 API 供货编码（同时填好 backup 备用供货源）",
            "启用库存低水位微信告警 + 奇豆余量通知",
        ],
        tutorial_videos=[
            {
                "id": "vid-kami91-bili",
                "channel": "bilibili",
                "title": "91卡券小程序回库卡密与库存管理演示",
                "author": "阿奇索小课堂",
                "duration": "00:44",
                "raw_url": "https://www.bilibili.com/video/BV1mAa6zsEfv/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1mAa6zsEfv&page=1&high_quality=1&autoplay=0",
                "scope": "91卡券仓库后台",
                "review_status": "official",
                "verify_record": "官方小课堂实录",
            }
        ],
        arch_badges=["多店共用1仓", "防超卖原子扣减", "备选源热切换"],
        boss_note="把「店铺端」和「货源端」彻底解耦的关键中间件；上游哪个卡盟断货就切备用仓，店铺链接不用改。",
        sort_order=2,
    ),
    _make_platform(
        "agiso_open",
        "阿奇索开放平台 · Open API",
        "agiso_kameng",
        "阿奇索 & 卡盟供货枢纽",
        theme_color="#0F172A",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/agiso_open.webp",
        official_url="https://open.agiso.com/",
        open_doc_url="https://open.agiso.com/",
        score_total=4.6,
        heat_level="core",
        risk_grade="safe",
        fee_summary="开发者免费接入；高并发推送按平台套餐核算",
        settlement_cycle="技术接口层（Webhook + REST API）",
        best_for="打通泛亚自有 Codex 自动化脚本、远程终端服务交付、定制代充回调",
        scores={"settlement_stability": 5, "fee_cost": 5, "compliance_risk": 5, "traffic_convert": 3, "automation_api": 5},
        pros=[
            "标准 AppId + Secret Key + Timestamp MD5 Sign 防篡改验签",
            "支持订单推送（aldsp 推送）、买家聊天推送、自动发货与电子凭证核销回写",
            "适合将三角洲消虚拟化、安卓刷机预约工单等 4 步服务全自动落入台账",
        ],
        cons=[
            "需程序员按签名文档联调一次回调地址（内网调试需公网回调域名）",
        ],
        setup_steps=[
            "在 open.agiso.com 创建企业内部应用，拿到 AppId 与 AppSecret",
            "配置订单推送 Webhook 到泛亚服务端，并校验 Sign 与时间戳防重放",
            "跑通一笔 0.01 元测试单核验自动回写「已发货」状态",
        ],
        arch_badges=["AppId + Sign", "Webhook推送", "Codex Copilot接入"],
        boss_note="给程序员和 AI 工作流留的标准化总口，不要再让员工手工从旺旺往后台粘订单号。",
        sort_order=3,
    ),
    _make_platform(
        "kameng_yile",
        "亿乐 / 主流对接卡盟池（限额¥500）",
        "agiso_kameng",
        "阿奇索 & 卡盟供货枢纽",
        theme_color="#D97706",
        cover_mode="arch_card",
        official_url="https://mai.91kami.com/",
        score_total=3.1,
        heat_level="medium",
        risk_grade="caution",
        fee_summary="供货差价 3%~12%（视点卡/权益批次波动）",
        settlement_cycle="预付款直扣（单仓严禁超 ¥500）",
        best_for="快速接入亿乐协议上游会员卡/点卡补货，仅作 91 卡券测试或补位源",
        scores={"settlement_stability": 3, "fee_cost": 4, "compliance_risk": 2, "traffic_convert": 3, "automation_api": 4},
        pros=[
            "91卡券原生兼容『亿乐标准货源协议』，填站址+Token+密钥 5 分钟就能对接",
            "冷门点卡、短效会员卡库存全，方便新品测款先跑出首单",
        ],
        cons=[
            "个人或小微卡盟站长流动性高，存在断供、涨价甚至关站跑路风险",
            "低价渠道偶发黑卡/盗刷连带风控，高客单正牌券严禁采购无授权黑货",
        ],
        setup_steps=[
            "在 91卡券『标准货源』新增亿乐站对接，并先绑定好同品类的正规备选源",
            "首充测试 Strictly ≤ ¥200，账户总余额硬上限锁死 ¥500",
            "每天收盘看 91 采购对账单，只留够翌日周转金",
        ],
        arch_badges=["亿乐对接协议", "硬上限 ≤¥500", "随用随充"],
        boss_note="卡盟能跑量但绝不能压钱！台账校验硬规定：选亿乐为上游时，预存余额/上限填 >500 元系统直接拦截。",
        sort_order=4,
    ),
    _make_platform(
        "kameng_rainbow",
        "彩虹协议 / 小型卡盟备选池（限额¥500）",
        "agiso_kameng",
        "阿奇索 & 卡盟供货枢纽",
        theme_color="#B45309",
        cover_mode="arch_card",
        score_total=2.9,
        heat_level="low",
        risk_grade="caution",
        fee_summary="按单批价差结算（偶发手续费 1%~3%）",
        settlement_cycle="预付款直扣（单仓严禁超 ¥500）",
        best_for="仅用作备选热切源（Backup），不在主线上长期大额依赖",
        scores={"settlement_stability": 2, "fee_cost": 4, "compliance_risk": 2, "traffic_convert": 3, "automation_api": 4},
        pros=[
            "建站门槛低，小众资源铺货快，主源临时缺货时可短时顶替几小时",
        ],
        cons=[
            "部分站点套用三方个人易支付通道，易出现回调延迟或掉单",
            "售后工单响应慢，遇到卡密失效必须人工二次追讨",
        ],
        setup_steps=[
            "仅挂载在 91 卡券『备选供货源（backup_source）』槽位",
            "余额严格保持 ≤ ¥500，切单后及时人工核查前 3 笔卡密可用率",
        ],
        arch_badges=["Backup备用槽", "硬上限 ≤¥500", "人工抽检前3单"],
        boss_note="只配在备选槽救火，不拿来当核心正牌卡券的主仓库。",
        sort_order=5,
    ),

    # ---- 2. 国内商业发卡 SaaS (domestic_saas) ----
    _make_platform(
        "liandong_xiaopu",
        "链动小铺",
        "domestic_saas",
        "国内商业发卡 SaaS",
        theme_color="#059669",
        cover_mode="arch_card",
        official_url="",
        score_total=4.4,
        heat_level="high",
        risk_grade="safe",
        fee_summary="低费率通道 + 套餐订阅（约 2%~3% 综合成本）",
        settlement_cycle="T+1 提现结算",
        best_for="国内个人与中小工作室卖标准卡密、软件激活码、轻量会员卡",
        scores={"settlement_stability": 5, "fee_cost": 4, "compliance_risk": 4, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "零运维免搭服务器，开号即可配卡密分组发卡",
            "支持分销推广与基础订单黑名单风控",
        ],
        cons=[
            "需严格绑定实名结算主体，违禁敏感类目一经抽查即冻单",
        ],
        setup_steps=[
            "完成个体工商户或个人实名资质认证与收款账户绑定",
            "新建虚拟商品卡组，设置购买限购与防刷验证码",
            "生成短链挂入私域或工单指引页即可售卖",
        ],
        arch_badges=["免运维SaaS", "T+1结算", "分销推广"],
        boss_note="国内商业托管发卡里综合口碑较稳的一档，适合不想管服务器的私域补货场景。",
        sort_order=11,
    ),
    _make_platform(
        "faka_16688",
        "16688 / 鲸发卡",
        "domestic_saas",
        "国内商业发卡 SaaS",
        theme_color="#0284C7",
        cover_mode="arch_card",
        official_url="https://www.jingfaka.cn/",
        score_total=4.5,
        heat_level="high",
        risk_grade="safe",
        fee_summary="按笔 2%~5% 手续费（高流水分层可谈）",
        settlement_cycle="T+1 自动/手动打款",
        best_for="高并发秒发、多商家入驻或有成熟私域流量的批量数字卡密售卖",
        scores={"settlement_stability": 5, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "通道并发承受度高于小平台，内建优惠券、批发价与分站能力",
            "支持企业级实名清分合规模式",
        ],
        cons=[
            "实测部分入口域名 SSL 证书存在区域波动（需从官方工单获取最新登录入口）",
            "审核比普通小站严，灰敏词直接下架商品",
        ],
        setup_steps=[
            "核实商家最新有效 HTTPS 后台地址并完成对公/个体户实名入驻",
            "配置批发梯度价、IP 频次限流与售后联系二维码",
        ],
        arch_badges=["高并发稳定", "企业级清分", "批发阶梯价"],
        boss_note="头部国内商业平台，注意我们抓取官网时 jingfaka.cn 出现 SSL 报错，操作员入驻前务必与官方客服二次确认可用商家域。",
        sort_order=12,
    ),
    _make_platform(
        "shuka_5188",
        "数卡 5188",
        "domestic_saas",
        "国内商业发卡 SaaS",
        theme_color="#6366F1",
        cover_mode="arch_card",
        score_total=3.8,
        heat_level="medium",
        risk_grade="caution",
        fee_summary="约 3%~5% 通道手续费",
        settlement_cycle="T+1 结算（单笔超额偶发延迟）",
        best_for="中低频标品发卡、多备选店铺分流",
        scores={"settlement_stability": 4, "fee_cost": 4, "compliance_risk": 4, "traffic_convert": 3, "automation_api": 3},
        pros=["老牌接口齐全，模板简洁，老买家上手快"],
        cons=["大促高峰期提现偶有排队；界面偏旧，移动端转化略逊头部"],
        setup_steps=["实名开户后先跑 10 笔小额验票与提现周期"],
        arch_badges=["老牌稳定", "备选分流"],
        boss_note="作为备份托管端够用，不建议当主要重仓。",
        sort_order=13,
    ),
    _make_platform(
        "yunmao_jishou",
        "云猫寄售 / 电子小铺",
        "domestic_saas",
        "国内商业发卡 SaaS",
        theme_color="#0D9488",
        cover_mode="arch_card",
        score_total=3.7,
        heat_level="medium",
        risk_grade="caution",
        fee_summary="约 3% 通道费 + 基础提现手续费",
        settlement_cycle="T+1 人工/自动审核结算",
        best_for="软件注册码、网盘资料、测试工具激活码等轻量纯虚拟 SKU",
        scores={"settlement_stability": 4, "fee_cost": 4, "compliance_risk": 3, "traffic_convert": 4, "automation_api": 3},
        pros=["上手快、免技术成本、订单通知清晰"],
        cons=["部分版本对并发抢购承载一般；类目合规边界需自己盯紧"],
        setup_steps=["开铺后先导入 20 条测试卡密验证自动邮件与页面回显"],
        arch_badges=["轻量虚拟", "上手快"],
        boss_note="小体量软件/网盘卡密备用渠道。",
        sort_order=14,
    ),
    _make_platform(
        "fakala_820",
        "发卡啦 / 820云寄售 / 91发卡",
        "domestic_saas",
        "国内商业发卡 SaaS",
        theme_color="#64748B",
        cover_mode="arch_card",
        score_total=3.2,
        heat_level="low",
        risk_grade="caution",
        fee_summary="低门槛 3%~6% 费率不等",
        settlement_cycle="T+1~T+3 不等（需勤对账）",
        best_for="极小额临时代收试跑（切忌存放大额留存余额）",
        scores={"settlement_stability": 3, "fee_cost": 4, "compliance_risk": 3, "traffic_convert": 3, "automation_api": 3},
        pros=["门槛极低，临时拉条发卡链几分钟可用"],
        cons=["中小平台生命周期与抗风控能力偏弱，偶见通道调整停用"],
        setup_steps=["只放短期日销测试品，每日晚间准时提清当日余额"],
        arch_badges=["仅做短期试水", "每日清账"],
        boss_note="低分警告区：能用鲸发卡/阿奇索就不往这类小平台搬主力盘。",
        sort_order=15,
    ),

    # ---- 3. 开源自建发卡系统 (open_source) ----
    _make_platform(
        "dujiaoka",
        "独角数卡 DujiaoKa / Dujiao-Next",
        "open_source",
        "开源自建发卡系统",
        theme_color="#16A34A",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/dujiaoka.webp",
        official_url="https://github.com/assimon/dujiaoka",
        open_doc_url="https://github.com/assimon/dujiaoka",
        score_total=4.6,
        heat_level="high",
        risk_grade="safe",
        fee_summary="开源 0 元（仅付支付商户通道费 0.6%~1%）",
        settlement_cycle="资金直入自签支付宝/微信/Stripe 商户号",
        best_for="自有流量池 + 技术团队独立站长期私域售卖，全链路 0 平台二清",
        scores={"settlement_stability": 5, "fee_cost": 5, "compliance_risk": 4, "traffic_convert": 4, "automation_api": 5},
        pros=[
            "GitHub 12.1k Stars 黄金标准，内置极多官方/三方直连支付插件",
            "钱直接进自家商户号，完全不受发卡平台调规与抽佣掣肘",
        ],
        cons=[
            "官方实况提示：assimon/dujiaoka 原仓库已于 2026-10-22 归档只读，新项目需选用演进版本 Dujiao-Next 或 ACG-Faka",
            "需自备海外/合规备案服务器、SSL 与基础防 CC 安全运维",
        ],
        setup_steps=[
            "程序员用 Docker 部署 Dujiao-Next 并开启 HTTPS 与 Cloudflare 安全组",
            "对接自建个体户/公司支付宝当面付、微信 H5 或海外 Stripe",
            "导出 API Token 与订单回调地址接入总台账",
        ],
        arch_badges=["12.1k Stars", "0二清直连商户", "2026-10原仓已归档"],
        boss_note="抓官网截图实证：assimon/dujiaoka 仓库顶部已挂 2026-10-22 归档横幅！后续新建自建站优先用维护中的 Dujiao-Next 或 ACG-Faka。",
        sort_order=21,
    ),
    _make_platform(
        "acg_faka",
        "异次元发卡 ACG-Faka",
        "open_source",
        "开源自建发卡系统",
        theme_color="#EC4899",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/acg_faka.webp",
        official_url="https://github.com/lizhipay/acg-faka",
        open_doc_url="https://github.com/lizhipay/acg-faka",
        score_total=4.3,
        heat_level="high",
        risk_grade="safe",
        fee_summary="开源 0 元（仅自付支付通道手续费）",
        settlement_cycle="直入自签商户账户",
        best_for="视觉美感要求高、需要分站/批发规则与插件市场扩展的独立站",
        scores={"settlement_stability": 4, "fee_cost": 5, "compliance_risk": 4, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "仓库持续维护中（最新 v3.8.6，6.0k Stars，近期仍有安全补丁提交）",
            "自带美观模板、分站联盟体系与丰富的支付/邮件通知插件",
        ],
        cons=[
            "部分高级主题或商业插件需在内置商店单独购买授权",
            "必须及时跟进安全更新（例如历史 CVE 补丁）防止被扫库",
        ],
        setup_steps=[
            "拉取 lizhipay/acg-faka 最新稳定发行版（v3.8.6+）部署于独立容器",
            "关闭不必要调试口并绑定企业实名收款商户",
        ],
        arch_badges=["v3.8.6 活跃维护", "分站联盟", "6.0k Stars"],
        boss_note="目前仍在高频更新的开源发卡核心项目，独角原仓归档后的最佳技术平替。",
        sort_order=22,
    ),
    _make_platform(
        "hmyk",
        "红盟云卡 HMYK",
        "open_source",
        "开源自建发卡系统",
        theme_color="#475569",
        cover_mode="arch_card",
        score_total=3.5,
        heat_level="low",
        risk_grade="caution",
        fee_summary="基础开源（商用或二次开发自担成本）",
        settlement_cycle="自接商户通道",
        best_for="熟悉 PHP 老架构且仅需简单发卡原型的技术调研参考",
        scores={"settlement_stability": 3, "fee_cost": 5, "compliance_risk": 3, "traffic_convert": 3, "automation_api": 3},
        pros=["源码轻便易改，历史功能较全"],
        cons=["社区热度显著低于 ACG-Faka，老版本代码审计工作量大"],
        setup_steps=["仅作技术参考，生产优先选 ACG-Faka v3.8.6+ 或 Dujiao-Next"],
        arch_badges=["老牌PHP开源", "仅作备选"],
        boss_note="有活跃的 ACG-Faka 就不必退回去折腾冷门老源码。",
        sort_order=23,
    ),

    # ---- 4. 合规工具与创作变现 (compliant_tools) ----
    _make_platform(
        "masuda_alt",
        "码速达 · 平台合规发卡辅助",
        "compliant_tools",
        "合规工具与创作变现",
        theme_color="#0EA5E9",
        cover_mode="arch_card",
        score_total=4.3,
        heat_level="high",
        risk_grade="safe",
        fee_summary="按月订阅服务市场工具（无流水抽成）",
        settlement_cycle="依托淘宝/拼多多服务市场官方账期",
        best_for="与阿奇索错峰备用的淘拼服务市场合规自动发卡备份引擎",
        scores={"settlement_stability": 5, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "平台服务市场正牌入驻工具，完全符合电商平台发货规则",
            "与阿奇索形成『主用+备选双引擎』，避免单一工具故障耽误发货率",
        ],
        cons=["主要围绕国内主流货架电商服务市场，多维扩展生态不如阿奇索+91卡券全面"],
        setup_steps=[
            "按需在服务市场订阅后，作为主力阿奇索线路外的单店备用发卡组件",
        ],
        arch_badges=["官方服务市场", "阿奇索热备平替", "合规极高"],
        boss_note="在关键高产单店可配成热备选引擎，配合阿奇索做到零停机。",
        sort_order=31,
    ),
    _make_platform(
        "afdian",
        "爱发电 Afdian",
        "compliant_tools",
        "合规工具与创作变现",
        theme_color="#8B5CF6",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/afdian.webp",
        official_url="https://afdian.com/",
        score_total=4.1,
        heat_level="medium",
        risk_grade="safe",
        fee_summary="创作者基础服务费约 6%（含通道成本）",
        settlement_cycle="按平台月度/周期提现",
        best_for="AI 提示词库、软件插件会员、软件脚本与教程创作者订阅收费",
        scores={"settlement_stability": 4, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "正牌国内创作者会员制平台，支持 Webhook 对接自动发激活码",
            "订阅复购与评论区口碑沉淀自然，用户信任度极高",
        ],
        cons=["严禁直接售卖游戏外挂、黑产卡密或无版权盗版资源，审核严谨"],
        setup_steps=[
            "创建创作者主页，上架会员档位或单品电子资料包",
            "开启发卡反馈消息或配置开发者 Webhook 自动派发序列号",
        ],
        arch_badges=["订阅制会员", "Webhook发码", "极高信任度"],
        boss_note="泛亚 AI 设计模板、工具脚本、个人合规知识产品非常适合挂一个爱发电官方收银台。",
        sort_order=32,
    ),
    _make_platform(
        "mianbaoduo",
        "面包多 MBD",
        "compliant_tools",
        "合规工具与创作变现",
        theme_color="#F59E0B",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/mianbaoduo.webp",
        official_url="https://mbd.pub/",
        score_total=3.9,
        heat_level="medium",
        risk_grade="safe",
        fee_summary="约 5% 平台服务费（提现另按规则核算）",
        settlement_cycle="周期结算提现",
        best_for="电子书、PDF 图纸模板、课程、轻量单次下载交付数字作品",
        scores={"settlement_stability": 4, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 3},
        pros=[
            "新网址 mbd.pub 打开极快，微信/支付宝扫码买即下，链路极短",
            "支持直接挂载压缩包、网盘密码与简单激活文本",
        ],
        cons=["注：原 mianbaoduo.com 域名证书异常，对外统一投放 mbd.pub 短链；不适合海量高并发点卡批销"],
        setup_steps=[
            "用 mbd.pub 登录创作者后台，上传成品文件或配置卡密文本库",
            "把短链挂在小红书/B站简介或自动回复文案末尾",
        ],
        arch_badges=["mbd.pub新域", "扫码即买即得", "微信直开"],
        boss_note="实测已确认必须用 https://mbd.pub/（旧域 SSL 异常），非常适合小红书引流微课/图纸模板一跳变现。",
        sort_order=33,
    ),

    # ---- 5. 海外数字变现 & 高危禁区 (overseas_and_risk) ----
    _make_platform(
        "whop",
        "Whop · 海外数字商店与社区",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#EA580C",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/whop.webp",
        official_url="https://whop.com/",
        score_total=4.5,
        heat_level="high",
        risk_grade="safe",
        fee_summary="平台抽佣约 3% + 支付通道费用（按币种）",
        settlement_cycle="Stripe Connect / 加密或海外银行周期打款",
        best_for="出海售卖 Discord 会员权限、AI 自动化工具、海外订阅脚本与数字包",
        scores={"settlement_stability": 5, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 5, "automation_api": 5},
        pros=[
            "海外数字商品流量入口大，原生接好 Discord / Telegram / API Key 鉴权",
            "支持分销联盟机制，让海外 KOL 帮我们按 CPS 带货",
        ],
        cons=[
            "全英文后台与海外税务 KYC 要求，需配合洁净跨境结算资质",
        ],
        setup_steps=[
            "注册 Whop Merchant，完成商家基础认证与收款账号配置",
            "新建 Pass/Product，勾选 License Key 或 Discord App 权限自动交付",
        ],
        tutorial_videos=[
            {
                "id": "vid-whop-yt",
                "channel": "youtube",
                "title": "Whop Tutorial for Beginners 2026 (Step-By-Step)",
                "author": "Blake Basuel",
                "duration": "12:18",
                "raw_url": "https://www.youtube.com/watch?v=0fpWjSnxwWs",
                "embed_url": "https://www.youtube.com/embed/0fpWjSnxwWs",
                "scope": "Whop 出海建店与数字商品交付",
                "review_status": "unreviewed",
                "verify_record": "涉外 YouTube 实操片 · 此内容未经过审查",
            }
        ],
        arch_badges=["出海首选", "License Key API", "联盟分销"],
        boss_note="出海虚拟商品首选之一；配合我司跨境资质跑 AI 工具站与 Discord 订阅非常好用。",
        sort_order=41,
    ),
    _make_platform(
        "lemonsqueezy",
        "Lemon Squeezy（2027-03 关停迁移公告）",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#7C3AED",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/lemonsqueezy.webp",
        official_url="https://www.lemonsqueezy.com/",
        score_total=4.0,
        heat_level="medium",
        risk_grade="caution",
        fee_summary="原 5%+$0.5（新主体迁至 Stripe Managed Payments）",
        settlement_cycle="按双周/月度出海打款",
        best_for="存量老商户维护（新开项目请改用 Paddle 或 Stripe Managed Payments）",
        scores={"settlement_stability": 3, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 4, "automation_api": 5},
        pros=[
            "原 MoR（税务代理记录商）License Key 接口极其优雅",
            "已被 Stripe 收购并升级为 Stripe Managed Payments",
        ],
        cons=[
            "官网最新实测顶部黄条公告：Lemon Squeezy 已停止接受新注册，并将于 2027 年 3 月 31 日正式关停！",
            "新产品线不要再立项接入 Lemon Squeezy 老接口，改接 Paddle 或 Stripe",
        ],
        setup_steps=[
            "仅对存量老店铺按官方迁移邮件排期迁往 Stripe Managed Payments",
        ],
        arch_badges=["官网已挂停新告示", "2027-03-31 关停", "迁往 Stripe"],
        boss_note="本次截图核验抓到的重磅一手动向：Lemon Squeezy 官网首屏明确写出停止新注册并在 2027-03-31 下线，新单别再往这里推，直接用 Paddle！",
        sort_order=42,
    ),
    _make_platform(
        "paddle",
        "Paddle · 全球 MoR 税务代扣",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#0F766E",
        cover_mode="arch_card",
        official_url="https://www.paddle.com/",
        score_total=4.6,
        heat_level="high",
        risk_grade="safe",
        fee_summary="标准 5% + $0.50 / 笔（全包全球 VAT/GST 税务合规）",
        settlement_cycle="每月定时跨境汇款 / Payoneer 等",
        best_for="独立 SaaS 软件、AI 生图工作流出海订阅与正版激活码销售",
        scores={"settlement_stability": 5, "fee_cost": 4, "compliance_risk": 5, "traffic_convert": 5, "automation_api": 5},
        pros=[
            "全自动全球合规税务代收代缴（Merchant of Record），彻底省去百国 VAT 申报",
            "在 Lemon Squeezy 停止新注册后的最佳正牌 MoR 替代方案",
        ],
        cons=[
            "入驻产品站点审核较严：须备完整合规英文落地页、条款页、退款政策及明确的产品定价页面",
        ],
        setup_steps=[
            "搭建英文产品落地页与 Terms/Privacy/Refund 三大合规页面",
            "提交 Paddle 域名审核（约 1~3 个工作日），通过后接入 Paddle.js 结账浮层",
        ],
        arch_badges=["全球MoR代税", "SaaS/AI订阅首选", "Lemon最优替代"],
        boss_note="软件工具和复杂 AI Workflow 出海订阅的长期正轨底座。",
        sort_order=43,
    ),
    _make_platform(
        "gumroad",
        "Gumroad / Payhip",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#DB2777",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/gumroad.webp",
        official_url="https://gumroad.com/",
        score_total=3.8,
        heat_level="medium",
        risk_grade="caution",
        fee_summary="Gumroad 标准约 10% 平台抽佣（Marketplace 流量更贵）",
        settlement_cycle="按周打款（Payhip 支持即时 PayPal/Stripe）",
        best_for="海外数字素材、CAD 图库包、字体、Prompt 合集、Notion 模板",
        scores={"settlement_stability": 4, "fee_cost": 2, "compliance_risk": 4, "traffic_convert": 4, "automation_api": 4},
        pros=[
            "全球老牌数字制品轻商店，买即下体验成熟",
            "Payhip 若抽佣偏高可作为 Gumroad 费率对比备选（注意 Payhip 有 Cloudflare 网关拦截，需用常规桌面浏览）",
        ],
        cons=["Gumroad 10% 抽佣对中低毛利品偏贵，大额稳定出货建议迁到 Whop/Paddle"],
        setup_steps=[
            "上传英文数字商品包与封面预览图，填好售后说明即可发卖",
        ],
        arch_badges=["数字模板/CAD包", "10%偏高抽佣"],
        boss_note="发卖工程图纸包、AI提示词素材合集的海外快开窗。",
        sort_order=44,
    ),
    _make_platform(
        "sellapp",
        "Sell.app / SellAuth / Sellup.io",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#4F46E5",
        cover_mode="arch_card",
        official_url="https://sell.app/",
        score_total=3.6,
        heat_level="low",
        risk_grade="caution",
        fee_summary="约 2%~5%（外加 Stripe/Coinbase 等网关费用）",
        settlement_cycle="取决于所接网关（自有收款通常即时到账）",
        best_for="海外小众技术型卡密小站短期测试（高拒付品小心 Stripe 关户）",
        scores={"settlement_stability": 3, "fee_cost": 4, "compliance_risk": 3, "traffic_convert": 3, "automation_api": 4},
        pros=["类似原 Sellix 轻量发卡界面，支持发卡与加密支付扩展"],
        cons=["部分周边同类站稳定性不如预期，高拒付场景极易触发 Stripe/PayPal 连带风控"],
        setup_steps=["严格筛选低拒付数字产品，开启防 VPN 与风控阈值"],
        arch_badges=["轻量海外发卡", "控拒付风险"],
        boss_note="原指南提及的高客单测试备选，不要放高频争议虚拟券。",
        sort_order=45,
    ),
    _make_platform(
        "sellix_blocked",
        "Sellix / Billgang / Sellpass（⛔ 查封禁区）",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#DC2626",
        cover_mode="arch_card",
        official_url="",
        score_total=0.0,
        heat_level="banned",
        risk_grade="blocked",
        fee_summary="⛔ 2026-08 已被查封关停",
        settlement_cycle="⛔ 资产冻结 · 无法提现",
        best_for="⛔ 全员红线禁区：严禁注册、严禁接单、严禁充值",
        scores={"settlement_stability": 1, "fee_cost": 1, "compliance_risk": 1, "traffic_convert": 1, "automation_api": 1},
        pros=[],
        cons=[
            "2026 年 8 月已被美国司法部 / FBI 联合执法查封域名与基础设施",
            "任何冒充「新版镜像复活站」均属极高危钓鱼/黑产诱饵，严禁员工访问与录入账户",
        ],
        setup_steps=["已在泛亚 ERP 供货链路中永久拉黑，API 请求若命中该 key 直接拒绝"],
        arch_badges=["⛔ 2026-08 已被查封", "永久拉黑", "严禁充值"],
        boss_note="死红线：不管是原版还是打着 Antistock / 复活站名号的新马甲，一律不准碰。",
        sort_order=98,
    ),
    _make_platform(
        "shoppy_blocked",
        "Shoppy.gg（⛔ 高危清退禁区）",
        "overseas_and_risk",
        "海外变现 & 高危禁区",
        theme_color="#B91C1C",
        cover_mode="arch_card",
        official_url="",
        score_total=1.5,
        heat_level="banned",
        risk_grade="blocked",
        fee_summary="⛔ 高危冻资渠道 · 停用",
        settlement_cycle="⛔ 资金冻结与通道清退风险极高",
        best_for="⛔ 严禁纳入泛亚任何正式或备用供货路线",
        scores={"settlement_stability": 1, "fee_cost": 2, "compliance_risk": 1, "traffic_convert": 2, "automation_api": 2},
        pros=[],
        cons=[
            "历史灰产商家占比过高，导致支付网关（PayPal/Stripe）大面积连坐清退",
            "客服长期失联级延迟，一旦冻资基本难以追回",
        ],
        setup_steps=["已在泛亚 ERP 永久屏蔽启用"],
        arch_badges=["⛔ 高危冻资", "支付通道清退", "禁止启用"],
        boss_note="同样列入禁区黑名单，防止新运营误搜老攻略把店铺绑过去。",
        sort_order=99,
    ),
]


VIRTUAL_SUPPLY_ROUTES: list[dict] = [
    {
        "id": "route-catering-coupon",
        "route_name": "餐饮电子券 · 3步秒发主线",
        "sku_category": "肯德基/星巴克/瑞幸/必胜客代金券",
        "sales_channels": "淘宝 · 拼多多 · 闲鱼 · 小红书",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券仓库",
        "upstream_source_key": "kami91",
        "backup_source_key": "masuda_alt",
        "active_source": "primary",
        "prepaid_balance_yuan": 1800,
        "prepaid_cap_yuan": 5000,
        "failover_status": "ready",
        "assigned_staff": "陈晓雯",
        "notes": "高频主力日销线：买家付款 -> 阿奇索秒抓单 -> 91卡券自有券库直发，断货秒切备选服务市场引擎。",
    },
    {
        "id": "route-movie-ticket",
        "route_name": "电影票 / 影城券码 · 多店共用总仓",
        "sku_category": "万达影城 / 银泰影城 / 猫眼淘票票券",
        "sales_channels": "闲鱼 · 淘宝 · 小红书",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券仓库",
        "upstream_source_key": "kami91",
        "backup_source_key": "faka_16688",
        "active_source": "primary",
        "prepaid_balance_yuan": 1200,
        "prepaid_cap_yuan": 3000,
        "failover_status": "ready",
        "assigned_staff": "李俊",
        "notes": "闲鱼+淘宝十几个店共挂一个 91 券库，杜绝一券双卖；大促时可切换鲸发卡应急券池。",
    },
    {
        "id": "route-kameng-trial",
        "route_name": "卡盟测试供货 · 小额熔断防跑路线",
        "sku_category": "网盘月卡 / 小众软件点卡",
        "sales_channels": "拼多多 · 闲鱼",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券仓库(标准货源)",
        "upstream_source_key": "kameng_yile",
        "backup_source_key": "kami91",
        "active_source": "primary",
        "prepaid_balance_yuan": 380,
        "prepaid_cap_yuan": 500,
        "failover_status": "ready",
        "assigned_staff": "陈晓雯",
        "notes": "硬规演示线：亿乐卡盟单仓预存严格锁定 ≤ ¥500，日清日结，异常立即一键切回 91 卡券自建仓。",
    },
    {
        "id": "route-overseas-saas",
        "route_name": "海外 AI 工具 & 模板 · 出海直发线",
        "sku_category": "AI生图插件 / CAD模板包 / Discord会员",
        "sales_channels": "Whop · 独立站(Dujiao-Next/ACG-Faka)",
        "delivery_engine_key": "agiso_open",
        "warehouse_middleware": "Whop / 开放平台 Webhook",
        "upstream_source_key": "whop",
        "backup_source_key": "paddle",
        "active_source": "primary",
        "prepaid_balance_yuan": 0,
        "prepaid_cap_yuan": 0,
        "failover_status": "ready",
        "assigned_staff": "赵宇",
        "notes": "出海无二清线：Whop 与 Paddle 分工承接社群/SaaS订阅；严禁引入 Lemon 新店铺与 Sellix/Shoppy。",
    },
]


def ensure_virtual_center_seeded(conn: sqlite3.Connection) -> None:
    """幂等创建表结构并初始化虚拟产品中心（23平台 + 4条泛亚供货链路）"""
    conn.executescript(VIRTUAL_CENTER_DDL)
    for item in VIRTUAL_PLATFORMS:
        conn.execute(
            """INSERT INTO virtual_platforms (
                platform_key, platform_name, category_key, category_name, theme_color,
                cover_mode, cover_image, official_url, open_doc_url, score_total,
                heat_level, risk_grade, fee_summary, settlement_cycle, best_for,
                scores_json, pros_json, cons_json, setup_steps_json,
                tutorial_videos_json, arch_badges_json, boss_note, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(platform_key) DO UPDATE SET
                platform_name = excluded.platform_name,
                category_key = excluded.category_key,
                category_name = excluded.category_name,
                theme_color = excluded.theme_color,
                cover_mode = excluded.cover_mode,
                cover_image = excluded.cover_image,
                official_url = excluded.official_url,
                open_doc_url = excluded.open_doc_url,
                heat_level = excluded.heat_level,
                risk_grade = excluded.risk_grade,
                fee_summary = excluded.fee_summary,
                settlement_cycle = excluded.settlement_cycle,
                best_for = excluded.best_for,
                scores_json = excluded.scores_json,
                pros_json = excluded.pros_json,
                cons_json = excluded.cons_json,
                setup_steps_json = excluded.setup_steps_json,
                tutorial_videos_json = CASE
                    WHEN virtual_platforms.tutorial_videos_json IS NULL OR virtual_platforms.tutorial_videos_json = '[]'
                    THEN excluded.tutorial_videos_json
                    ELSE virtual_platforms.tutorial_videos_json
                END,
                arch_badges_json = excluded.arch_badges_json,
                boss_note = CASE
                    WHEN virtual_platforms.boss_note IS NULL OR virtual_platforms.boss_note = ''
                    THEN excluded.boss_note
                    ELSE virtual_platforms.boss_note
                END,
                sort_order = excluded.sort_order""",
            (
                item["platform_key"],
                item["platform_name"],
                item["category_key"],
                item["category_name"],
                item["theme_color"],
                item["cover_mode"],
                item["cover_image"],
                item["official_url"],
                item["open_doc_url"],
                item["score_total"],
                item["heat_level"],
                item["risk_grade"],
                item["fee_summary"],
                item["settlement_cycle"],
                item["best_for"],
                json.dumps(item["scores"], ensure_ascii=False),
                json.dumps(item["pros"], ensure_ascii=False),
                json.dumps(item["cons"], ensure_ascii=False),
                json.dumps(item["setup_steps"], ensure_ascii=False),
                json.dumps(item["tutorial_videos"], ensure_ascii=False),
                json.dumps(item["arch_badges"], ensure_ascii=False),
                item["boss_note"],
                item["sort_order"],
            ),
        )
    cnt = conn.execute("SELECT COUNT(*) FROM virtual_supply_routes").fetchone()[0]
    if cnt == 0:
        for r in VIRTUAL_SUPPLY_ROUTES:
            conn.execute(
                """INSERT INTO virtual_supply_routes (
                    id, route_name, sku_category, sales_channels,
                    delivery_engine_key, warehouse_middleware, upstream_source_key,
                    backup_source_key, active_source, prepaid_balance_yuan,
                    prepaid_cap_yuan, failover_status, assigned_staff, notes
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    r["id"],
                    r["route_name"],
                    r["sku_category"],
                    r["sales_channels"],
                    r["delivery_engine_key"],
                    r["warehouse_middleware"],
                    r["upstream_source_key"],
                    r["backup_source_key"],
                    r["active_source"],
                    r["prepaid_balance_yuan"],
                    r["prepaid_cap_yuan"],
                    r["failover_status"],
                    r["assigned_staff"],
                    r["notes"],
                ),
            )
    conn.commit()


def validate_virtual_route_payload(conn: sqlite3.Connection, body: dict) -> dict:
    """校验新建/编辑虚拟供货链路（严禁查封平台、严禁中小卡盟超¥500预存）"""
    ensure_virtual_center_seeded(conn)
    route_name = (body.get("route_name") or "").strip()
    sku_category = (body.get("sku_category") or "").strip()
    sales_channels = (body.get("sales_channels") or "淘宝 · 拼多多 · 闲鱼").strip()
    delivery_engine = (body.get("delivery_engine_key") or "agiso").strip()
    warehouse_mw = (body.get("warehouse_middleware") or "91卡券仓库").strip()
    upstream = (body.get("upstream_source_key") or "").strip()
    backup = (body.get("backup_source_key") or "").strip() or None
    assigned_staff = (body.get("assigned_staff") or "陈晓雯").strip()
    notes = (body.get("notes") or "").strip()

    if not route_name or not sku_category:
        raise ValueError("请填写供货线路名称与经营虚拟类目")
    if delivery_engine in BANNED_VIRTUAL_KEYS or upstream in BANNED_VIRTUAL_KEYS or (backup and backup in BANNED_VIRTUAL_KEYS):
        raise ValueError("拦截：Sellix / Billgang / Sellpass / Shoppy.gg 属于高危查封禁区，严禁接入供货线路！")

    valid_keys = {r[0] for r in conn.execute("SELECT platform_key FROM virtual_platforms").fetchall()}
    if delivery_engine not in valid_keys or upstream not in valid_keys:
        raise ValueError("所选发卡总控或上游货源平台不存在")
    if backup and backup not in valid_keys:
        raise ValueError("所选备选货源平台不存在")

    try:
        balance_yuan = int(body.get("prepaid_balance_yuan", 0) or 0)
        cap_yuan = int(body.get("prepaid_cap_yuan", 500) or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("预存余额与上限金额必须是整数（元）") from exc

    if balance_yuan < 0 or cap_yuan < 0:
        raise ValueError("预存金额不能为负数")
    if upstream in SMALL_KAMENG_KEYS and (balance_yuan > SMALL_KAMENG_MAX_YUAN or cap_yuan > SMALL_KAMENG_MAX_YUAN):
        raise ValueError(
            f"硬规则拦截：中小卡盟（{upstream}）防跑路单仓预存与上限严禁超过 ¥{SMALL_KAMENG_MAX_YUAN}！请改为随用随充或改接 91 卡券自有源。"
        )
    if cap_yuan > 0 and balance_yuan > cap_yuan:
        raise ValueError("当前预存余额不能高于设定的预存上限")

    return {
        "route_name": route_name,
        "sku_category": sku_category,
        "sales_channels": sales_channels,
        "delivery_engine_key": delivery_engine,
        "warehouse_middleware": warehouse_mw,
        "upstream_source_key": upstream,
        "backup_source_key": backup,
        "prepaid_balance_yuan": balance_yuan,
        "prepaid_cap_yuan": cap_yuan,
        "assigned_staff": assigned_staff,
        "notes": notes,
    }


def _loads_safe(val: str | None, default):
    if not val:
        return default
    try:
        return json.loads(val)
    except Exception:
        return default


def build_virtual_center_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    """构建给 /api/bootstrap 使用的虚拟产品中心全量数据"""
    ensure_virtual_center_seeded(conn)
    if viewer_role == "gm_office":
        return {}
    rows = conn.execute(
        "SELECT * FROM virtual_platforms ORDER BY sort_order ASC, score_total DESC"
    ).fetchall()
    plat_map = {}
    platforms = []
    for r in rows:
        item = {
            "platform_key": r["platform_key"],
            "platform_name": r["platform_name"],
            "category_key": r["category_key"],
            "category_name": r["category_name"],
            "theme_color": r["theme_color"],
            "cover_mode": r["cover_mode"],
            "cover_image": r["cover_image"],
            "official_url": r["official_url"],
            "open_doc_url": r["open_doc_url"],
            "score_total": round(float(r["score_total"]), 1),
            "heat_level": r["heat_level"],
            "risk_grade": r["risk_grade"],
            "fee_summary": r["fee_summary"],
            "settlement_cycle": r["settlement_cycle"],
            "best_for": r["best_for"],
            "scores": _loads_safe(r["scores_json"], {}),
            "pros": _loads_safe(r["pros_json"], []),
            "cons": _loads_safe(r["cons_json"], []),
            "setup_steps": _loads_safe(r["setup_steps_json"], []),
            "tutorial_videos": _loads_safe(r["tutorial_videos_json"], []),
            "arch_badges": _loads_safe(r["arch_badges_json"], []),
            "boss_note": r["boss_note"],
            "sort_order": r["sort_order"],
            "updated_at": r["updated_at"],
        }
        platforms.append(item)
        plat_map[r["platform_key"]] = item

    route_rows = conn.execute(
        "SELECT * FROM virtual_supply_routes ORDER BY updated_at DESC, id ASC"
    ).fetchall()
    routes = []
    for rr in route_rows:
        eng = plat_map.get(rr["delivery_engine_key"], {})
        pri = plat_map.get(rr["upstream_source_key"], {})
        bak = plat_map.get(rr["backup_source_key"] or "", {})
        routes.append({
            "id": rr["id"],
            "route_name": rr["route_name"],
            "sku_category": rr["sku_category"],
            "sales_channels": rr["sales_channels"],
            "delivery_engine_key": rr["delivery_engine_key"],
            "delivery_engine_name": eng.get("platform_name", rr["delivery_engine_key"]),
            "warehouse_middleware": rr["warehouse_middleware"],
            "upstream_source_key": rr["upstream_source_key"],
            "upstream_source_name": pri.get("platform_name", rr["upstream_source_key"]),
            "backup_source_key": rr["backup_source_key"] or "",
            "backup_source_name": bak.get("platform_name", rr["backup_source_key"] or "未配置"),
            "active_source": rr["active_source"],
            "prepaid_balance_yuan": rr["prepaid_balance_yuan"],
            "prepaid_cap_yuan": rr["prepaid_cap_yuan"],
            "is_small_kameng": rr["upstream_source_key"] in SMALL_KAMENG_KEYS,
            "failover_status": rr["failover_status"],
            "assigned_staff": rr["assigned_staff"],
            "notes": rr["notes"],
            "updated_at": rr["updated_at"],
        })

    core_count = sum(1 for p in platforms if p["heat_level"] == "core")
    blocked_count = sum(1 for p in platforms if p["risk_grade"] == "blocked")
    official_shot_count = sum(1 for p in platforms if p["cover_mode"] == "official_web")
    small_kameng_routes = sum(1 for x in routes if x["is_small_kameng"])
    return {
        "viewer_role": viewer_role,
        "categories": VIRTUAL_CATEGORIES,
        "platforms": platforms,
        "routes": routes,
        "pipeline_stages": AGISO_KAMENG_PIPELINE_STAGES,
        "persona_matrix": PERSONA_DECISION_MATRIX,
        "risk_checklist": RISK_CHECKLIST,
        "small_kameng_max_yuan": SMALL_KAMENG_MAX_YUAN,
        "summary": {
            "platform_count": len(platforms),
            "core_count": core_count,
            "blocked_count": blocked_count,
            "official_shot_count": official_shot_count,
            "route_count": len(routes),
            "small_kameng_route_count": small_kameng_routes,
        },
    }
