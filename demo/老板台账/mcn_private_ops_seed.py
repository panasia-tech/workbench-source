#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · MCN私域运营中心（Twitter“油条”式三层流量金字塔 + 物理隔离 + 私域承接池 + MCN商单）
核心玩法拆分：
1. 三层“油条”金字塔矩阵：
   - 👑 主 IP 旗舰号（Flagship IP · 3席）：深耕人设与口碑，只靠专业干货、品牌商单与高客单转化，不干强引流脏活；
   - 🧩 垂直矩阵号（Vertical Matrix · 4席）：围绕 AI/设计/优惠/好物发内容，相互转发评论区互动抬高权重；
   - 🎯 引流先锋号（Funnel Scout / 油条式放量 · 3席）：低成本消耗型先锋号，负责公域大V评论区截流与测新诱饵词，物理环境与主 IP 完全隔离；
2. 四大私域安全岛承接池（企业微信活码主池 · 微信复购福利群 · Telegram/Discord 海外群 · ACG-Faka/爱发电订阅站）：
   公域随时有封号或限流风险，一律通过 Bio 短链或安全引导沉淀至私域承接复购；
3. 硬约束：严禁接入非官方协议 API；引流先锋号必须与主 IP 旗舰号物理隔离（独立真机/独立浏览器窗口与代理）。
"""

from __future__ import annotations
import sqlite3

MCN_PRIVATE_DDL = """
CREATE TABLE IF NOT EXISTS mcn_matrix_accounts (
    account_key TEXT PRIMARY KEY,
    account_name TEXT NOT NULL,
    platform TEXT NOT NULL CHECK (platform IN ('x_twitter', 'xiaohongshu', 'douyin', 'kuaishou', 'wechat_channels', 'youtube')),
    tier_role TEXT NOT NULL CHECK (tier_role IN ('flagship_ip', 'vertical_matrix', 'funnel_scout')),
    persona_topic TEXT NOT NULL DEFAULT '',
    funnel_hook TEXT NOT NULL DEFAULT '',
    private_pool_key TEXT NOT NULL DEFAULT 'pool_wecom_main',
    isolation_env TEXT NOT NULL DEFAULT '',
    publish_mode TEXT NOT NULL DEFAULT 'mobile_real' CHECK (publish_mode IN ('mobile_real', 'local_rpa')),
    followers_cnt INTEGER NOT NULL DEFAULT 0,
    monthly_leads_cnt INTEGER NOT NULL DEFAULT 0,
    monetization_mode TEXT NOT NULL DEFAULT 'private_funnel',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'warming', 'backup', 'rotated')),
    assigned_staff TEXT NOT NULL DEFAULT '赵宇',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS private_domain_pools (
    pool_key TEXT PRIMARY KEY,
    pool_name TEXT NOT NULL,
    carrier_type TEXT NOT NULL CHECK (carrier_type IN ('wecom', 'wechat_group', 'tg_discord', 'self_faka')),
    entry_guard_rule TEXT NOT NULL DEFAULT '',
    members_cnt INTEGER NOT NULL DEFAULT 0,
    daily_new_cnt INTEGER NOT NULL DEFAULT 0,
    conversion_rate_pct REAL NOT NULL DEFAULT 0,
    monthly_gmv_yuan INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'scaling', 'backup')),
    owner_staff TEXT NOT NULL DEFAULT '苏晴',
    notes TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS mcn_monetization_deals (
    id TEXT PRIMARY KEY,
    deal_title TEXT NOT NULL,
    account_key TEXT NOT NULL,
    deal_type TEXT NOT NULL CHECK (deal_type IN ('brand_sponsorship', 'private_membership', 'affiliate_rev', 'shop_commission')),
    gross_amount_yuan INTEGER NOT NULL DEFAULT 0,
    company_share_pct INTEGER NOT NULL DEFAULT 70,
    company_net_yuan INTEGER NOT NULL DEFAULT 0,
    settlement_cycle TEXT NOT NULL DEFAULT '月结对公',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled', 'pending')),
    owner_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_mcn_tier_plat ON mcn_matrix_accounts(tier_role, platform, status);
CREATE INDEX IF NOT EXISTS idx_mcn_deals_type ON mcn_monetization_deals(deal_type, status);
"""

MCN_FUNNEL_STEPS = [
    {"step_no": 1, "title": "先锋号放量测爆款", "desc": "用独立隔离的油条先锋号高频测选题与评论区截流，跑通高点击诱饵词。", "guard": "先锋号与主 IP 严禁同机同宽带"},
    {"step_no": 2, "title": "矩阵号联动放大", "desc": "垂直矩阵号同步转发、点赞、承接外网长文或代码动画成片扩声量。", "guard": "仅走真机或本地 RPA，禁用 API"},
    {"step_no": 3, "title": "合规跳转导私域", "desc": "主页 Bio 放短链/企业微信名片/社群入口，不直接在推文正文硬挂二维码。", "guard": "主号严禁硬广防限流"},
    {"step_no": 4, "title": "私域分层高复购", "desc": "普通粉进企微福利池复购卡券，高意向粉转 VIP 群或 ACG-Faka/爱发电订阅。", "guard": "私域收款与小店售后分开清晰记账"},
]

MCN_GOVERNANCE_RULES = [
    {
        "title": "「油条先锋号」与「主 IP 旗舰号」严格物理隔离",
        "level": "red",
        "detail": "先锋引流小号属于消耗型测试资产，严禁与主 IP 旗舰号共用同一台手机、同一个浏览器窗口或同一条宽带出口，防连坐牵连核心资产。",
    },
    {
        "title": "所有 MCN 与私域导流号禁用非官方 API",
        "level": "red",
        "detail": "X(Twitter)、小红书、抖音、快手全系矩阵发帖、评论区互动与私信引导均走「5G 真机」或「AdsPower 本地模拟点击」。",
    },
    {
        "title": "公域只做钩子与信任，成交与复购统一沉淀到私域池",
        "level": "amber",
        "detail": "利用企业微信活码、微信复购社群、Telegram/Discord 海外社群及自建发卡订阅承接留存，确保单号限流不影响历史粉丝变现。",
    },
    {
        "title": "MCN 商单与会员分成按笔入账核对净成",
        "level": "amber",
        "detail": "品牌商单、私域年度会员、联盟分佣与抖快小店佣金全部按总额 × 我司留存比例自动核算净收入，与主店账本对齐。",
    },
]

PLATFORM_LABELS = {
    "x_twitter": "X / Twitter",
    "xiaohongshu": "小红书",
    "douyin": "抖音",
    "kuaishou": "快手",
    "wechat_channels": "微信视频号",
    "youtube": "YouTube",
}

TIER_LABELS = {
    "flagship_ip": "主 IP 旗舰号",
    "vertical_matrix": "垂直矩阵号",
    "funnel_scout": "引流先锋(油条)",
}


def _make_account(
    account_key: str,
    account_name: str,
    platform: str,
    tier_role: str,
    *,
    persona_topic: str,
    funnel_hook: str,
    private_pool_key: str,
    isolation_env: str,
    publish_mode: str = "mobile_real",
    followers_cnt: int = 0,
    monthly_leads_cnt: int = 0,
    monetization_mode: str = "private_funnel",
    cover_image: str = "",
    theme_color: str = "#2563EB",
    status: str = "active",
    assigned_staff: str = "赵宇",
    ops_note: str = "",
    sort_order: int = 10,
) -> dict:
    return {
        "account_key": account_key,
        "account_name": account_name,
        "platform": platform,
        "tier_role": tier_role,
        "persona_topic": persona_topic,
        "funnel_hook": funnel_hook,
        "private_pool_key": private_pool_key,
        "isolation_env": isolation_env,
        "publish_mode": publish_mode,
        "followers_cnt": followers_cnt,
        "monthly_leads_cnt": monthly_leads_cnt,
        "monetization_mode": monetization_mode,
        "cover_image": cover_image,
        "theme_color": theme_color,
        "status": status,
        "assigned_staff": assigned_staff,
        "ops_note": ops_note,
        "sort_order": sort_order,
    }


MCN_MATRIX_ACCOUNTS: list[dict] = [
    # ---- 1. 主 IP 旗舰号 (3 席) ----
    _make_account(
        "mcn_x_flagship_tools",
        "@PanasiaTools · 出海效率实验室",
        "x_twitter",
        "flagship_ip",
        persona_topic="AI 工具实测、自动化代码动画与效率流",
        funnel_hook="长推文 Thread 讲透原理 -> 主页短链转 TG / 订阅站",
        private_pool_key="pool_tg_overseas",
        isolation_env="主号专属海外静态住宅家宽 · 独立 AdsPower Window-X01",
        publish_mode="local_rpa",
        followers_cnt=42800,
        monthly_leads_cnt=680,
        monetization_mode="creator_sub",
        cover_image="/assets/saas_portals/ai_token_hub.webp",
        theme_color="#0F172A",
        assigned_staff="周安",
        ops_note="品牌主号：承接海外 SaaS 分佣 + 爱发电/独立站年度订阅。",
        sort_order=11,
    ),
    _make_account(
        "mcn_xhs_flagship_design",
        "泛亚效率工坊（小红书行家主号）",
        "xiaohongshu",
        "flagship_ip",
        persona_topic="CAD 工程出图、AI 商拍与数字工作流",
        funnel_hook="干货图文末尾提示「看主页小店/行家预约」-> 企微活码",
        private_pool_key="pool_wecom_main",
        isolation_env="专属 iPhone 真机 + 一主4副独立 5G 卡 · 关 Wi-Fi",
        publish_mode="mobile_real",
        followers_cnt=29500,
        monthly_leads_cnt=540,
        monetization_mode="brand_and_shop",
        cover_image="/assets/opening_portals/xiaohongshu_1.webp",
        theme_color="#E11D48",
        assigned_staff="林婷",
        ops_note="高净值私域加粉主力号，同步直挂小红书小店技术服务单。",
        sort_order=12,
    ),
    _make_account(
        "mcn_wx_flagship_lab",
        "泛亚数字百宝箱（视频号IP）",
        "wechat_channels",
        "flagship_ip",
        persona_topic="日常软件省钱避坑、Manim 原理解说",
        funnel_hook="视频号主页直绑企业微信顾问 + 微信小店链接",
        private_pool_key="pool_wecom_main",
        isolation_env="法人实名主微信 + 专属真机 5G",
        publish_mode="mobile_real",
        followers_cnt=18600,
        monthly_leads_cnt=410,
        monetization_mode="private_funnel",
        cover_image="/assets/opening_portals/wechat_shop_1.webp",
        theme_color="#16A34A",
        assigned_staff="苏晴",
        ops_note="承接微信体系中高端客户咨询与企业福利卡券复购。",
        sort_order=13,
    ),

    # ---- 2. 垂直矩阵号 (4 席) ----
    _make_account(
        "mcn_dy_matrix_coupon",
        "吃喝省钱情报员（抖音矩阵1号）",
        "douyin",
        "vertical_matrix",
        persona_topic="瑞幸/霸王茶姬/肯德基券日常低价播报",
        funnel_hook="挂抖店小黄车直购 + 评论区「进吃喝福利群」",
        private_pool_key="pool_wechat_rebuy",
        isolation_env="专属真机 04 + 独立副卡1",
        publish_mode="mobile_real",
        followers_cnt=36200,
        monthly_leads_cnt=890,
        monetization_mode="shop_cart",
        cover_image="/assets/opening_portals/douyin_1.webp",
        theme_color="#2563EB",
        assigned_staff="陈晓雯",
        ops_note="每日接收 Remotion 批产 2 条口播短视频，主力推抖店出单。",
        sort_order=21,
    ),
    _make_account(
        "mcn_ks_matrix_daily",
        "老铁薅券指南（快手矩阵1号）",
        "kuaishou",
        "vertical_matrix",
        persona_topic="餐饮外卖券、电影门票低价对比",
        funnel_hook="快手小黄车直发 + 粉丝群每周免单抽奖导私域",
        private_pool_key="pool_wechat_rebuy",
        isolation_env="专属真机 05 + 独立副卡2",
        publish_mode="mobile_real",
        followers_cnt=24900,
        monthly_leads_cnt=620,
        monetization_mode="shop_cart",
        cover_image="/assets/opening_portals/kuaishou_1.webp",
        theme_color="#EA580C",
        assigned_staff="陈晓雯",
        ops_note="配合快手小店日常挂车，复购粉丝引导回微信社群长期买券。",
        sort_order=22,
    ),
    _make_account(
        "mcn_x_matrix_ai_digest",
        "@CodeAnimDaily · 每日动画脚本搬运",
        "x_twitter",
        "vertical_matrix",
        persona_topic="Manim/Remotion 炫酷动效源码展示",
        funnel_hook="主帖互动转发主号 + 回复给 GitHub/自建订阅站链接",
        private_pool_key="pool_faka_sub",
        isolation_env="独立家宽 Window-X02 + 本地 RPA 拟真发帖",
        publish_mode="local_rpa",
        followers_cnt=19400,
        monthly_leads_cnt=320,
        monetization_mode="creator_sub",
        cover_image="/assets/content_portals/remotion.webp",
        theme_color="#4F46E5",
        assigned_staff="赵宇",
        ops_note="专门帮主 IP 转发抬轿 + 把代码模板打包导去 ACG-Faka / 爱发电卖会员。",
        sort_order=23,
    ),
    _make_account(
        "mcn_yt_matrix_shorts",
        "DeskFlow Shorts · YouTube 短片矩阵",
        "youtube",
        "vertical_matrix",
        persona_topic="30 秒工具极客演示 Shorts",
        funnel_hook="简介置顶订阅站 + 同款效率工具 Affiliate 联盟分佣",
        private_pool_key="pool_tg_overseas",
        isolation_env="独立海外住宅家宽 Window-YT01",
        publish_mode="local_rpa",
        followers_cnt=31000,
        monthly_leads_cnt=440,
        monetization_mode="affiliate_rev",
        cover_image="/assets/content_portals/manim.webp",
        theme_color="#DC2626",
        assigned_staff="赵宇",
        ops_note="一鱼多吃：授权切片与英文版动画同步铺 YT Shorts 赚联盟返佣。",
        sort_order=24,
    ),

    # ---- 3. 引流先锋号 / 油条式放量号 (3 席 · 必须物理隔离) ----
    _make_account(
        "mcn_x_scout_pool_a",
        "X 先锋油条组 A（01~06 评论截流池）",
        "x_twitter",
        "funnel_scout",
        persona_topic="AI 热点大V评论区抢前排神评 + 互动转赞",
        funnel_hook="点赞转发主 IP 爆款，个人简介挂短链跳转 TG 免费福利群",
        private_pool_key="pool_tg_overseas",
        isolation_env="消耗池独立住宅家宽-S01（与旗舰号 100% 物理隔离）",
        publish_mode="local_rpa",
        followers_cnt=8900,
        monthly_leads_cnt=940,
        monetization_mode="private_funnel",
        cover_image="",
        theme_color="#D97706",
        status="active",
        assigned_staff="赵宇",
        ops_note="标准「油条」消耗先锋组：低成本测新钩子与热点截流，封1换1不心疼。",
        sort_order=31,
    ),
    _make_account(
        "mcn_xhs_scout_pool_b",
        "小红书轻测先锋池（出闲置测款 4 号）",
        "xiaohongshu",
        "funnel_scout",
        persona_topic="低成本测新虚拟需求与出闲置低价钩子",
        funnel_hook="私信回复「1」发企微活码或引导拍小店测试链接",
        private_pool_key="pool_wecom_main",
        isolation_env="备用安卓真机 09 + 一主4副副卡4（禁连办公室 Wi-Fi）",
        publish_mode="mobile_real",
        followers_cnt=4200,
        monthly_leads_cnt=510,
        monetization_mode="private_funnel",
        cover_image="",
        theme_color="#D97706",
        status="warming",
        assigned_staff="林婷",
        ops_note="新爆款先拿先锋号低成本试发，出单后再给旗舰行家号正式放大。",
        sort_order=32,
    ),
    _make_account(
        "mcn_dy_scout_pool_c",
        "抖快评论截流先锋号组（3 机轮换）",
        "douyin",
        "funnel_scout",
        persona_topic="同行爆款视频评论区问答截流 + 测标题完播",
        funnel_hook="小号挂测试车或私信导流微信复购福利群",
        private_pool_key="pool_wechat_rebuy",
        isolation_env="测试专用真机 10 + 第三方授权副卡（物理隔离开主店）",
        publish_mode="mobile_real",
        followers_cnt=6100,
        monthly_leads_cnt=430,
        monetization_mode="private_funnel",
        cover_image="",
        theme_color="#D97706",
        status="active",
        assigned_staff="陈晓雯",
        ops_note="高风险试错动作只走先锋号，主店号始终保持 100% 干净合规。",
        sort_order=33,
    ),
]


PRIVATE_DOMAIN_POOLS: list[dict] = [
    {
        "pool_key": "pool_wecom_main",
        "pool_name": "企业微信活码主承接池（国内主仓）",
        "carrier_type": "wecom",
        "entry_guard_rule": "启用多客服轮巡活码 · 单号日加人 <= 80 防频繁 · 自动打 来源标签",
        "members_cnt": 14200,
        "daily_new_cnt": 165,
        "conversion_rate_pct": 14.5,
        "monthly_gmv_yuan": 48600,
        "status": "active",
        "owner_staff": "苏晴",
        "notes": "主承接小红书/视频号来的技术服务与高客单咨询，直接转成交与年卡。",
        "sort_order": 1,
    },
    {
        "pool_key": "pool_wechat_rebuy",
        "pool_name": "吃喝玩乐老客复购微信社群（8 群）",
        "carrier_type": "wechat_group",
        "entry_guard_rule": "入群先领 2 元无门槛券 -> 每日定时发瑞幸/肯德基/影票秒杀链接",
        "members_cnt": 9850,
        "daily_new_cnt": 110,
        "conversion_rate_pct": 22.8,
        "monthly_gmv_yuan": 36400,
        "status": "scaling",
        "owner_staff": "陈晓雯",
        "notes": "承接抖店/快手小店老客户复购，群内跳转微信小店或自建发卡秒发，省去公域二次投流费。",
        "sort_order": 2,
    },
    {
        "pool_key": "pool_tg_overseas",
        "pool_name": "Telegram / Discord 海外效率工具社群",
        "carrier_type": "tg_discord",
        "entry_guard_rule": "X 油条先锋号先导免费频道 -> 机器人验证入群 -> 置顶付费工具与接单墙",
        "members_cnt": 11600,
        "daily_new_cnt": 140,
        "conversion_rate_pct": 8.4,
        "monthly_gmv_yuan": 29800,
        "status": "active",
        "owner_staff": "赵宇",
        "notes": "直接承接 X 矩阵与 YouTube Shorts 全球流量，防单个 X 账号限流丢粉。",
        "sort_order": 3,
    },
    {
        "pool_key": "pool_faka_sub",
        "pool_name": "ACG-Faka 独立站 + 爱发电创作者订阅池",
        "carrier_type": "self_faka",
        "entry_guard_rule": "搭配虚拟中心「ACG-Faka + 爱发电」自动发货卡密与源码包",
        "members_cnt": 3420,
        "daily_new_cnt": 38,
        "conversion_rate_pct": 31.2,
        "monthly_gmv_yuan": 24500,
        "status": "active",
        "owner_staff": "周安",
        "notes": "打通虚拟中心自建发卡收银：卖 Remotion/Manim 动画源码会员包与资料年卡。",
        "sort_order": 4,
    },
]


MCN_MONETIZATION_DEALS: list[dict] = [
    {
        "id": "deal-mcn-01",
        "deal_title": "海外效率 SaaS 12 月品牌测评商单（X 主号+矩阵联动）",
        "account_key": "mcn_x_flagship_tools",
        "deal_type": "brand_sponsorship",
        "gross_amount_yuan": 18000,
        "company_share_pct": 100,
        "company_net_yuan": 18000,
        "settlement_cycle": "交付后对公结算",
        "status": "active",
        "owner_staff": "周安",
        "notes": "主 IP Thread 测评 + 油条矩阵转发，1 条长推带完整代码动画演示。",
    },
    {
        "id": "deal-mcn-02",
        "deal_title": "私域年度自动化模板会员订阅（爱发电 + 独立站）",
        "account_key": "mcn_x_matrix_ai_digest",
        "deal_type": "private_membership",
        "gross_amount_yuan": 24500,
        "company_share_pct": 95,
        "company_net_yuan": 23275,
        "settlement_cycle": "T+1 原路提现",
        "status": "active",
        "owner_staff": "陈晓雯",
        "notes": "扣除平台 5% 通道费后净入账，续费率稳定。",
    },
    {
        "id": "deal-mcn-03",
        "deal_title": "吃喝卡券抖快矩阵月度 CPS 佣金分成",
        "account_key": "mcn_dy_matrix_coupon",
        "deal_type": "shop_commission",
        "gross_amount_yuan": 32000,
        "company_share_pct": 85,
        "company_net_yuan": 27200,
        "settlement_cycle": "月结对公 + 小店结算",
        "status": "settled",
        "owner_staff": "陈晓雯",
        "notes": "含抖店小黄车及快手小店带货佣金，其余 15% 计提运营激励。",
    },
    {
        "id": "deal-mcn-04",
        "deal_title": "AI / 云工具联盟分佣返现（YouTube & X 引流）",
        "account_key": "mcn_yt_matrix_shorts",
        "deal_type": "affiliate_rev",
        "gross_amount_yuan": 14600,
        "company_share_pct": 100,
        "company_net_yuan": 14600,
        "settlement_cycle": "月结",
        "status": "active",
        "owner_staff": "赵宇",
        "notes": "Shorts 简介与 TG 社群工具推荐墙被动佣金。",
    },
    {
        "id": "deal-mcn-05",
        "deal_title": "小红书工坊 1v1 工程出图/排障高客单私域转化",
        "account_key": "mcn_xhs_flagship_design",
        "deal_type": "private_membership",
        "gross_amount_yuan": 26800,
        "company_share_pct": 70,
        "company_net_yuan": 18760,
        "settlement_cycle": "按单周结",
        "status": "active",
        "owner_staff": "苏晴",
        "notes": "企微沉淀后转技术主管/设计师交付，30% 分给交付技术席位。",
    },
]


def ensure_mcn_private_seeded(conn: sqlite3.Connection) -> None:
    """幂等初始化 MCN私域运营中心（10 矩阵号 + 4 私域池 + 5 商单变现）"""
    conn.executescript(MCN_PRIVATE_DDL)
    for a in MCN_MATRIX_ACCOUNTS:
        conn.execute(
            """INSERT INTO mcn_matrix_accounts (
                account_key, account_name, platform, tier_role, persona_topic, funnel_hook,
                private_pool_key, isolation_env, publish_mode, followers_cnt,
                monthly_leads_cnt, monetization_mode, cover_image, theme_color,
                status, assigned_staff, ops_note, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(account_key) DO UPDATE SET
                account_name = excluded.account_name,
                platform = excluded.platform,
                tier_role = excluded.tier_role,
                persona_topic = excluded.persona_topic,
                funnel_hook = excluded.funnel_hook,
                private_pool_key = excluded.private_pool_key,
                isolation_env = excluded.isolation_env,
                publish_mode = excluded.publish_mode,
                monetization_mode = excluded.monetization_mode,
                cover_image = CASE
                    WHEN COALESCE(mcn_matrix_accounts.cover_image, '') = '' THEN excluded.cover_image
                    ELSE mcn_matrix_accounts.cover_image
                END,
                theme_color = excluded.theme_color,
                sort_order = excluded.sort_order""",
            (
                a["account_key"], a["account_name"], a["platform"], a["tier_role"],
                a["persona_topic"], a["funnel_hook"], a["private_pool_key"],
                a["isolation_env"], a["publish_mode"], a["followers_cnt"],
                a["monthly_leads_cnt"], a["monetization_mode"], a["cover_image"],
                a["theme_color"], a["status"], a["assigned_staff"], a["ops_note"], a["sort_order"],
            ),
        )
    pool_cnt = conn.execute("SELECT COUNT(*) FROM private_domain_pools").fetchone()[0]
    if pool_cnt == 0:
        for p in PRIVATE_DOMAIN_POOLS:
            conn.execute(
                """INSERT INTO private_domain_pools (
                    pool_key, pool_name, carrier_type, entry_guard_rule,
                    members_cnt, daily_new_cnt, conversion_rate_pct, monthly_gmv_yuan,
                    status, owner_staff, notes, sort_order
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    p["pool_key"], p["pool_name"], p["carrier_type"], p["entry_guard_rule"],
                    p["members_cnt"], p["daily_new_cnt"], p["conversion_rate_pct"],
                    p["monthly_gmv_yuan"], p["status"], p["owner_staff"], p["notes"], p["sort_order"],
                ),
            )
    deal_cnt = conn.execute("SELECT COUNT(*) FROM mcn_monetization_deals").fetchone()[0]
    if deal_cnt == 0:
        for d in MCN_MONETIZATION_DEALS:
            conn.execute(
                """INSERT INTO mcn_monetization_deals (
                    id, deal_title, account_key, deal_type, gross_amount_yuan,
                    company_share_pct, company_net_yuan, settlement_cycle,
                    status, owner_staff, notes
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    d["id"], d["deal_title"], d["account_key"], d["deal_type"],
                    d["gross_amount_yuan"], d["company_share_pct"], d["company_net_yuan"],
                    d["settlement_cycle"], d["status"], d["owner_staff"], d["notes"],
                ),
            )
    conn.commit()


def validate_new_mcn_account(conn: sqlite3.Connection, body: dict) -> dict:
    """校验新建 MCN 矩阵号：全矩阵禁用 API；油条先锋号严禁与主 IP 旗舰号共用手机或家宽环境"""
    ensure_mcn_private_seeded(conn)
    akey = (body.get("account_key") or "").strip().lower()
    aname = (body.get("account_name") or "").strip()
    plat = (body.get("platform") or "x_twitter").strip()
    tier = (body.get("tier_role") or "funnel_scout").strip()
    pub_mode = (body.get("publish_mode") or "mobile_real").strip()
    iso_env = (body.get("isolation_env") or "").strip()

    if not akey or not aname:
        raise ValueError("请填写账号英文标识与账号名称")
    if plat not in ("x_twitter", "xiaohongshu", "douyin", "kuaishou", "wechat_channels", "youtube"):
        raise ValueError("不支持的社媒平台")
    if tier not in ("flagship_ip", "vertical_matrix", "funnel_scout"):
        raise ValueError("矩阵层级必须是 主IP旗舰 / 垂直矩阵 / 引流先锋 之一")
    if pub_mode == "api" or pub_mode not in ("mobile_real", "local_rpa"):
        raise ValueError("硬规拦截：MCN 与引流矩阵号严禁使用第三方协议 API，必须走「真机」或「本地 RPA 模拟」！")

    shared_flag = bool(body.get("shared_with_flagship")) or any(
        bad in iso_env for bad in ("共用旗舰", "同主号", "shared_flagship", "同IP主号")
    )
    if tier == "funnel_scout" and shared_flag:
        raise ValueError("硬规拦截：引流先锋号（油条号）必须与主 IP 旗舰号物理隔离，严禁共用手机、窗口或宽带 IP！")
    if not iso_env:
        iso_env = "独立消耗测试环境（与主 IP 物理隔离）" if tier == "funnel_scout" else "1 机 1 副卡 / 独立家宽窗"

    try:
        followers = max(0, int(body.get("followers_cnt", 0) or 0))
        leads = max(0, int(body.get("monthly_leads_cnt", 0) or 0))
    except (TypeError, ValueError) as exc:
        raise ValueError("粉丝数与月引流人数必须为非负整数") from exc

    return {
        "account_key": akey,
        "account_name": aname,
        "platform": plat,
        "tier_role": tier,
        "persona_topic": (body.get("persona_topic") or "垂直引流内容发布").strip(),
        "funnel_hook": (body.get("funnel_hook") or "主页 Bio 短链跳转私域承接池").strip(),
        "private_pool_key": (body.get("private_pool_key") or "pool_wecom_main").strip(),
        "isolation_env": iso_env,
        "publish_mode": pub_mode,
        "followers_cnt": followers,
        "monthly_leads_cnt": leads,
        "monetization_mode": (body.get("monetization_mode") or "private_funnel").strip(),
        "cover_image": (body.get("cover_image") or "").strip(),
        "theme_color": (body.get("theme_color") or "#2563EB").strip(),
        "status": "warming" if tier == "funnel_scout" else "active",
        "assigned_staff": (body.get("assigned_staff") or "赵宇").strip(),
        "ops_note": (body.get("ops_note") or "").strip(),
    }


def validate_new_mcn_deal(conn: sqlite3.Connection, body: dict) -> dict:
    """校验登记 MCN 商单 / 私域变现记录并自动核算我司净成"""
    ensure_mcn_private_seeded(conn)
    title = (body.get("deal_title") or "").strip()
    akey = (body.get("account_key") or "").strip()
    dtype = (body.get("deal_type") or "brand_sponsorship").strip()
    if not title or not akey:
        raise ValueError("请填写变现项目名称并关联矩阵账号")
    if dtype not in ("brand_sponsorship", "private_membership", "affiliate_rev", "shop_commission"):
        raise ValueError("不支持的变现类型")
    row = conn.execute("SELECT account_key FROM mcn_matrix_accounts WHERE account_key = ?", (akey,)).fetchone()
    if not row:
        raise ValueError("关联的 MCN 矩阵账号不存在")
    try:
        gross = max(0, int(body.get("gross_amount_yuan", 0) or 0))
        share = max(0, min(100, int(body.get("company_share_pct", 70) or 70)))
    except (TypeError, ValueError) as exc:
        raise ValueError("总金额与留存比例必须为整数") from exc
    net_yuan = round(gross * (share / 100.0))
    return {
        "deal_title": title,
        "account_key": akey,
        "deal_type": dtype,
        "gross_amount_yuan": gross,
        "company_share_pct": share,
        "company_net_yuan": net_yuan,
        "settlement_cycle": (body.get("settlement_cycle") or "月结对公").strip(),
        "owner_staff": (body.get("owner_staff") or "陈晓雯").strip(),
        "notes": (body.get("notes") or "").strip(),
    }


def build_mcn_private_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    """构建 /api/bootstrap 使用的 MCN 私域运营中心全量数据"""
    ensure_mcn_private_seeded(conn)
    if viewer_role == "gm_office":
        return {}

    p_rows = conn.execute(
        "SELECT * FROM private_domain_pools ORDER BY sort_order ASC, pool_key ASC"
    ).fetchall()
    pools = [dict(pr) for pr in p_rows]
    pool_name_map = {p["pool_key"]: p["pool_name"] for p in pools}

    a_rows = conn.execute(
        "SELECT * FROM mcn_matrix_accounts ORDER BY sort_order ASC, account_key ASC"
    ).fetchall()
    accounts = []
    tier_counts = {"flagship_ip": 0, "vertical_matrix": 0, "funnel_scout": 0}
    total_followers = 0
    for ar in a_rows:
        t = ar["tier_role"]
        tier_counts[t] = tier_counts.get(t, 0) + 1
        total_followers += ar["followers_cnt"]
        item = dict(ar)
        item["platform_label"] = PLATFORM_LABELS.get(ar["platform"], ar["platform"])
        item["tier_label"] = TIER_LABELS.get(t, t)
        item["private_pool_name"] = pool_name_map.get(ar["private_pool_key"], "私域承接池")
        accounts.append(item)

    d_rows = conn.execute(
        "SELECT * FROM mcn_monetization_deals ORDER BY id ASC"
    ).fetchall()
    acc_name_map = {a["account_key"]: a["account_name"] for a in accounts}
    deals = []
    monthly_deal_net = 0
    for dr in d_rows:
        item = dict(dr)
        item["account_name"] = acc_name_map.get(dr["account_key"], dr["account_key"])
        monthly_deal_net += dr["company_net_yuan"]
        deals.append(item)

    return {
        "viewer_role": viewer_role,
        "accounts": accounts,
        "pools": pools,
        "deals": deals,
        "funnel_steps": MCN_FUNNEL_STEPS,
        "governance_rules": MCN_GOVERNANCE_RULES,
        "summary": {
            "account_count": len(accounts),
            "flagship_count": tier_counts["flagship_ip"],
            "matrix_count": tier_counts["vertical_matrix"],
            "scout_count": tier_counts["funnel_scout"],
            "pool_count": len(pools),
            "deal_count": len(deals),
            "total_followers": total_followers,
            "total_private_members": sum(p["members_cnt"] for p in pools),
            "monthly_gmv_yuan": sum(p["monthly_gmv_yuan"] for p in pools),
            "monthly_deal_net_yuan": monthly_deal_net,
        },
    }
