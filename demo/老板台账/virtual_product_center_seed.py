#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 虚拟中心（国内虚拟生态统筹：阿奇索 + 91卡券为主 · 其余站为辅）
核心业务口径（与「开店中心」公域开店完全区分）：
1. 综合电商（淘宝/闲鱼/小红书等）每多开 1 家店就多 1 份公域自然搜索曝光；
2. 虚拟中心所有渠道 **无任何公域自然曝光**，全靠外部导流承接，且 **以阿奇索 + 91卡券为核心主干**，
   其余卡盟、商业发卡、开源自建站、爱发电/面包多均为辅助/补充承接渠道；
3. 本中心只统筹**国内虚拟生态**（3 个阿奇索主用枢纽 + 9 个辅助/补充站点 + 5 项泛亚统筹台账），
   不收海外渠道、不搞主观打分矩阵；对中小卡盟单仓预存硬锁 ≤ ¥500 防跑路。
"""

from __future__ import annotations
import json
import sqlite3

SMALL_KAMENG_KEYS = ("kameng_yile", "kameng_rainbow")
SMALL_KAMENG_MAX_YUAN = 500

VIRTUAL_CENTER_DDL = """
CREATE TABLE IF NOT EXISTS virtual_platforms (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    tier TEXT NOT NULL DEFAULT 'auxiliary' CHECK (tier IN ('primary', 'auxiliary')),
    category_key TEXT NOT NULL CHECK (category_key IN ('public_fulfillment', 'kameng_supply', 'domestic_saas', 'open_source', 'creator_checkout')),
    category_name TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    cover_mode TEXT NOT NULL DEFAULT 'arch_card' CHECK (cover_mode IN ('official_web', 'arch_card')),
    cover_image TEXT NOT NULL DEFAULT '',
    official_url TEXT NOT NULL DEFAULT '',
    open_doc_url TEXT NOT NULL DEFAULT '',
    traffic_reality TEXT NOT NULL DEFAULT '',
    account_count_rule TEXT NOT NULL DEFAULT '',
    traffic_source_guide TEXT NOT NULL DEFAULT '',
    entity_requirement TEXT NOT NULL DEFAULT '',
    risk_grade TEXT NOT NULL DEFAULT 'safe' CHECK (risk_grade IN ('safe', 'caution')),
    fee_summary TEXT NOT NULL DEFAULT '',
    settlement_cycle TEXT NOT NULL DEFAULT '',
    prereqs_json TEXT NOT NULL DEFAULT '[]',
    setup_steps_json TEXT NOT NULL DEFAULT '[]',
    pitfalls_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    arch_badges_json TEXT NOT NULL DEFAULT '[]',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS virtual_supply_routes (
    id TEXT PRIMARY KEY,
    asset_role TEXT NOT NULL DEFAULT 'fulfillment_hub' CHECK (asset_role IN ('fulfillment_hub', 'kameng_pool', 'checkout_site')),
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
CREATE INDEX IF NOT EXISTS idx_virtual_routes_role ON virtual_supply_routes(asset_role, upstream_source_key, failover_status);
"""


VIRTUAL_CATEGORIES = [
    {"key": "all", "label": "全部国内渠道", "short": "全部"},
    {"key": "public_fulfillment", "label": "⭐ 主用：阿奇索体系", "short": "主用·阿奇索"},
    {"key": "kameng_supply", "label": "辅助 · 卡盟货源池", "short": "辅·卡盟"},
    {"key": "domestic_saas", "label": "辅助 · 商业发卡站", "short": "辅·商业发卡"},
    {"key": "open_source", "label": "辅助 · 开源自建站", "short": "辅·自建站"},
    {"key": "creator_checkout", "label": "辅助 · 创作资料收银", "short": "辅·创作收银"},
]


DOMESTIC_FLOW_STAGES = [
    {
        "step_no": 1,
        "title": "公域店铺 / 社媒引流获客",
        "actor": "流量入口端（淘宝/闲鱼/小红书/B站）",
        "summary": "所有流量必须在开店中心建好的公域店或小红书/B站主页获取；虚拟平台自身没有任何自然搜索曝光。",
        "rule": "只靠外部导流，绝不无意义多开一堆无流量的发卡网",
    },
    {
        "step_no": 2,
        "title": "阿奇索为主干 · 其余辅站按需承接",
        "actor": "⭐ 主：阿奇索 + 91卡券 ｜ 🔧 辅：自建/创作收银",
        "summary": "全司公域店出单 90%+ 统一收口至 1 个阿奇索+91卡券主号秒发；其余私域独立站、爱发电/面包多只作辅助补充承接。",
        "rule": "阿奇索为主干统管全局，避免多套系统各自为政导致超卖",
    },
    {
        "step_no": 3,
        "title": "辅助卡盟货源双轨兜底（≤ ¥500）",
        "actor": "91自有仓（主） / 亿乐·彩虹卡盟（辅）",
        "summary": "91 卡券优先扣减自有/直连券库，亿乐与彩虹卡盟只作辅助标准货源补充，缺货随时一键切换。",
        "rule": "中小卡盟单仓预存余额与上限硬锁 ≤ ¥500，随用随充",
    },
]


ECOM_VS_VIRTUAL_DIFF = [
    {
        "dimension": "平台自然曝光机制",
        "ecom_center": "有公域搜索/推荐流量（淘宝、闲鱼、拼多多、小红书自带买家）",
        "virtual_center": "0 自然曝光（阿奇索、卡盟、发卡站、爱发电均没有公开猜你喜欢或搜索流量）",
    },
    {
        "dimension": "主次架构与开店数量",
        "ecom_center": "在合规限额内每多开 1 家店，多占 1 份平台关键词与曝光坑位",
        "virtual_center": "阿奇索为主（全司 1 个总号统管），其余自建站/卡盟/商业发卡皆为辅（按需留 1 个，不多开）",
    },
    {
        "dimension": "流量与客户来源",
        "ecom_center": "平台内站内关键词、商品卡推荐与同城/闲置频道",
        "virtual_center": "100% 依赖外部引流（淘宝/闲鱼自动发卡链路、小红书笔记、B站视频、社群私域）",
    },
    {
        "dimension": "老板统筹核心抓手",
        "ecom_center": "盯主体资质配额、1 家宽 1 窗口防关联、一主 4 副电话卡与实景开店进度",
        "virtual_center": "盯阿奇索+91卡券防超卖主线、自建站 0 二清回款、及辅助卡盟 ≤ ¥500 防跑路红线",
    },
]


ORCHESTRATION_RULES = [
    {
        "title": "阿奇索为主、其余站为辅 · 0 自然曝光不多开",
        "level": "amber",
        "detail": "公域店铺成交主力全部走阿奇索+91卡券；卡盟、鲸发卡、ACG-Faka、爱发电、面包多仅作上游补充或私域辅助承接且均无搜索曝光，严禁无意义多开。",
    },
    {
        "title": "中小卡盟单仓预存硬上限 ≤ ¥500",
        "level": "red",
        "detail": "亿乐、彩虹协议等个人/小微卡盟存在断供或站长失联风险，单卡盟预存余额与额度上限强制锁死 ≤ ¥500（随用随充、日结清账），超限录入系统直接拦截。",
    },
    {
        "title": "商业 SaaS 二清清分需每日盯账",
        "level": "amber",
        "detail": "使用 16688(鲸发卡)、链动小铺等托管平台收单时，必须每日核查 T+1 回款与实名主体一致性；长期大流量私域优先迁往自签商户的 ACG-Faka / Dujiao-Next。",
    },
    {
        "title": "第三方搭建视频保持「未审查」明确标注",
        "level": "amber",
        "detail": "开源部署类 B 站视频来自第三方开发者，学习搭建流程时一律标示「此内容未经过审查」，严禁直接使用视频评论区未知来源附件或后门源码。",
    },
]


def _make_platform(
    platform_key: str,
    platform_name: str,
    category_key: str,
    category_name: str,
    *,
    tier: str | None = None,
    theme_color: str = "#2563EB",
    cover_mode: str = "arch_card",
    cover_image: str = "",
    official_url: str = "",
    open_doc_url: str = "",
    traffic_reality: str = "",
    account_count_rule: str = "",
    traffic_source_guide: str = "",
    entity_requirement: str = "",
    risk_grade: str = "safe",
    fee_summary: str = "",
    settlement_cycle: str = "",
    prereqs: list[str] | None = None,
    setup_steps: list[str] | None = None,
    pitfalls: list[str] | None = None,
    tutorial_videos: list[dict] | None = None,
    arch_badges: list[str] | None = None,
    ops_note: str = "",
    sort_order: int = 10,
) -> dict:
    resolved_tier = tier or ("primary" if category_key == "public_fulfillment" else "auxiliary")
    return {
        "platform_key": platform_key,
        "platform_name": platform_name,
        "tier": resolved_tier,
        "category_key": category_key,
        "category_name": category_name,
        "theme_color": theme_color,
        "cover_mode": cover_mode,
        "cover_image": cover_image,
        "official_url": official_url,
        "open_doc_url": open_doc_url,
        "traffic_reality": traffic_reality,
        "account_count_rule": account_count_rule,
        "traffic_source_guide": traffic_source_guide,
        "entity_requirement": entity_requirement,
        "risk_grade": risk_grade,
        "fee_summary": fee_summary,
        "settlement_cycle": settlement_cycle,
        "prereqs": prereqs or [],
        "setup_steps": setup_steps or [],
        "pitfalls": pitfalls or [],
        "tutorial_videos": tutorial_videos or [],
        "arch_badges": arch_badges or [],
        "ops_note": ops_note,
        "sort_order": sort_order,
    }


VIRTUAL_PLATFORMS: list[dict] = [
    # ---- 1. 公域自动发货总控 (public_fulfillment) ----
    _make_platform(
        "agiso",
        "阿奇索 · 全渠道自动发货总控",
        "public_fulfillment",
        "公域自动发货总控",
        theme_color="#2563EB",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/agiso.webp",
        official_url="https://www.agiso.com/",
        open_doc_url="https://www.agiso.com/detail/681",
        traffic_reality="附着公域店 · 不需多开",
        account_count_rule="全司 1 个阿奇索总账号授权绑定名下多平台所有店铺",
        traffic_source_guide="无自有曝光；靠你在「开店中心」开的淘宝、拼多多、闲鱼、抖店、小红书店产生订单",
        entity_requirement="个人/个体户/企业电商店铺均可订购工具月卡",
        risk_grade="safe",
        fee_summary="软件月租/年租（约 ¥15~45/店/月），0 GMV 流水抽成",
        settlement_cycle="货款直接进淘宝/拼多多/闲鱼官方店铺钱包（无二清）",
        prereqs=[
            "已在淘宝、拼多多、闲鱼、抖店或小红书开通实店并上架虚拟 SKU",
            "准备 1 个主控手机注册阿奇索账号，逐店完成官方服务市场授权",
            "闲鱼/小红书自动发货需在稳定桌面环境配合鱼店长或挂载保持在线",
        ],
        setup_steps=[
            "登录 agiso.com 注册公司唯一总控账号，在对应平台服务市场订购授权",
            "进入对应平台管理后台（如闲鱼自动发货），添加绑定在售店铺账号",
            "在宝贝管理中勾选「有卡密 / 无卡密自动发货」或关联 91 卡券仓库",
            "用 0.01 元测试拍单核验聊天框秒发文本、图片或自助提货页",
        ],
        pitfalls=[
            "禁止员工私自用个人号拆散注册十几个阿奇索账号，必须全部收口进公司总仓统筹对账",
            "部分平台修改商品标题或 SKU 编码后需在阿奇索同步映射，否则会触发漏发",
        ],
        tutorial_videos=[
            {
                "id": "vid-agiso-xy-km",
                "channel": "bilibili",
                "title": "闲鱼虚拟有卡密—阿奇索自动发货（官方小课堂）",
                "author": "阿奇索自动发货",
                "duration": "01:44",
                "raw_url": "https://www.bilibili.com/video/BV1zx4y1R7rh/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1zx4y1R7rh&page=1&high_quality=1&autoplay=0",
                "scope": "闲鱼店铺配置有卡密自动秒发",
                "review_status": "official",
                "verify_record": "阿奇索B站官方号实录",
            },
            {
                "id": "vid-agiso-xy-bufa",
                "channel": "bilibili",
                "title": "闲鱼自动发货手动补发-阿奇索小课堂",
                "author": "阿奇索自动发货",
                "duration": "00:43",
                "raw_url": "https://www.bilibili.com/video/BV1dc4mz3E7X/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1dc4mz3E7X&page=1&high_quality=1&autoplay=0",
                "scope": "异常订单手动补发操作",
                "review_status": "official",
                "verify_record": "阿奇索B站官方号实录",
            },
            {
                "id": "vid-agiso-xy-img",
                "channel": "bilibili",
                "title": "闲鱼如何自动发图片-闲鱼自动发货",
                "author": "阿奇索自动发货",
                "duration": "01:43",
                "raw_url": "https://www.bilibili.com/video/BV1Wi421h7VW/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1Wi421h7VW&page=1&high_quality=1&autoplay=0",
                "scope": "核销码截图/兑换图自动发送",
                "review_status": "official",
                "verify_record": "阿奇索B站官方号实录",
            },
            {
                "id": "vid-agiso-doc-681",
                "channel": "official",
                "title": "阿奇索官方帮助：91卡券对接与多平台自动发货配置",
                "author": "阿奇索官网文档",
                "duration": "官方图文",
                "raw_url": "https://www.agiso.com/detail/681",
                "embed_url": "",
                "scope": "91卡券与全平台发货",
                "review_status": "official",
                "verify_record": "agiso.com 官方文档直链",
            },
        ],
        arch_badges=["统管81家公域店", "0 GMV抽成", "无曝光纯工具"],
        ops_note="统管「开店中心」全部公域电商店铺的核心自动发货中枢；先开店有曝光出单，再靠它实现 24 小时秒发。",
        sort_order=1,
    ),
    _make_platform(
        "kami91",
        "91 卡券仓库 · 统一库存与货源中间件",
        "public_fulfillment",
        "公域自动发货总控",
        theme_color="#1D4ED8",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/kami91.webp",
        official_url="https://mai.91kami.com/",
        open_doc_url="https://www.agiso.com/detail/378",
        traffic_reality="后台库存仓 · 严禁多开",
        account_count_rule="全司固定 1 个 91 卡券主仓统筹全平台共享库存，绝不多开拆分",
        traffic_source_guide="纯后台中间件，面向内部阿奇索/多店供货，无任何买家侧前端页面",
        entity_requirement="同阿奇索主账号直接授权登录 mai.91kami.com",
        risk_grade="safe",
        fee_summary="共享库存免费；接口高速补单/短信提示按需消耗奇豆",
        settlement_cycle="不经手前端买家货款（只管库存扣减与上游采购结算）",
        prereqs=[
            "先拥有阿奇索主控账号（mai.91kami.com 使用阿奇索体系登录）",
            "梳理需共用库存的商品卡种（如餐饮券、影城票、会员兑换码）",
            "准备好上游卡盟或自有 API 的 AppId、Secret 与商品编号",
        ],
        setup_steps=[
            "登录 mai.91kami.com，将所有电商分店统一授权接入同一 91 仓库",
            "新建「卡券库 / 卡种」，批量导入自有卡密或在「标准/自有货源」填上游对接参数",
            "设置库存低水位预警与备选货源，并在阿奇索商品模板中关联该卡种",
        ],
        pitfalls=[
            "奇豆清零后接口自动补单会停摆，统筹看板每周需查 1 次奇豆余量",
            "买家申请售后退款后须核查「回库卡券」，确认券码未核销才能回库再售",
        ],
        tutorial_videos=[
            {
                "id": "vid-kami91-bili",
                "channel": "bilibili",
                "title": "91卡券小程序操作回库卡密 - 阿奇索小课堂",
                "author": "阿奇索自动发货",
                "duration": "00:44",
                "raw_url": "https://www.bilibili.com/video/BV1mAa6zsEfv/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1mAa6zsEfv&page=1&high_quality=1&autoplay=0",
                "scope": "退款卡密安全回库操作",
                "review_status": "official",
                "verify_record": "阿奇索官方频道实录",
            }
        ],
        arch_badges=["多店共用1个总仓", "防超卖", "衔接卡盟API"],
        ops_note="把前端几十个电商店的库存合在 1 个仓库里扣减，再也不用手动拆表；也是对接下游卡盟的标准枢纽。",
        sort_order=2,
    ),
    _make_platform(
        "agiso_open",
        "阿奇索开放平台 Open API / 码速达热备",
        "public_fulfillment",
        "公域自动发货总控",
        theme_color="#0F172A",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/agiso_open.webp",
        official_url="https://open.agiso.com/",
        open_doc_url="https://open.agiso.com/",
        traffic_reality="技术接口 & 备选热切换引擎",
        account_count_rule="按企业内部研发配 1 个开放平台应用；高单量核心单店可加挂码速达作热备",
        traffic_source_guide="无前端获客能力，专为公域成交流程自动化（工单、远程服务交付）提供接口",
        entity_requirement="需开发者配置公网 HTTPS 回调地址与签名校验",
        risk_grade="safe",
        fee_summary="开放平台开发者接入免费；服务市场热备工具按月订阅",
        settlement_cycle="纯技术调度层（不经手资金）",
        prereqs=[
            "确认服务端具备公网 HTTPS 接口接收 Webhook 订单推送",
            "从 open.agiso.com 获取 AppId 与 AppSecret 并写入环境密钥",
        ],
        setup_steps=[
            "在开放平台控制台创建应用并开启「订单支付推送（aldsp）」订阅",
            "接入 MD5 + Timestamp 防重放验签逻辑，自动识别 SKU 派发交付工单",
            "交付完成后自动调用发货回写接口同步物流/虚拟状态，防止公域店超时",
        ],
        pitfalls=[
            "禁止关闭 Sign 签名直接裸露回调接口，否则可能被恶意伪造已付款通知",
        ],
        arch_badges=["AppId+Secret", "Webhook回调", "服务市场热备"],
        ops_note="统筹刷机、消除虚拟化等 4 步工具服务的自动工单接通；日常也配合服务市场备选工具做热切兜底。",
        sort_order=3,
    ),

    # ---- 2. 上游卡盟供货源 (kameng_supply) ----
    _make_platform(
        "kameng_yile",
        "亿乐协议 / 主流对接卡盟池（限额 ¥500）",
        "kameng_supply",
        "上游卡盟供货源",
        theme_color="#D97706",
        cover_mode="arch_card",
        official_url="https://mai.91kami.com/",
        open_doc_url="https://www.agiso.com/detail/681",
        traffic_reality="纯后台货源池 · 无曝光",
        account_count_rule="只需 1 个采购对接号接入 91 卡券，多注册卡盟账号不会增加任何销量",
        traffic_source_guide="纯上游批发补货端；下游销量全看淘宝/拼多多/闲鱼主店卖了多少单",
        entity_requirement="普通实名账户开通即可，关键靠接口对接 91 卡券标准货源",
        risk_grade="caution",
        fee_summary="批发货源差价约 3%~12%（视点卡与权益渠道实时波动）",
        settlement_cycle="预付款充值实时扣款（全司硬规：单卡盟预存余额与上限严禁超 ¥500）",
        prereqs=[
            "核查该卡盟是否支持 91 卡券「亿乐标准货源协议」对接",
            "在个人中心生成接口对接站址、Token/AppID 与 API 密钥",
            "必须同步备好至少 1 个替代上游或自有库存备用槽",
        ],
        setup_steps=[
            "注册卡盟采购账号并只做小额首充（严禁超过 ¥200~500 试水）",
            "进入 91 卡券仓库 -> 货源 -> 添加「标准货源（亿乐对接）」，填入站址与密钥",
            "测试接口连通并映射 91 卡种，在泛亚台账登记该线路与 ¥500 上限锁",
        ],
        pitfalls=[
            "最大风险是小站长突发跑路或通道冻结：单仓余额任何时候不能超过 ¥500，日清日结",
            "遇到异常低价货源需警惕黑卡/盗刷连坐售后，正牌高频餐饮券严禁从不明小卡盟采购",
        ],
        arch_badges=["91标准货源对接", "硬锁 ≤ ¥500", "随用随充"],
        ops_note="用来做点卡、短效会员测款的上游补货池。平台没曝光全靠自家电商引流，且绝对不能往卡盟里压大额预付款。",
        sort_order=11,
    ),
    _make_platform(
        "kameng_rainbow",
        "彩虹协议 / 中小卡盟备选供货池（限额 ¥500）",
        "kameng_supply",
        "上游卡盟供货源",
        theme_color="#B45309",
        cover_mode="arch_card",
        traffic_reality="纯后台备选货源 · 无曝光",
        account_count_rule="仅按需挂载 1 个备选槽（Backup），主源不断货时零余额闲置",
        traffic_source_guide="无前端曝光能力，仅在主卡盟缺货或接口超时作临时替补货源",
        entity_requirement="个人/工作室采购号即可，须接入白名单 IP 与接口秘钥",
        risk_grade="caution",
        fee_summary="批发差价 + 部分站点附带 1%~3% 通道费",
        settlement_cycle="预付款直扣（单仓硬锁 ≤ ¥500，用多少充多少）",
        prereqs=[
            "确认对接站点支持稳定卡密接口输出且可设 91 卡券/自建站白名单",
            "只在小卡盟断货应急时临时充值启动",
        ],
        setup_steps=[
            "取得对接接口 URL、商户 ID 与对接密钥",
            "挂载至 91 卡券或自建站「备选货源」位置，预存上限设定 ≤ ¥500",
            "切换顶替后必须人工抽检前 3 笔订单卡密可用率",
        ],
        pitfalls=[
            "部分个人小站稳定性较差，夜间接口偶发超时需防重复扣款或掉单",
        ],
        arch_badges=["Backup热备槽", "硬锁 ≤ ¥500", "用时再充"],
        ops_note="仅留在备用位置防主源卡单，严禁把主力资金和日常高频供货放进小型彩虹卡盟。",
        sort_order=12,
    ),

    # ---- 3. 国内商业发卡收银台 (domestic_saas) ----
    _make_platform(
        "faka_16688",
        "16688 / 鲸发卡（国内商业发卡 SaaS）",
        "domestic_saas",
        "商业发卡收银台",
        theme_color="#0284C7",
        cover_mode="arch_card",
        official_url="https://www.jingfaka.cn/",
        traffic_reality="无自然曝光 · 靠外部引流",
        account_count_rule="只需开 1 个商家收银后台承接外部流量；多开不能多赚曝光",
        traffic_source_guide="仅作落地收款页与发卡工具；必须靠微信群、小红书、B站或教程页把人引过来买单",
        entity_requirement="需准备真实个人身份证或个体户营业执照、实名收款支付宝/银行卡",
        risk_grade="safe",
        fee_summary="按成交笔数抽佣约 2%~5%（免服务器搭建成本）",
        settlement_cycle="平台 T+1 结算提现至绑定实名账户",
        prereqs=[
            "实测其官网入口域名（jingfaka.cn）偶发证书波动，入驻前需确认当期有效商家域",
            "规划好外部引流载体（例如公众号菜单、私域短链或售后补单二维码）",
        ],
        setup_steps=[
            "在有效商家后台完成实名入驻认证与提现结算卡绑定",
            "创建虚拟商品分类、上传卡密并设置限购频次与防刷开关",
            "复制专属购卡链接投放至自媒体私域或买家指引页",
        ],
        pitfalls=[
            "切勿以为入驻了鲸发卡就会有自然买家上门，没有外部导流就是零销量",
            "严禁在平台上架易引发恶意投诉的敏感商品，抽查触发即暂缓提现",
        ],
        arch_badges=["免搭建托管", "无曝光靠导流", "T+1清分"],
        ops_note="适合不想运维服务器的私域发卡备选托管站，开 1 个够用，关键是把前端社媒流量导过来。",
        sort_order=21,
    ),
    _make_platform(
        "liandong_xiaopu",
        "链动小铺（国内商业发卡 SaaS）",
        "domestic_saas",
        "商业发卡收银台",
        theme_color="#059669",
        cover_mode="arch_card",
        traffic_reality="无自然曝光 · 靠外部引流",
        account_count_rule="全司最多维护 1 个商户号；所有外部私域卡密分流统一收口",
        traffic_source_guide="没有站内公域流量，适合贴在社群公告、售后文档或老客复购入口末尾",
        entity_requirement="需完成个人/个体户实名认证并绑定个人或对公收款渠道",
        risk_grade="safe",
        fee_summary="约 2%~3% 通道与服务综合费率",
        settlement_cycle="T+1 自动或手动申请提现",
        prereqs=[
            "确定承接私域流量的合规标准卡密类目（激活码、优惠券、资料兑换码）",
            "备妥实名手机号、认证主体及联系售后微信号",
        ],
        setup_steps=[
            "注册链动小铺商户并完成实名资质审核",
            "配置商品页图文与购买须知，开启下单短信/页面直显卡密",
            "把短链接挂载在私域客服自动回复或老客复购群公告里",
        ],
        pitfalls=[
            "注意每日关注结算回款流水；平台若更新敏感词库需及时调整商品标题描述",
        ],
        arch_badges=["私域收银", "免运维", "1个号统管"],
        ops_note="国内商业寄售 SaaS 备选之一，不花精力折腾服务器时用来承接小体量私域复购。",
        sort_order=22,
    ),
    _make_platform(
        "shuka_yunmao",
        "数卡 5188 / 云猫寄售（轻量托管发卡备选）",
        "domestic_saas",
        "商业发卡收银台",
        theme_color="#6366F1",
        cover_mode="arch_card",
        traffic_reality="无自然曝光 · 仅备选收银",
        account_count_rule="平时不重仓使用，仅留 1 个实名备用账号应急分流",
        traffic_source_guide="零自然流量，全靠社群或网盘说明页点链接进入付款",
        entity_requirement="基础实名开户并绑定真实收款方式",
        risk_grade="caution",
        fee_summary="约 3%~5% 通道手续费 + 提现规则限制",
        settlement_cycle="T+1 人工或系统审核提现",
        prereqs=[
            "仅在主力发卡通道维护或需独立分账测试时启用",
        ],
        setup_steps=[
            "实名入驻并只测试 10~20 条小额卡密核验提现时效",
            "每日晚间准时把账上可提余额全部提回自有银行卡",
        ],
        pitfalls=[
            "禁止在中小商业发卡平台留存过夜大额资金；遇大促并发建议切回自建站或公域阿奇索",
        ],
        arch_badges=["备用分流", "当日清余额", "无曝光"],
        ops_note="仅作应急备选收银通道，不长期存留货款。",
        sort_order=23,
    ),

    # ---- 4. 开源自建独立站 (open_source) ----
    _make_platform(
        "acg_faka",
        "异次元发卡 ACG-Faka（开源自建独立站主力）",
        "open_source",
        "开源自建独立站",
        theme_color="#EC4899",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/acg_faka.webp",
        official_url="https://github.com/lizhipay/acg-faka",
        open_doc_url="https://github.com/lizhipay/acg-faka/releases",
        traffic_reality="独立站点 · 100% 自己导流",
        account_count_rule="全司建 1 个主品牌独立发卡站即可（域名越多分散权重越难记，不必多开）",
        traffic_source_guide="纯自建私域商城：靠小红书笔记、B站教程简介、公域包裹售后卡或老客微信导流转化",
        entity_requirement="需个体户/有限公司营业执照申请支付宝当面付或微信直连商户（资金直进自家号）",
        risk_grade="safe",
        fee_summary="源码开源 0 元（仅自付官方支付宝/微信 0.6%~1% 手续费，无二清抽佣）",
        settlement_cycle="资金直接实时结算到自家认证商户号（T+0/D+1 原路到账）",
        prereqs=[
            "准备好已备案（国内）或香港/轻量合规云服务器 + 1 个主域名 + HTTPS 证书",
            "用个体户或有限公司提前批好支付宝「当面付 / 电脑网站支付」等直连接口",
            "使用 GitHub 官方仓库 v3.8.6+ 最新发行版（切忌网上瞎下未知二开带后门压缩包）",
        ],
        setup_steps=[
            "在服务器安装宝塔或 Docker，拉取 lizhipay/acg-faka 官方最新稳定版源码",
            "绑定独立域名并开启 HTTPS 强制跳转与网站伪静态",
            "登录后台填入个体户支付宝当面付 AppID / 秘钥，完成 0.01 元真单回调验签",
            "在站内挂好货源/卡密与教程指引，将域名写进私域落地页",
        ],
        pitfalls=[
            "自建站刚上线访问量为零，必须配合前段社媒引流（绝不能建完干等流量）",
            "必须及时关注官方仓库安全补丁升级，严禁使用第三方来历不明“破解美化包”防被挂马",
        ],
        tutorial_videos=[
            {
                "id": "vid-acg-bili-1",
                "channel": "bilibili",
                "title": "异次元发卡搭建保姆级教程【新手部署流程参考】",
                "author": "优彩云互联",
                "duration": "04:11",
                "raw_url": "https://www.bilibili.com/video/BV1f841197Jj/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1f841197Jj&page=1&high_quality=1&autoplay=0",
                "scope": "宝塔/服务器搭建异次元发卡全步骤",
                "review_status": "unreviewed",
                "verify_record": "B站第三方搭建教程 · 此内容未经过审查（源码请只从GitHub官方下载）",
            },
            {
                "id": "vid-acg-bili-2",
                "channel": "bilibili",
                "title": "异次元荔枝发卡系统源码部署与支付对接演示",
                "author": "异构源码搭建",
                "duration": "10:07",
                "raw_url": "https://www.bilibili.com/video/BV1CoB4BkE7p/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1CoB4BkE7p&page=1&high_quality=1&autoplay=0",
                "scope": "环境配置与支付接口接入参考",
                "review_status": "unreviewed",
                "verify_record": "B站第三方搭建教程 · 此内容未经过审查",
            },
        ],
        arch_badges=["v3.8.6 活跃开源", "资金直进自家户", "0二清·靠导流"],
        ops_note="当前最稳的自建私域收银底座：只搭 1 套主站，把全司微信/小红书/B站导出来的私域单全部接进来，省掉所有发卡平台抽成。",
        sort_order=31,
    ),
    _make_platform(
        "dujiaoka",
        "独角数卡 / Dujiao-Next（经典开源发卡）",
        "open_source",
        "开源自建独立站",
        theme_color="#16A34A",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/dujiaoka.webp",
        official_url="https://github.com/assimon/dujiaoka",
        open_doc_url="https://github.com/assimon/dujiaoka",
        traffic_reality="独立站点 · 100% 自己导流",
        account_count_rule="与 ACG-Faka 二选一部署 1 套即可，不需要重复维护两套独立站",
        traffic_source_guide="无自然曝光；完全承接外部私域、公众号、社媒引导过来的购买订单",
        entity_requirement="需自备云服务器及个体户/企业直连支付商户权限",
        risk_grade="safe",
        fee_summary="开源 0 元（仅自付官网直连通道费 0.6%~1%）",
        settlement_cycle="资金直接进入自签支付宝/微信商户号",
        prereqs=[
            "实况提示：assimon/dujiaoka 原仓已于 2026-10-22 归档只读，新建站点优先选其活跃分支 Dujiao-Next 或 ACG-Faka",
            "准备 Docker/PHP8+Nginx 环境与自签支付商户秘钥",
        ],
        setup_steps=[
            "拉取 Dujiao-Next 活跃发行版并配置 `.env` 数据库与 Redis 队列",
            "在后台配置当面付/微信直连回调域名并启用防 CC 与限购验证码",
            "上架卡密 SKU，将独立站链接绑定到各平台引导话术",
        ],
        pitfalls=[
            "旧版原仓库不再接收安全修复，禁止新项目直接沿用长期未修补的陈旧镜像",
        ],
        tutorial_videos=[
            {
                "id": "vid-dujiaoka-bili",
                "channel": "bilibili",
                "title": "独角数卡新版本搭建自动发货网站与支付接口部署演示",
                "author": "程序员大B哥",
                "duration": "04:12",
                "raw_url": "https://www.bilibili.com/video/BV1YQ4i6tEAf/",
                "embed_url": "https://player.bilibili.com/player.html?bvid=BV1YQ4i6tEAf&page=1&high_quality=1&autoplay=0",
                "scope": "独角数卡安装配置参考",
                "review_status": "unreviewed",
                "verify_record": "B站第三方搭建视频 · 此内容未经过审查（注意选最新维护分支）",
            }
        ],
        arch_badges=["12.1k Stars经典", "原仓2026-10归档", "0平台抽佣"],
        ops_note="实测官方源码仓已挂只读归档条，搭建时直接选维护版 Dujiao-Next 或 ACG-Faka。",
        sort_order=32,
    ),

    # ---- 5. 创作与数字资料收银 (creator_checkout) ----
    _make_platform(
        "afdian",
        "爱发电 Afdian（订阅制 / 数字作品收银）",
        "creator_checkout",
        "创作资料收银",
        theme_color="#8B5CF6",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/afdian.webp",
        official_url="https://afdian.com/",
        open_doc_url="https://guide.afdian.com/new/for-new-creators",
        traffic_reality="创作者主页 · 主要靠内容导流",
        account_count_rule="按团队 IP 或主品牌开 1 个创作者主页即可，不刷多号",
        traffic_source_guide="仅极少量站内推荐，90%+ 靠 B站视频简介、小红书笔记或 GitHub README 引流发电",
        entity_requirement="创作者实名认证并绑定收款银行卡/支付宝（支持个体及个人创作收益）",
        risk_grade="safe",
        fee_summary="创作者平台服务费约 6%（含支付通道成本）",
        settlement_cycle="按平台月度/申请提现周期结算",
        prereqs=[
            "准备团队展示头图、合规原创商品说明（如 AI 设计模板、CAD 图集、工具脚本说明）",
            "如需买单即得激活码，在开发者设置启用 Webhook 回调通知",
        ],
        setup_steps=[
            "前往 afdian.com 登录并开通创作者页面",
            "新建「赞助档位 / 单品商品」，配置好赞助后可见网盘口令或兑换指南",
            "把主页短链放在 B站简介、小红书评论/私信引导处承接转化",
        ],
        pitfalls=[
            "官方对侵权盗版、游戏外挂或违规灰产极度敏感，只上架合规原创资料与工具授权",
        ],
        tutorial_videos=[
            {
                "id": "vid-afdian-guide",
                "channel": "official",
                "title": "爱发电官方创作者新手开户与发布发电方案指南",
                "author": "爱发电官方帮助",
                "duration": "官方图文",
                "raw_url": "https://guide.afdian.com/new/for-new-creators",
                "embed_url": "",
                "scope": "创作者主页开通与商品配置",
                "review_status": "official",
                "verify_record": "guide.afdian.com 官方文档直链",
            }
        ],
        arch_badges=["官方创作订阅", "支持Webhook", "1个主页收口"],
        ops_note="承接 AI 提示词合集、原创软件工具插件包的好工具，开 1 个主品牌页配合 B 站引流很稳。",
        sort_order=41,
    ),
    _make_platform(
        "mianbaoduo",
        "面包多 MBD（mbd.pub 轻量数字资料变现）",
        "creator_checkout",
        "创作资料收银",
        theme_color="#F59E0B",
        cover_mode="official_web",
        cover_image="/assets/virtual_portals/mianbaoduo.webp",
        official_url="https://mbd.pub/",
        open_doc_url="https://mbd.pub/",
        traffic_reality="无自然曝光 · 靠外部一跳直买",
        account_count_rule="开 1 个创作者收款号，内部可放多款数字资料品，不用开多个账号",
        traffic_source_guide="纯交付收银台；适合把小红书、抖音、公众号内容用户直接一跳带进微信内购",
        entity_requirement="微信扫码一键注册并完成实名提现账户绑定",
        risk_grade="safe",
        fee_summary="平台服务费约 5%（其余归创作者可提余额）",
        settlement_cycle="按平台周期/规则结算至绑定账户",
        prereqs=[
            "注意统一访问 https://mbd.pub/（旧 mianbaoduo.com 域证书异常，链接投 mbd.pub 短链）",
            "备妥待交付压缩包、PDF 说明书或网盘提取码文本",
        ],
        setup_steps=[
            "访问 mbd.pub 登录并新建数字作品/付费文章",
            "上传交付文件或填写买后可见口令密码",
            "复制商品二维码或 mbd.pub 短链放入前端引流文案末尾",
        ],
        pitfalls=[
            "只放单个轻量文件/文档交付；大批量高频消费品卡密仍应走阿奇索+91卡券链路",
        ],
        arch_badges=["mbd.pub入口", "微信扫码买即下", "0建站门槛"],
        ops_note="微信生态打开速度极快，用来兜住公众号/小红书引流过来的单次电子说明书或模板交易很顺手。",
        sort_order=42,
    ),
]


VIRTUAL_SUPPLY_ROUTES: list[dict] = [
    {
        "id": "vr-agiso-hub",
        "asset_role": "fulfillment_hub",
        "route_name": "泛亚阿奇索总控主号（统管全网公域电商店）",
        "sku_category": "餐饮电子券 · 电影票 · 工具服务预约 · 数码软件",
        "sales_channels": "已绑定开店中心名下淘宝 · 拼多多 · 闲鱼 · 小红书 · 抖店在售店",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券仓库（总仓直连）",
        "upstream_source_key": "kami91",
        "backup_source_key": "agiso_open",
        "active_source": "primary",
        "prepaid_balance_yuan": 0,
        "prepaid_cap_yuan": 0,
        "failover_status": "ready",
        "assigned_staff": "陈晓雯",
        "notes": "全司只维护 1 个阿奇索总账号统管所有公域电商单店；店铺资金全部官方原路入账，0 二清抽佣。",
    },
    {
        "id": "vr-catering-movie",
        "asset_role": "fulfillment_hub",
        "route_name": "餐饮电子券 & 电影票 · 91卡券共享总仓",
        "sku_category": "万达/银泰影城票 · 星巴克/肯德基/瑞幸代金券",
        "sales_channels": "淘宝/闲鱼/小红书多店共用同一券库",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券仓库（自有券库防超卖）",
        "upstream_source_key": "kami91",
        "backup_source_key": "faka_16688",
        "active_source": "primary",
        "prepaid_balance_yuan": 0,
        "prepaid_cap_yuan": 0,
        "failover_status": "ready",
        "assigned_staff": "陈晓雯",
        "notes": "不拆多个小仓库：十余家销售小店全挂这一座 91 券库实时扣减，退款券经阿奇索核实后一键回库。",
    },
    {
        "id": "vr-kameng-trial",
        "asset_role": "kameng_pool",
        "route_name": "亿乐卡盟小额补货号（硬锁 ≤ ¥500 防跑路）",
        "sku_category": "短效会员月卡 · 网盘积分 · 小众点卡",
        "sales_channels": "仅作 91 卡券标准货源接入（承接拼多多/闲鱼单）",
        "delivery_engine_key": "agiso",
        "warehouse_middleware": "91卡券标准货源协议",
        "upstream_source_key": "kameng_yile",
        "backup_source_key": "kameng_rainbow",
        "active_source": "primary",
        "prepaid_balance_yuan": 380,
        "prepaid_cap_yuan": 500,
        "failover_status": "ready",
        "assigned_staff": "陈晓雯",
        "notes": "严格执行随用随充 + 日结清账，单仓余额严禁超过 ¥500；遇到缺货立刻热切至备选源。",
    },
    {
        "id": "vr-acg-site",
        "asset_role": "checkout_site",
        "route_name": "泛亚私域自建发卡站（ACG-Faka 唯一主站）",
        "sku_category": "CAD/AI模板包 · 工具激活码 · 老客私域直购",
        "sales_channels": "小红书笔记 · B站视频简介 · 微信私域导流",
        "delivery_engine_key": "acg_faka",
        "warehouse_middleware": "自签个体户支付宝当面付",
        "upstream_source_key": "acg_faka",
        "backup_source_key": "faka_16688",
        "active_source": "primary",
        "prepaid_balance_yuan": 0,
        "prepaid_cap_yuan": 0,
        "failover_status": "ready",
        "assigned_staff": "赵宇",
        "notes": "独立站本身零自然流量，专为公域引导过来的私域单承接收银；钱直接回流自有商户号（0 二清）。",
    },
    {
        "id": "vr-creator-hub",
        "asset_role": "checkout_site",
        "route_name": "泛亚创作与资料收银号（爱发电 + 面包多 mbd.pub）",
        "sku_category": "实操手册模板 · 脚本订阅 · 一次性付费文档",
        "sales_channels": "B站主页 · 知乎/公众号文末链接直达",
        "delivery_engine_key": "afdian",
        "warehouse_middleware": "爱发电 Webhook / 面包多 mbd.pub",
        "upstream_source_key": "afdian",
        "backup_source_key": "mianbaoduo",
        "active_source": "primary",
        "prepaid_balance_yuan": 0,
        "prepaid_cap_yuan": 0,
        "failover_status": "ready",
        "assigned_staff": "林婷",
        "notes": "只维持 1 个主创作号；前端内容带来访问后再顺畅成交，不花精力注册多个马甲创作号。",
    },
]


def ensure_virtual_center_seeded(conn: sqlite3.Connection) -> None:
    """幂等升级并初始化国内虚拟中心统筹表（阿奇索3主用 + 9辅助站点 + 5项统筹资产）"""
    plat_cols = {r[1] for r in conn.execute("PRAGMA table_info(virtual_platforms)").fetchall()}
    route_cols = {r[1] for r in conn.execute("PRAGMA table_info(virtual_supply_routes)").fetchall()}
    if (plat_cols and ("traffic_reality" not in plat_cols or "tier" not in plat_cols)) or (route_cols and "asset_role" not in route_cols):
        conn.executescript("DROP TABLE IF EXISTS virtual_supply_routes; DROP TABLE IF EXISTS virtual_platforms;")

    conn.executescript(VIRTUAL_CENTER_DDL)

    keep_keys = tuple(p["platform_key"] for p in VIRTUAL_PLATFORMS)
    placeholders = ",".join("?" * len(keep_keys))
    conn.execute(f"DELETE FROM virtual_supply_routes WHERE upstream_source_key NOT IN ({placeholders}) OR delivery_engine_key NOT IN ({placeholders})", keep_keys + keep_keys)
    conn.execute(f"DELETE FROM virtual_platforms WHERE platform_key NOT IN ({placeholders})", keep_keys)

    for item in VIRTUAL_PLATFORMS:
        conn.execute(
            """INSERT INTO virtual_platforms (
                platform_key, platform_name, tier, category_key, category_name, theme_color,
                cover_mode, cover_image, official_url, open_doc_url,
                traffic_reality, account_count_rule, traffic_source_guide, entity_requirement,
                risk_grade, fee_summary, settlement_cycle,
                prereqs_json, setup_steps_json, pitfalls_json,
                tutorial_videos_json, arch_badges_json, ops_note, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(platform_key) DO UPDATE SET
                platform_name = excluded.platform_name,
                tier = excluded.tier,
                category_key = excluded.category_key,
                category_name = excluded.category_name,
                theme_color = excluded.theme_color,
                cover_mode = excluded.cover_mode,
                cover_image = excluded.cover_image,
                official_url = excluded.official_url,
                open_doc_url = excluded.open_doc_url,
                traffic_reality = excluded.traffic_reality,
                account_count_rule = excluded.account_count_rule,
                traffic_source_guide = excluded.traffic_source_guide,
                entity_requirement = excluded.entity_requirement,
                risk_grade = excluded.risk_grade,
                fee_summary = excluded.fee_summary,
                settlement_cycle = excluded.settlement_cycle,
                prereqs_json = excluded.prereqs_json,
                setup_steps_json = excluded.setup_steps_json,
                pitfalls_json = excluded.pitfalls_json,
                tutorial_videos_json = CASE
                    WHEN virtual_platforms.tutorial_videos_json IS NULL OR virtual_platforms.tutorial_videos_json = '[]'
                    THEN excluded.tutorial_videos_json
                    ELSE virtual_platforms.tutorial_videos_json
                END,
                arch_badges_json = excluded.arch_badges_json,
                ops_note = CASE
                    WHEN virtual_platforms.ops_note IS NULL OR virtual_platforms.ops_note = ''
                    THEN excluded.ops_note
                    ELSE virtual_platforms.ops_note
                END,
                sort_order = excluded.sort_order""",
            (
                item["platform_key"],
                item["platform_name"],
                item["tier"],
                item["category_key"],
                item["category_name"],
                item["theme_color"],
                item["cover_mode"],
                item["cover_image"],
                item["official_url"],
                item["open_doc_url"],
                item["traffic_reality"],
                item["account_count_rule"],
                item["traffic_source_guide"],
                item["entity_requirement"],
                item["risk_grade"],
                item["fee_summary"],
                item["settlement_cycle"],
                json.dumps(item["prereqs"], ensure_ascii=False),
                json.dumps(item["setup_steps"], ensure_ascii=False),
                json.dumps(item["pitfalls"], ensure_ascii=False),
                json.dumps(item["tutorial_videos"], ensure_ascii=False),
                json.dumps(item["arch_badges"], ensure_ascii=False),
                item["ops_note"],
                item["sort_order"],
            ),
        )

    cnt = conn.execute("SELECT COUNT(*) FROM virtual_supply_routes").fetchone()[0]
    if cnt == 0:
        for r in VIRTUAL_SUPPLY_ROUTES:
            conn.execute(
                """INSERT INTO virtual_supply_routes (
                    id, asset_role, route_name, sku_category, sales_channels,
                    delivery_engine_key, warehouse_middleware, upstream_source_key,
                    backup_source_key, active_source, prepaid_balance_yuan,
                    prepaid_cap_yuan, failover_status, assigned_staff, notes
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    r["id"],
                    r["asset_role"],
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
    """校验新建国内虚拟统筹账号/独立站/卡盟供货链路（中小卡盟预存硬锁 <= 500）"""
    ensure_virtual_center_seeded(conn)
    asset_role = (body.get("asset_role") or "fulfillment_hub").strip()
    if asset_role not in ("fulfillment_hub", "kameng_pool", "checkout_site"):
        raise ValueError("资产定位必须是 fulfillment_hub / kameng_pool / checkout_site 之一")

    route_name = (body.get("route_name") or "").strip()
    sku_category = (body.get("sku_category") or "").strip()
    sales_channels = (body.get("sales_channels") or "外部引流 / 公域店导流").strip()
    delivery_engine = (body.get("delivery_engine_key") or "agiso").strip()
    warehouse_mw = (body.get("warehouse_middleware") or "91卡券仓库").strip()
    upstream = (body.get("upstream_source_key") or delivery_engine).strip()
    backup = (body.get("backup_source_key") or "").strip() or None
    assigned_staff = (body.get("assigned_staff") or "陈晓雯").strip()
    notes = (body.get("notes") or "").strip()

    if not route_name or not sku_category:
        raise ValueError("请填写登记名称与承接类目")

    valid_keys = {r[0] for r in conn.execute("SELECT platform_key FROM virtual_platforms").fetchall()}
    if delivery_engine not in valid_keys or upstream not in valid_keys:
        raise ValueError("所选平台必须属于国内虚拟生态 12 大已核定渠道")
    if backup and backup not in valid_keys:
        raise ValueError("所选备选源平台不在国内渠道列表内")

    try:
        balance_yuan = int(body.get("prepaid_balance_yuan", 0) or 0)
        cap_yuan = int(body.get("prepaid_cap_yuan", 500 if upstream in SMALL_KAMENG_KEYS else 0) or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("预存余额与上限金额必须是整数（元）") from exc

    if balance_yuan < 0 or cap_yuan < 0:
        raise ValueError("预存金额不能为负数")
    if upstream in SMALL_KAMENG_KEYS and (balance_yuan > SMALL_KAMENG_MAX_YUAN or cap_yuan > SMALL_KAMENG_MAX_YUAN):
        raise ValueError(
            f"硬规则拦截：中小卡盟（{upstream}）防跑路单仓预存与上限严禁超过 ¥{SMALL_KAMENG_MAX_YUAN}！请改为随用随充或改接 91 卡券自有库。"
        )
    if cap_yuan > 0 and balance_yuan > cap_yuan:
        raise ValueError("当前预存余额不能高于设定的预存上限")

    return {
        "asset_role": asset_role,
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
    """构建给 /api/bootstrap 使用的国内虚拟产品中心统筹全量数据"""
    ensure_virtual_center_seeded(conn)
    if viewer_role == "gm_office":
        return {}

    rows = conn.execute(
        "SELECT * FROM virtual_platforms ORDER BY sort_order ASC"
    ).fetchall()
    plat_map = {}
    platforms = []
    for r in rows:
        item = {
            "platform_key": r["platform_key"],
            "platform_name": r["platform_name"],
            "tier": r["tier"],
            "category_key": r["category_key"],
            "category_name": r["category_name"],
            "theme_color": r["theme_color"],
            "cover_mode": r["cover_mode"],
            "cover_image": r["cover_image"],
            "official_url": r["official_url"],
            "open_doc_url": r["open_doc_url"],
            "traffic_reality": r["traffic_reality"],
            "account_count_rule": r["account_count_rule"],
            "traffic_source_guide": r["traffic_source_guide"],
            "entity_requirement": r["entity_requirement"],
            "risk_grade": r["risk_grade"],
            "fee_summary": r["fee_summary"],
            "settlement_cycle": r["settlement_cycle"],
            "prereqs": _loads_safe(r["prereqs_json"], []),
            "setup_steps": _loads_safe(r["setup_steps_json"], []),
            "pitfalls": _loads_safe(r["pitfalls_json"], []),
            "tutorial_videos": _loads_safe(r["tutorial_videos_json"], []),
            "arch_badges": _loads_safe(r["arch_badges_json"], []),
            "ops_note": r["ops_note"],
            "sort_order": r["sort_order"],
            "updated_at": r["updated_at"],
        }
        platforms.append(item)
        plat_map[r["platform_key"]] = item

    route_rows = conn.execute(
        "SELECT * FROM virtual_supply_routes ORDER BY CASE asset_role WHEN 'fulfillment_hub' THEN 1 WHEN 'kameng_pool' THEN 2 ELSE 3 END, id ASC"
    ).fetchall()
    routes = []
    for rr in route_rows:
        eng = plat_map.get(rr["delivery_engine_key"], {})
        pri = plat_map.get(rr["upstream_source_key"], {})
        bak = plat_map.get(rr["backup_source_key"] or "", {})
        routes.append({
            "id": rr["id"],
            "asset_role": rr["asset_role"],
            "route_name": rr["route_name"],
            "sku_category": rr["sku_category"],
            "sales_channels": rr["sales_channels"],
            "delivery_engine_key": rr["delivery_engine_key"],
            "delivery_engine_name": eng.get("platform_name", rr["delivery_engine_key"]),
            "warehouse_middleware": rr["warehouse_middleware"],
            "upstream_source_key": rr["upstream_source_key"],
            "upstream_source_name": pri.get("platform_name", rr["upstream_source_key"]),
            "backup_source_key": rr["backup_source_key"] or "",
            "backup_source_name": bak.get("platform_name", rr["backup_source_key"] or "暂未设"),
            "active_source": rr["active_source"],
            "prepaid_balance_yuan": rr["prepaid_balance_yuan"],
            "prepaid_cap_yuan": rr["prepaid_cap_yuan"],
            "is_small_kameng": rr["upstream_source_key"] in SMALL_KAMENG_KEYS,
            "failover_status": rr["failover_status"],
            "assigned_staff": rr["assigned_staff"],
            "notes": rr["notes"],
            "updated_at": rr["updated_at"],
        })

    official_shot_count = sum(1 for p in platforms if p["cover_mode"] == "official_web")
    small_kameng_routes = sum(1 for x in routes if x["is_small_kameng"])
    primary_count = sum(1 for p in platforms if p["tier"] == "primary")
    auxiliary_count = sum(1 for p in platforms if p["tier"] == "auxiliary")
    return {
        "viewer_role": viewer_role,
        "categories": VIRTUAL_CATEGORIES,
        "platforms": platforms,
        "routes": routes,
        "flow_stages": DOMESTIC_FLOW_STAGES,
        "ecom_vs_virtual_diff": ECOM_VS_VIRTUAL_DIFF,
        "orchestration_rules": ORCHESTRATION_RULES,
        "small_kameng_max_yuan": SMALL_KAMENG_MAX_YUAN,
        "summary": {
            "platform_count": len(platforms),
            "primary_count": primary_count,
            "auxiliary_count": auxiliary_count,
            "official_shot_count": official_shot_count,
            "route_count": len(routes),
            "small_kameng_route_count": small_kameng_routes,
        },
    }
