#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · SaaS中心（外部采购软件 · 复合计费台账 · 跨平台搬货洗图干涉 · API vs RPA 对照实验）
核心业务逻辑：
1. 外购软件统一纳管（16 款常用 SaaS / 群控 / 录播 / 选品 / 算力工具）；
2. 复合计费真实账本：基础订购年/月费 + 按账号/席位年费（如闲管家 ¥200/号/年，满100号 ¥20,000/年）
   + 按单/奇豆/短信/AI洗图算力等按量消耗（例如阿奇索 = 基础软件订购费 + 鱼店长 + 奇豆/短信按量计费）；
3. 搬货强干涉铁律：支持输入闲鱼/淘宝/同行链接一键搬货，但严禁 1:1 照搬原图，
   上架前必须经过 `image2image` AI 重绘洗图 + 改写标题文案防同质化限流与盗图投诉；
4. 社媒严禁接 API、闲鱼跑 API vs RPA 双轨对照：社媒（小红书/抖音/快手）一律走本地真机/AdsPower RPA；
   闲鱼不盲目否定 API 也不直接全量烧钱，用「5 号闲管家 API（¥200/号/年）」vs「5 号自研 RPA 群控（¥0/年，满100号省2万）」
   做真实对照组观测是否暗降权，用实测数据定夺缩放规模。
"""

from __future__ import annotations
import json
import sqlite3

SAAS_CENTER_DDL = """
CREATE TABLE IF NOT EXISTS external_saas_tools (
    tool_key TEXT PRIMARY KEY,
    tool_name TEXT NOT NULL,
    category_key TEXT NOT NULL CHECK (category_key IN ('copy_listing', 'xianyu_ecom', 'social_rpa', 'live_media', 'spy_research', 'infra_ai')),
    category_name TEXT NOT NULL DEFAULT '',
    vendor_url TEXT NOT NULL DEFAULT '',
    cover_image TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    access_mode TEXT NOT NULL DEFAULT 'desktop_client' CHECK (access_mode IN ('api', 'rpa_local', 'desktop_client', 'hybrid_ab')),
    access_mode_label TEXT NOT NULL DEFAULT '',
    billing_model TEXT NOT NULL DEFAULT '',
    base_fee_desc TEXT NOT NULL DEFAULT '',
    base_monthly_yuan INTEGER NOT NULL DEFAULT 0,
    per_seat_yearly_yuan INTEGER NOT NULL DEFAULT 0,
    active_seats INTEGER NOT NULL DEFAULT 1,
    usage_fee_desc TEXT NOT NULL DEFAULT '',
    monthly_usage_yuan INTEGER NOT NULL DEFAULT 0,
    projected_100_yearly_yuan INTEGER NOT NULL DEFAULT 0,
    renewal_date TEXT NOT NULL DEFAULT '2027-06-30',
    use_case_summary TEXT NOT NULL DEFAULT '',
    intervention_rule TEXT NOT NULL DEFAULT '',
    api_risk_note TEXT NOT NULL DEFAULT '',
    pros_json TEXT NOT NULL DEFAULT '[]',
    cons_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ab_testing', 'backup', 'planned')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    ops_note TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    CONSTRAINT chk_social_rpa_no_api CHECK (NOT (category_key = 'social_rpa' AND access_mode = 'api'))
);

CREATE TABLE IF NOT EXISTS saas_ab_experiments (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    platform_scope TEXT NOT NULL DEFAULT '闲鱼',
    hypothesis TEXT NOT NULL DEFAULT '',
    group_a_label TEXT NOT NULL,
    group_a_accounts INTEGER NOT NULL DEFAULT 5,
    group_a_yearly_cost_yuan INTEGER NOT NULL DEFAULT 0,
    group_a_metrics_json TEXT NOT NULL DEFAULT '{}',
    group_b_label TEXT NOT NULL,
    group_b_accounts INTEGER NOT NULL DEFAULT 5,
    group_b_yearly_cost_yuan INTEGER NOT NULL DEFAULT 0,
    group_b_metrics_json TEXT NOT NULL DEFAULT '{}',
    projected_100_savings_yuan INTEGER NOT NULL DEFAULT 0,
    verdict TEXT NOT NULL DEFAULT 'running' CHECK (verdict IN ('running', 'api_win', 'rpa_win', 'hybrid_keep', 'rule_locked')),
    verdict_label TEXT NOT NULL DEFAULT '',
    latest_observation TEXT NOT NULL DEFAULT '',
    owner_staff TEXT NOT NULL DEFAULT '陈晓雯',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_saas_tools_cat ON external_saas_tools(category_key, status, sort_order);
CREATE INDEX IF NOT EXISTS idx_saas_exp_verdict ON saas_ab_experiments(verdict, platform_scope);
"""


SAAS_CATEGORIES = [
    {"key": "all", "label": "全部外购 SaaS"},
    {"key": "copy_listing", "label": "搬货上货 & 洗图"},
    {"key": "xianyu_ecom", "label": "电商发卡/管家API"},
    {"key": "social_rpa", "label": "群控 / RPA（禁API）"},
    {"key": "live_media", "label": "直播录像 & 配音剪辑"},
    {"key": "spy_research", "label": "选品 & 竞品监控"},
    {"key": "infra_ai", "label": "AI 算力 & 赛马池"},
]


COPY_INTERVENTION_STEPS = [
    {
        "step_no": 1,
        "title": "贴同行链接整店抓货",
        "tool": "妙手ERP / 甩手工具箱",
        "desc": "输入淘宝/闲鱼/拼多多/抖音同行爆款链接或整店主页，抓取SKU规格、售价、详情图文到草稿箱。",
        "guard": "抓进本地/SaaS草稿库，严禁一键直接原样发布",
    },
    {
        "step_no": 2,
        "title": "强制 image2image 重绘洗图",
        "tool": "image2image AI 重绘算力池",
        "desc": "对主图与实拍详情图做轻微透视换景、背景光影重构与局部质感重绘，彻底改写图像 MD5 与特征指纹。",
        "guard": "防平台原图同质化降权 + 彻底规避实拍盗图投诉",
    },
    {
        "step_no": 3,
        "title": "AI 改写卖点标题与差异化定价",
        "tool": "多模型 AI Token 池 + 人工微调",
        "desc": "结合我司 SKU 卖点自动重构标题关键词并微调规格区间与运费策略，避开同行关键词正面硬踩。",
        "guard": "员工只看一眼微调确认即可，不手写冗长文案",
    },
    {
        "step_no": 4,
        "title": "按窗口/主辅策略极速挂网",
        "tool": "1 家宽 1 窗口 + 阿奇索绑定",
        "desc": "洗好图文后在对应 AdsPower 独立窗口发布，虚拟/卡券顺手绑上阿奇索总控实现当天开卖。",
        "guard": "新链接入库后进 7 天曝光复盘（不跑死单链接）",
    },
]


SAAS_GOVERNANCE_RULES = [
    {
        "title": "社媒矩阵（小红书/抖音/快手）绝对禁止接非官方 API",
        "level": "red",
        "detail": "社媒平台一旦调用黑盒逆向或非官方 API，极易整批触发风控降权与封号；社媒养号、发笔记、私信承接一律走真机群控或 AdsPower + 影刀本地 RPA 模拟点击。",
    },
    {
        "title": "闲鱼「闲管家 API vs 自研 RPA」跑 5+5 对照实验后再定生死",
        "level": "amber",
        "detail": "闲管家官方 API 按 ¥200/号/年计费（满 100 号达 ¥20,000/年），且行业争议存在隐性 API 降权可能；当前先让 5 个号跑闲管家、5 个实物号跑自研 RPA，用 14 天真实曝光/咨询/ROI 决定取舍，不提前一棒子打死。",
    },
    {
        "title": "全司链接搬货强制经过 image2image 洗图干涉",
        "level": "red",
        "detail": "任何靠妙手/甩手从闲鱼/淘宝链接搬来的商品，严禁原图直传！必须经过 image2image AI 重绘改变像素矩阵和构图背景后再上架。",
    },
    {
        "title": "复合计费盯盘：基础月/年费 + 席位费 + 按量消耗（奇豆/单量/Token）",
        "level": "amber",
        "detail": "像阿奇索除基础软件月/年费外，还有鱼店长组件与奇豆/短信按量计费；妙手/店管家也有超额单量或图库费。所有隐藏阶梯费用全部统一纳进 SaaS 中心台账按月算总账。",
    },
]


def _make_tool(
    tool_key: str,
    tool_name: str,
    category_key: str,
    category_name: str,
    *,
    vendor_url: str = "",
    theme_color: str = "#2563EB",
    access_mode: str = "desktop_client",
    access_mode_label: str = "",
    billing_model: str = "",
    base_fee_desc: str = "",
    base_monthly_yuan: int = 0,
    per_seat_yearly_yuan: int = 0,
    active_seats: int = 1,
    usage_fee_desc: str = "",
    monthly_usage_yuan: int = 0,
    projected_100_yearly_yuan: int = 0,
    renewal_date: str = "2027-06-30",
    use_case_summary: str = "",
    intervention_rule: str = "",
    api_risk_note: str = "",
    pros: list[str] | None = None,
    cons: list[str] | None = None,
    status: str = "active",
    assigned_staff: str = "陈晓雯",
    ops_note: str = "",
    sort_order: int = 10,
) -> dict:
    return {
        "tool_key": tool_key,
        "tool_name": tool_name,
        "category_key": category_key,
        "category_name": category_name,
        "vendor_url": vendor_url,
        "theme_color": theme_color,
        "access_mode": access_mode,
        "access_mode_label": access_mode_label,
        "billing_model": billing_model,
        "base_fee_desc": base_fee_desc,
        "base_monthly_yuan": base_monthly_yuan,
        "per_seat_yearly_yuan": per_seat_yearly_yuan,
        "active_seats": active_seats,
        "usage_fee_desc": usage_fee_desc,
        "monthly_usage_yuan": monthly_usage_yuan,
        "projected_100_yearly_yuan": projected_100_yearly_yuan,
        "renewal_date": renewal_date,
        "use_case_summary": use_case_summary,
        "intervention_rule": intervention_rule,
        "api_risk_note": api_risk_note,
        "pros": pros or [],
        "cons": cons or [],
        "status": status,
        "assigned_staff": assigned_staff,
        "ops_note": ops_note,
        "sort_order": sort_order,
    }


EXTERNAL_SAAS_TOOLS: list[dict] = [
    # ---- 1. 搬货上货 & 洗图 (copy_listing) ----
    _make_tool(
        "miaoshou_copy",
        "妙手 ERP · 跨平台链接搬货",
        "copy_listing",
        "搬货上货 & 洗图",
        vendor_url="https://erp.91miaoshou.com/",
        theme_color="#EA580C",
        access_mode="api",
        access_mode_label="授权API采集上货",
        billing_model="基础套餐年费 + 超额搬品包 + 多店授权包",
        base_fee_desc="VIP 企业版 ¥180/月（折合年费 ¥2,160）",
        base_monthly_yuan=180,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="图片空间扩容 & 超额并发采集流量包 ¥65/月",
        monthly_usage_yuan=65,
        projected_100_yearly_yuan=2940,
        renewal_date="2027-04-15",
        use_case_summary="贴入闲鱼/淘宝/拼多多/抖音同行商品链接，整店批量抓商品到草稿箱准备洗图重发",
        intervention_rule="强制先导本地草稿包 → 全量图片过 image2image 重绘洗图 + 改标题，严禁原图原封上货",
        api_risk_note="使用各电商服务市场合规接口上货，降权核心在图文同质化而非妙手接口本身",
        pros=[
            "支持输入单条爆款链接或整店主页抓取规格与定价结构，10 分钟拉出选品库",
            "淘宝/拼多多/抖店多店铺统一铺货草稿集中编辑",
        ],
        cons=[
            "若不人工/AI 干涉直接原图原标发布，极易触发平台同款限流与同行投诉盗图",
            "超出免费 2 店额度或大图库需额外购买扩展包",
        ],
        status="active",
        assigned_staff="赵宇",
        ops_note="所有抓取进来的品必须强制经过 image2image 洗图节点才放行上架。",
        sort_order=1,
    ),
    _make_tool(
        "shuaishou_copy",
        "甩手工具箱 / 至尊宝 · 竞品抓链接备选",
        "copy_listing",
        "搬货上货 & 洗图",
        vendor_url="https://www.shuaishou.com/",
        theme_color="#0284C7",
        access_mode="desktop_client",
        access_mode_label="桌面采集客户端",
        billing_model="按月/季度买断 + 多平台扩展模块包",
        base_fee_desc="多平台工具合集 ¥98/月（备用开单）",
        base_monthly_yuan=98,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="按需临时开单验证码/云图包 ¥20/月",
        monthly_usage_yuan=20,
        projected_100_yearly_yuan=1416,
        renewal_date="2027-02-28",
        use_case_summary="妙手抓取某特定站点/冷门类目限流时做整店补充抓取与属性导出",
        intervention_rule="同样执行导出草稿 → image2image 重绘洗图 → 改文案后二次录入",
        api_risk_note="桌面浏览器插件抓数较稳，切忌高频单 IP 连续狂抓千条触发滑块",
        pros=["老牌淘宝/拼多多/1688整店抓链接极快，属性表导出结构清晰"],
        cons=["前端操作老旧，且多平台插件分开按模块加钱"],
        status="backup",
        assigned_staff="赵宇",
        ops_note="作为妙手抓取失败时的补充抓取客户端，不与主线重叠扣重费。",
        sort_order=2,
    ),
    _make_tool(
        "img2img_redraw",
        "image2image AI 重绘洗图算力池",
        "copy_listing",
        "搬货上货 & 洗图",
        vendor_url="https://github.com/AUTOMATIC1111/stable-diffusion-webui",
        theme_color="#7C3AED",
        access_mode="desktop_client",
        access_mode_label="本地GPU / API算力混用",
        billing_model="自备主机折旧 + 云端 ComfyUI/Flux API 按张扣费",
        base_fee_desc="赛马备选云算力底费 ¥120/月",
        base_monthly_yuan=120,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="按重绘生成张数约 ¥0.08/张（月洗图 2,500 张 ≈ ¥200）",
        monthly_usage_yuan=200,
        projected_100_yearly_yuan=3840,
        renewal_date="2027-08-01",
        use_case_summary="把搬货抓回来的同行原图重画光影/场景/排版，生成泛亚专属首图并洗去原图特征",
        intervention_rule="支持主用槽 + 备选槽 A/B 赛马出图，保真商品主体不变、背景桌面材质重绘",
        api_risk_note="不调用社交平台接口，只做纯图像生产与水印防护",
        pros=[
            "彻底破解同款主图雷同降权与实拍图盗图举报",
            "保留复杂 AI 赛马备选槽机制，不出好图一键切换备选 Workflow",
        ],
        cons=["高分辨率大批量批次跑图需要算力预算，禁止低价值标品乱烧高价大模型"],
        status="active",
        assigned_staff="林婷",
        ops_note="所有从外部链接搬过来的实物/虚拟首图，必须过一遍洗图重绘！",
        sort_order=3,
    ),

    # ---- 2. 电商发卡/管家API (xianyu_ecom) ----
    _make_tool(
        "xianguanjia_api",
        "闲管家 · 闲鱼官方 API 授权平台",
        "xianyu_ecom",
        "电商发卡/管家API",
        vendor_url="https://www.goofish.com/",
        theme_color="#F59E0B",
        access_mode="hybrid_ab",
        access_mode_label="API vs RPA 对照实验组",
        billing_model="按接入闲鱼账号数量按年收费（¥200/号/年）+ 阶梯功能包",
        base_fee_desc="当前试用 5 个账号（¥1,000/年 ≈ ¥83/月）",
        base_monthly_yuan=0,
        per_seat_yearly_yuan=200,
        active_seats=5,
        usage_fee_desc="超额自动改价/多仓库存同步插件 ¥30/月；【警告】满100号年费 = ¥20,000/年",
        monthly_usage_yuan=30,
        projected_100_yearly_yuan=20360,
        renewal_date="2027-11-15",
        use_case_summary="官方合规 API 同步闲鱼订单、自动上货/擦亮/回传物流，目前仅放 5 个号与自研 RPA 跑对比实验",
        intervention_rule="严禁未出实验结论就全司 100 号全开（避免直接烧掉 ¥2 万/年或误踩 API 隐性降权）",
        api_risk_note="实测需盯防：部分卖家反馈纯 API 接口高并发店铺可能存在自然曝光轻度降权，正跑 14 天 A/B 对照",
        pros=[
            "官方授权通道不卡窗口挂机、无需模拟桌面鼠标，上货改价及订单同步极丝滑",
            "遇到高并发秒杀/海量多SKU改价时比桌面脚本稳得多",
        ],
        cons=[
            "硬成本极高：200元/号/年，100 个号一年光软件年费就要 2 万块钱！",
            "长期纯靠 API 跑闲鱼存在是否暗降权的疑虑，必须用真实对照组测出来",
        ],
        status="ab_testing",
        assigned_staff="陈晓雯",
        ops_note="当前 5 个号运行中，跟「实物 5 号自研 RPA 群控组」同步比对曝光/转化率/人工干预度。",
        sort_order=11,
    ),
    _make_tool(
        "agiso_saas",
        "阿奇索 Agiso · 复合计费自动发货账本",
        "xianyu_ecom",
        "电商发卡/管家API",
        vendor_url="https://www.agiso.com/",
        theme_color="#2563EB",
        access_mode="api",
        access_mode_label="官方服务市场 API+客户端",
        billing_model="基础软件订购费（按平台/月年）+ 鱼店长附加组件 + 按单/短信奇豆消耗",
        base_fee_desc="全平台主控套餐+闲鱼鱼店长 ¥320/月（覆盖主力虚拟与服务小店）",
        base_monthly_yuan=320,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="奇豆按单扣费（91卡券接口补单+短信核销提示+超额推送）约 ¥160/月",
        monthly_usage_yuan=160,
        projected_100_yearly_yuan=5760,
        renewal_date="2027-09-01",
        use_case_summary="不仅要算软件年/月订购费，还要核对每笔自动发货或 91 卡券调用的奇豆消耗与短信条数",
        intervention_rule="每周由「虚拟中心」和「SaaS中心」同步盯防奇豆水位，低于 1,000 豆预警防接口断发",
        api_risk_note="淘宝/拼多多服务市场官方授权 0 封号风险；闲鱼端配合鱼店长稳定挂载防掉线",
        pros=[
            "0 GMV 流水抽成，多平台几十家店收进 1 个主控号月均成本极低",
            "自带 91 卡券共享仓 + Open API，比按单抽成发卡网省得多",
        ],
        cons=[
            "容易漏算隐藏消耗：除软件订购费外，大单量期间奇豆和短信扣费增速很快",
        ],
        status="active",
        assigned_staff="陈晓雯",
        ops_note="复合计费典型代表：台账里同时盯死「月软件订阅 ¥320 + 奇豆/单量消费 ¥160」两条账。",
        sort_order=12,
    ),
    _make_tool(
        "dianguanjia_print",
        "店管家 / 快递助手 · 批量打单与电子面单",
        "xianyu_ecom",
        "电商发卡/管家API",
        vendor_url="https://www.kdzs.com/",
        theme_color="#059669",
        access_mode="api",
        access_mode_label="官方服务市场打单API",
        billing_model="按店铺绑定季/年费 + 多平台多仓插件费",
        base_fee_desc="仓库打单主账号 ¥85/月（约 ¥1,020/年）",
        base_monthly_yuan=85,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="短信签收提醒/超额加密手机号解析服务费 ¥25/月",
        monthly_usage_yuan=25,
        projected_100_yearly_yuan=1320,
        renewal_date="2027-05-20",
        use_case_summary="仓库工位电脑+扫码枪 5 步收发货闭环核心软件，一键合单打面单、回收单号与加密串解析",
        intervention_rule="严禁在多台仓库电脑重复购买单店版，统一用跨平台聚合主账号分给工位子员工",
        api_risk_note="菜鸟/拼多多/抖店官方电子面单持牌工具，合规无降权风险",
        pros=["扫码枪联动出单极快，省去手工抄单发错货"],
        cons=["新开平台店需逐一在各服务市场购齐店铺插件授权才能拉单"],
        status="active",
        assigned_staff="李俊",
        ops_note="仓库日常发货必需品，按店铺插件叠加计费。",
        sort_order=13,
    ),
    _make_tool(
        "jushuitan_erp",
        "聚水潭 / 旺店通 · 实物仓配与超额单量计费",
        "xianyu_ecom",
        "电商发卡/管家API",
        vendor_url="https://www.jushuitan.com/",
        theme_color="#0EA5E9",
        access_mode="api",
        access_mode_label="官方SaaS ERP API",
        billing_model="基础实施年费 + 按万单/月单量阶梯加收",
        base_fee_desc="轻量实物标准版 ¥450/月（含月内基础单量包）",
        base_monthly_yuan=450,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="大促月超额单量阶梯（¥0.05~0.1/超额单）预估 ¥90/月",
        monthly_usage_yuan=90,
        projected_100_yearly_yuan=6480,
        renewal_date="2027-10-01",
        use_case_summary="实物大单量店铺退换货检验、批次库存核销及多平台财务对账归集",
        intervention_rule="仅实物仓高频店接入；低频虚拟/服务店不往重型 ERP 里塞，防止白交单量授权费",
        api_risk_note="官方认证 ERP，高并发大促下比人工和 RPA 更稳定",
        pros=["退货入库扫码、实物残次分拣与库存精准对账行业最稳"],
        cons=["年费起步较高，按单量叠加费用需盯着单品毛利核算"],
        status="planned",
        assigned_staff="李俊",
        ops_note="实物部单量破阶梯阈值再按需开启，不提前空烧高价年费。",
        sort_order=14,
    ),

    # ---- 3. 群控 / RPA（禁API） (social_rpa) ----
    _make_tool(
        "adspower_browser",
        "AdsPower · 多窗口环境底座 + 本地 RPA",
        "social_rpa",
        "群控 / RPA（禁API）",
        vendor_url="https://www.adspower.net/",
        theme_color="#1D4ED8",
        access_mode="rpa_local",
        access_mode_label="本地环境隔离+RPA（禁API）",
        billing_model="窗口数套餐月费 + 团队成员席位 + 本地 RPA 流程执行点数",
        base_fee_desc="100 窗口环境底座 ¥399/月（每窗严格绑 1 条家宽返代 IP）",
        base_monthly_yuan=399,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="高频 RPA 任务云调度补充点 ¥40/月",
        monthly_usage_yuan=40,
        projected_100_yearly_yuan=5268,
        renewal_date="2027-07-10",
        use_case_summary="全司核心铁律载体：1 条家宽返代仅给 1 个 AdsPower 窗口（内挂淘宝/小红书/闲鱼各1店）并运行本地 RPA",
        intervention_rule="严禁多个窗口共用 1 条家宽；浏览器扩展内禁用陌生未授权第三方抓包插件",
        api_risk_note="社媒/店铺窗口只走本地模拟操作与 Chrome DevTools，不调用平台非官方逆向 API",
        pros=["硬件指纹与家宽返代 IP 一对一锁死，比云端协议号安全几个数量级"],
        cons=["窗口数上升时团队电脑内存开销大，需配合 Mac Pro 健康监控清缓存"],
        status="active",
        assigned_staff="陈晓雯",
        ops_note="全司安全基石，每新开 1 个独立窗口就近挂载对应家宽，且直接跑 RPA 省下闲管家 API 费用。",
        sort_order=21,
    ),
    _make_tool(
        "xianyu_social_rpa",
        "影刀 / 自研闲鱼与社媒 RPA 群控系统",
        "social_rpa",
        "群控 / RPA（禁API）",
        vendor_url="https://www.winrobot360.com/",
        theme_color="#16A34A",
        access_mode="rpa_local",
        access_mode_label="纯本地RPA模拟（严禁API）",
        billing_model="影刀企业版席位年费 + 自研调度器（软件端 0 按账号人头年费）",
        base_fee_desc="影刀 RPA 调度席位 ¥150/月（自研群控脚本 0 账号抽费）",
        base_monthly_yuan=150,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="按账号算 ¥0/号！100 个闲鱼号仅付固定机器席位费（相比闲管家立省 ¥20,000/年）",
        monthly_usage_yuan=0,
        projected_100_yearly_yuan=1800,
        renewal_date="2027-11-30",
        use_case_summary="一面替实物店闲鱼省掉 ¥200/号/年的闲管家API费用并跑 A/B 对照；一面支撑社媒自动化",
        intervention_rule="社媒账号严格 100% 走本系统人工轨迹拟真点击，绝对禁止外接第三方社媒 API",
        api_risk_note="模拟真人鼠标移动、随机停顿与窗口内点击，不触发逆向接口检测；缺点是需跟随网页改版维护选择器",
        pros=[
            "满 100 个账号相比闲管家 API 直接省下约 ¥20,000/年固定软件费",
            "完全贴合真人浏览轨迹，与「1家宽1窗口」完美配合跑 5+5 A/B 对照",
        ],
        cons=["平台页面前端一旦大改版，需要程序员及时维护 RPA 页面元素选择器"],
        status="ab_testing",
        assigned_staff="赵宇",
        ops_note="正在用 5 个实物闲鱼店与「闲管家 API 5 店」同台跑 14 天曝光/转化/封控对照实验！",
        sort_order=22,
    ),
    _make_tool(
        "cloud_phone_matrix",
        "真机 USB 阵列 / 合规云机社媒群控",
        "social_rpa",
        "群控 / RPA（禁API）",
        vendor_url="https://developer.android.com/tools/adb",
        theme_color="#0F766E",
        access_mode="rpa_local",
        access_mode_label="真机ADB群控（严禁API）",
        billing_model="局域网 Mac Pro + 真机/一主4副号卡 + 少量云机备用月租",
        base_fee_desc="云端补充验证机位 4 台 ¥160/月（主力走公司自持真机）",
        base_monthly_yuan=160,
        per_seat_yearly_yuan=0,
        active_seats=4,
        usage_fee_desc="伴随主卡流量包与云机弹性带宽 ¥35/月",
        monthly_usage_yuan=35,
        projected_100_yearly_yuan=2340,
        renewal_date="2027-06-30",
        use_case_summary="小红书出闲置、行家答疑、抖音短视频图文矩阵日常养号、发笔记与私信转私域",
        intervention_rule="小红书/抖音/快手社媒端彻底封死非官方 API，100% 真机模拟滑动点赞与发布",
        api_risk_note="社媒接入协议接口风控率极高，仅靠公司受控网/独立流量卡+真机操作最稳",
        pros=["真实手机传感器与运营商一主4副流量，社媒权重远超模拟器或协议号"],
        cons=["规模扩张依赖机位与人员手头点检，配合 Mac Pro 健康监测电池防鼓包"],
        status="active",
        assigned_staff="林婷",
        ops_note="配合「设备号卡」与「主机监控」联动管理，绝不允许改接社媒协议 API。",
        sort_order=23,
    ),

    # ---- 4. 直播录像 & 配音剪辑 (live_media) ----
    _make_tool(
        "live_recorder_saas",
        "直播间自动录屏与爆款话术监控",
        "live_media",
        "直播录像 & 配音剪辑",
        vendor_url="https://github.com/ihmily/DouyinLiveRecorder",
        theme_color="#DC2626",
        access_mode="desktop_client",
        access_mode_label="开源录制+云端拆条工具",
        billing_model="本地无损录制软件免费 + 语音转写逐字稿/云端切片 SaaS 月费",
        base_fee_desc="云端直播拆条/字幕转写 SaaS ¥128/月",
        base_monthly_yuan=128,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="超额 1080P 长时录播云盘扩容 & ASR 转写分钟包 ¥45/月",
        monthly_usage_yuan=45,
        projected_100_yearly_yuan=2076,
        renewal_date="2027-03-31",
        use_case_summary="7×24 小时自动监听抖音/快手/小红书同行爆款直播间开播即录，提取留人话术与弹幕痛点",
        intervention_rule="仅作市场话术分析与教程素材借鉴，发布自身切片必须人工配音或重剪二创",
        api_risk_note="只读公开直播流拉录，不挂载任何虚假互动机器人",
        pros=["不用半夜守着同行直播间，早上直接看 AI 提炼好的逐字稿与高转化片段"],
        cons=["多路高清长直播同时录制占用大量磁盘与外网带宽，定期清理归档"],
        status="active",
        assigned_staff="林婷",
        ops_note="搭配 Personal Agent + Schedule 定时抓热门爆款话术进选品灵感库。",
        sort_order=31,
    ),
    _make_tool(
        "jianying_batch",
        "剪映企业版 / 批量混剪与教程渲染",
        "live_media",
        "直播录像 & 配音剪辑",
        vendor_url="https://www.capcut.cn/",
        theme_color="#111827",
        access_mode="desktop_client",
        access_mode_label="桌面端+云端团队席位",
        billing_model="团队席位年费 + 企业商业字体/贴纸版权包 + 云端渲染算力",
        base_fee_desc="3 个运营剪辑席位合计 ¥180/月（含商用素材库）",
        base_monthly_yuan=180,
        per_seat_yearly_yuan=0,
        active_seats=3,
        usage_fee_desc="AI 智能抠像/批量去字幕算力消耗 ¥30/月",
        monthly_usage_yuan=30,
        projected_100_yearly_yuan=2520,
        renewal_date="2027-09-15",
        use_case_summary="剪辑抖音/小红书种草混剪、以及为高卡点业务节点补录 1 分钟实操片与圈点提示",
        intervention_rule="严禁在教程或视频内加入无关萌宠吉祥物贴纸；遵循清爽桌面与清晰可读规范",
        api_risk_note="商业素材全正版授权，降低小红书/抖音短视频版权限流",
        pros=["与员工电脑本地视频录制配合丝滑，出片周期短"],
        cons=["高并发导出视频时占用桌面 CPU，遵循异步后台合成规范"],
        status="active",
        assigned_staff="林婷",
        ops_note="日常引流素材与教程短片主力剪辑工具。",
        sort_order=32,
    ),
    _make_tool(
        "qwen_tts_pool",
        "千问语音合成 TTS 官方算力池（Serena 等）",
        "live_media",
        "直播录像 & 配音剪辑",
        vendor_url="https://bailian.console.aliyun.com/",
        theme_color="#6366F1",
        access_mode="api",
        access_mode_label="官方阿里云百炼 API",
        billing_model="0 基础月租 · 纯按万字符调用量按量后付费",
        base_fee_desc="无固定月租（按量开通）",
        base_monthly_yuan=0,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="按实际合成配音字符数计费，日常教程+短视频配音约 ¥55/月",
        monthly_usage_yuan=55,
        projected_100_yearly_yuan=660,
        renewal_date="按量自动续费",
        use_case_summary="工作台「？」抽屉短片、手把手实操片及混剪教程统一配音，首选 Serena 官方预设音色",
        intervention_rule="遵循先短句试听再整片异步后台合成，严禁堵死对话主线路",
        api_risk_note="阿里云官方持牌百炼 API，稳定可靠",
        pros=["音色一致、人话感强，全司所有工作台教程口音统一"],
        cons=["需注意长文分段异步调用，避免单次超时"],
        status="active",
        assigned_staff="林婷",
        ops_note="与教程台账联动，先跑出真单卡点再补 1 分钟 Serena 配音实操片。",
        sort_order=33,
    ),

    # ---- 5. 选品 & 竞品监控 (spy_research) ----
    _make_tool(
        "chanmama_huitun",
        "蝉妈妈 / 灰豚 · 抖店小红书选品情报",
        "spy_research",
        "选品 & 竞品监控",
        vendor_url="https://www.chanmama.com/",
        theme_color="#F97316",
        access_mode="desktop_client",
        access_mode_label="网页情报 SaaS 会员",
        billing_model="企业专业版年费 + 多子账号查询席位费",
        base_fee_desc="团队版折合 ¥299/月（¥3,588/年）",
        base_monthly_yuan=299,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="全网爆品榜单 CSV 深度导出次数包 ¥40/月",
        monthly_usage_yuan=40,
        projected_100_yearly_yuan=4068,
        renewal_date="2027-05-01",
        use_case_summary="盯抖音/小红书近期飙升虚拟服务、餐饮优惠券与数码爆款，当天发现当天配货挂网",
        intervention_rule="看中某品类后直接抽同行商品链接扔给妙手+image2image，1 天内测完上架",
        api_risk_note="合规第三方公开榜单情报工具，不涉店铺授权安全",
        pros=["飙升榜和达人带货实时数据直观，帮运营省下盲测成本"],
        cons=["高级品牌/直播大屏模块按子账号单独收费，全司开 1 个主查号共享即可"],
        status="active",
        assigned_staff="赵宇",
        ops_note="全司只购 1 个主号供选品组查看，绝不按人头每人买一套高价会员。",
        sort_order=41,
    ),
    _make_tool(
        "kaogujia_diantoushi",
        "考古加 / 店透视 · 淘拼竞品跟词与销量监控",
        "spy_research",
        "选品 & 竞品监控",
        vendor_url="https://www.kaogujia.com/",
        theme_color="#8B5CF6",
        access_mode="desktop_client",
        access_mode_label="浏览器插件 + 网页版",
        billing_model="按月/年订阅会员（基础单店查词）",
        base_fee_desc="联合会员月均 ¥138/月",
        base_monthly_yuan=138,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="竞品直通车/关键词历史导出额度 ¥15/月",
        monthly_usage_yuan=15,
        projected_100_yearly_yuan=1836,
        renewal_date="2027-06-15",
        use_case_summary="配合闲鱼/淘宝/拼多多洗标题与查同行成交价格带，精准定死低价高转化区间",
        intervention_rule="严禁在多台店群浏览器里同时挂满参谋/透视插件，统一只在一台独立选品电脑装插件看数",
        api_risk_note="插件仅放在专用选品工作机运行，彻底隔离开店 AdsPower 店铺窗口",
        pros=["看清竞争对手真实付款人数与流量词结构，防止闭门造车"],
        cons=["绝对不能往挂有店铺的 AdsPower 环境里装杂牌数据插件"],
        status="active",
        assigned_staff="赵宇",
        ops_note="环境隔离铁律：店群窗口与选品分析机物理分开。",
        sort_order=42,
    ),

    # ---- 6. AI 算力 & 赛马池 (infra_ai) ----
    _make_tool(
        "ai_token_hub",
        "多模型 AI 聚合算力池（文案 / CAD / 生图赛马）",
        "infra_ai",
        "AI 算力 & 赛马池",
        vendor_url="https://aistudio.google.com/",
        theme_color="#0F172A",
        access_mode="api",
        access_mode_label="多槽位 API 路由池",
        billing_model="按调用 Token + 赛马并发备选通道按量消耗",
        base_fee_desc="固定基础网关 ¥50/月（含调度路由）",
        base_monthly_yuan=50,
        per_seat_yearly_yuan=0,
        active_seats=1,
        usage_fee_desc="AI 商品描述洗文案 + CAD/生图赛马备选槽消耗 ¥260/月",
        monthly_usage_yuan=260,
        projected_100_yearly_yuan=3720,
        renewal_date="月度按量对账",
        use_case_summary="支撑搬货 AI 自动重写商品描述、以及 CAD 描图 / image2image 复杂工作流「主用槽 + 备选槽 A/B」切换",
        intervention_rule="仅复杂 AI/Agent 交付工作流保留多槽赛马；普通标品卡券走 3 步直发不滥用高价大模型",
        api_risk_note="内部后台算力网关，不暴露任何技术字段或报错栈给一线员工",
        pros=["遇到某模型输出质量抖动时，业务员前端一键切备选槽重跑即可继续交付"],
        cons=["必须做好成本限流与异常熔断，避免死循环跑干月底算力配额"],
        status="active",
        assigned_staff="赵宇",
        ops_note="给员工屏蔽掉所有 API Key 与技术术语，前端只留『一键重绘 / 换个效果试』。",
        sort_order=51,
    ),
]


SAAS_AB_EXPERIMENTS: list[dict] = [
    {
        "id": "exp-xianyu-api-vs-rpa",
        "title": "闲鱼对照实验：闲管家官方 API（5号） vs 自研实物 RPA 群控（5号）",
        "platform_scope": "闲鱼（同城/实物/百货混合测试组）",
        "hypothesis": "闲管家 API 按 ¥200/号/年计费，满 100 号高达 ¥20,000/年，且需验证长期 API 调价/发品是否存在隐性降权；本实验不靠猜、不提前一棒子打死，各取 5 个同资质同家宽窗口跑 14 天真实数据比对。",
        "group_a_label": "A 组：闲管家 API 接入（5 个实验号）",
        "group_a_accounts": 5,
        "group_a_yearly_cost_yuan": 1000,
        "group_a_metrics": {
            "avg_daily_exposure": "1,420 浏览/店（待持续观测第8天）",
            "consult_rate": "6.8%（我想要率）",
            "order_conv": "2.4% 成交率",
            "ops_effort": "上货调价极快，异常改价 0 漏单",
            "scale_100_cost": "¥20,000 / 年（纯软件年费）",
        },
        "group_b_label": "B 组：自研 RPA 群控（5 个实物实验号）",
        "group_b_accounts": 5,
        "group_b_yearly_cost_yuan": 0,
        "group_b_metrics": {
            "avg_daily_exposure": "1,680 浏览/店（暂高约 +18%）",
            "consult_rate": "7.3%（我想要率）",
            "order_conv": "2.6% 成交率",
            "ops_effort": "需挂工位窗口跑点击，偶发滑块干预",
            "scale_100_cost": "¥0 / 按号软件费（仅固定机位电费）",
        },
        "projected_100_savings_yuan": 20000,
        "verdict": "running",
        "verdict_label": "🧪 14 天 A/B 对照进行中（预计满 100 号可省 ¥20,000/年）",
        "latest_observation": "第 1 周暂看 RPA 组单店曝光略高 18% 且满百号可省 2 万年费；但闲管家在高并发虚拟改价场景效率更高——保留两手不盲切，满 14 天结合退款率与降权告警最终定夺。",
        "owner_staff": "陈晓雯",
    },
    {
        "id": "exp-copy-raw-vs-img2img",
        "title": "跨平台搬货干涉实验：直接搬原图 vs 强制 image2image 重绘洗图",
        "platform_scope": "淘宝 · 拼多多 · 闲鱼",
        "hypothesis": "从妙手/甩手抓取竞品链接直接搬运原图，3 天内同款限流率飙升且极易吃实拍盗图举报；加一道 image2image 背景材质重绘与标题改写后看收录表现。",
        "group_a_label": "A 组：抓取链接后原图原标直传",
        "group_a_accounts": 5,
        "group_a_yearly_cost_yuan": 0,
        "group_a_metrics": {
            "avg_daily_exposure": "第3天起断崖跌至 90/日",
            "consult_rate": "3.1%",
            "order_conv": "0.8%（多次吃同行原图投诉下架）",
            "ops_effort": "0 洗图时间（但频繁下架重铺更累）",
            "scale_100_cost": "低算力消耗但店铺违规风险极高",
        },
        "group_b_label": "B 组：image2image AI 重绘洗图 + 改标题",
        "group_b_accounts": 5,
        "group_b_yearly_cost_yuan": 1200,
        "group_b_metrics": {
            "avg_daily_exposure": "稳定 1,350+/日，通过首图新图权重考核",
            "consult_rate": "7.1%",
            "order_conv": "2.7%（0 盗图投诉）",
            "ops_effort": "批量自动重绘，员工点一次确认即可",
            "scale_100_cost": "约 ¥0.08/张洗图算力，转化溢价轻松回本",
        },
        "projected_100_savings_yuan": 0,
        "verdict": "rule_locked",
        "verdict_label": "🔒 实验已定版：搬货必须强制过 image2image 洗图",
        "latest_observation": "原图直传必被限流及投诉；现已在「搬货上货」流程硬锁：所有抓取商品未过 image2image 重绘一律不许上架。",
        "owner_staff": "赵宇",
    },
    {
        "id": "exp-social-rpa-vs-api",
        "title": "社媒群控风控结论：纯真机/AdsPower RPA vs 第三方非官方 API",
        "platform_scope": "小红书 · 抖音 · 快手",
        "hypothesis": "社媒平台风控体系极其敏感，任何黑盒协议/非官方 API 必然大面积触发限流与实名连带异常；社媒端必须锁死纯本地拟真 RPA 与真机阵列。",
        "group_a_label": "禁止项：非官方社媒协议 / 逆向 API",
        "group_a_accounts": 0,
        "group_a_yearly_cost_yuan": 0,
        "group_a_metrics": {
            "avg_daily_exposure": "极易触发异常环境0播放/限流",
            "consult_rate": "私信拦截发不出",
            "order_conv": "0（封号直接清零）",
            "ops_effort": "号死了重新找人实名成本极高",
            "scale_100_cost": "已永久禁绝（数据库约束直接拦截）",
        },
        "group_b_label": "生产铁律：1家宽1AdsPower窗口 / 真机 RPA 群控",
        "group_b_accounts": 18,
        "group_b_yearly_cost_yuan": 2340,
        "group_b_metrics": {
            "avg_daily_exposure": "笔记/短视频稳态自然推荐",
            "consult_rate": "正常带图文/私信引导转化",
            "order_conv": "稳定承接引流进淘宝/自建发卡站",
            "ops_effort": "定时巡检真机电池与窗口健康即可",
            "scale_100_cost": "零账号外挂按人头抽成",
        },
        "projected_100_savings_yuan": 12000,
        "verdict": "rule_locked",
        "verdict_label": "🔒 红线锁定：社媒严禁接 API（必须走 RPA / 真机）",
        "latest_observation": "数据库约束 chk_social_rpa_no_api 与后端校验双层锁定：category=social_rpa 时选择 access_mode=api 一律 400 拒绝录入。",
        "owner_staff": "林婷",
    },
]


SAAS_COVER_IMAGES: dict[str, str] = {
    "miaoshou_copy": "/assets/saas_portals/miaoshou_copy.webp",
    "shuaishou_copy": "/assets/saas_portals/shuaishou_copy.webp",
    "img2img_redraw": "/assets/saas_portals/img2img_redraw.webp",
    "xianguanjia_api": "/assets/opening_portals/xianyu_1.webp",
    "agiso_saas": "/assets/virtual_portals/agiso.webp",
    "dianguanjia_print": "/assets/saas_portals/dianguanjia_print.webp",
    "jushuitan_erp": "/assets/saas_portals/jushuitan_erp.webp",
    "adspower_browser": "/assets/saas_portals/adspower_browser.webp",
    "cloud_phone_matrix": "/assets/saas_portals/cloud_phone_matrix.webp",
    "live_recorder_saas": "/assets/saas_portals/live_recorder_saas.webp",
    "jianying_batch": "/assets/saas_portals/jianying_batch.webp",
    "qwen_tts_pool": "/assets/saas_portals/qwen_tts_pool.webp",
    "chanmama_huitun": "/assets/saas_portals/chanmama_huitun.webp",
    "kaogujia_diantoushi": "/assets/saas_portals/kaogujia_diantoushi.webp",
    "ai_token_hub": "/assets/saas_portals/ai_token_hub.webp",
}


def ensure_saas_center_seeded(conn: sqlite3.Connection) -> None:
    """幂等创建 SaaS 中心表结构并初始化 16 款外购软件与 3 组对照实验"""
    conn.executescript(SAAS_CENTER_DDL)
    cols = {r[1] for r in conn.execute("PRAGMA table_info(external_saas_tools)").fetchall()}
    if "cover_image" not in cols:
        conn.execute("ALTER TABLE external_saas_tools ADD COLUMN cover_image TEXT NOT NULL DEFAULT ''")
    for t in EXTERNAL_SAAS_TOOLS:
        cover_path = SAAS_COVER_IMAGES.get(t["tool_key"], t.get("cover_image", ""))
        conn.execute(
            """INSERT INTO external_saas_tools (
                tool_key, tool_name, category_key, category_name, vendor_url, cover_image, theme_color,
                access_mode, access_mode_label, billing_model, base_fee_desc,
                base_monthly_yuan, per_seat_yearly_yuan, active_seats,
                usage_fee_desc, monthly_usage_yuan, projected_100_yearly_yuan,
                renewal_date, use_case_summary, intervention_rule, api_risk_note,
                pros_json, cons_json, status, assigned_staff, ops_note, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(tool_key) DO UPDATE SET
                tool_name = excluded.tool_name,
                category_key = excluded.category_key,
                category_name = excluded.category_name,
                vendor_url = excluded.vendor_url,
                cover_image = CASE
                    WHEN COALESCE(external_saas_tools.cover_image, '') = ''
                    THEN excluded.cover_image
                    ELSE external_saas_tools.cover_image
                END,
                theme_color = excluded.theme_color,
                access_mode = excluded.access_mode,
                access_mode_label = excluded.access_mode_label,
                billing_model = excluded.billing_model,
                base_fee_desc = excluded.base_fee_desc,
                usage_fee_desc = excluded.usage_fee_desc,
                projected_100_yearly_yuan = CASE
                    WHEN external_saas_tools.projected_100_yearly_yuan = 0
                    THEN excluded.projected_100_yearly_yuan
                    ELSE external_saas_tools.projected_100_yearly_yuan
                END,
                use_case_summary = excluded.use_case_summary,
                intervention_rule = excluded.intervention_rule,
                api_risk_note = excluded.api_risk_note,
                pros_json = excluded.pros_json,
                cons_json = excluded.cons_json,
                sort_order = excluded.sort_order""",
            (
                t["tool_key"], t["tool_name"], t["category_key"], t["category_name"],
                t["vendor_url"], cover_path, t["theme_color"], t["access_mode"], t["access_mode_label"],
                t["billing_model"], t["base_fee_desc"], t["base_monthly_yuan"],
                t["per_seat_yearly_yuan"], t["active_seats"], t["usage_fee_desc"],
                t["monthly_usage_yuan"], t["projected_100_yearly_yuan"], t["renewal_date"],
                t["use_case_summary"], t["intervention_rule"], t["api_risk_note"],
                json.dumps(t["pros"], ensure_ascii=False),
                json.dumps(t["cons"], ensure_ascii=False),
                t["status"], t["assigned_staff"], t["ops_note"], t["sort_order"],
            ),
        )
    exp_cnt = conn.execute("SELECT COUNT(*) FROM saas_ab_experiments").fetchone()[0]
    if exp_cnt == 0:
        for e in SAAS_AB_EXPERIMENTS:
            conn.execute(
                """INSERT INTO saas_ab_experiments (
                    id, title, platform_scope, hypothesis,
                    group_a_label, group_a_accounts, group_a_yearly_cost_yuan, group_a_metrics_json,
                    group_b_label, group_b_accounts, group_b_yearly_cost_yuan, group_b_metrics_json,
                    projected_100_savings_yuan, verdict, verdict_label, latest_observation, owner_staff
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    e["id"], e["title"], e["platform_scope"], e["hypothesis"],
                    e["group_a_label"], e["group_a_accounts"], e["group_a_yearly_cost_yuan"],
                    json.dumps(e["group_a_metrics"], ensure_ascii=False),
                    e["group_b_label"], e["group_b_accounts"], e["group_b_yearly_cost_yuan"],
                    json.dumps(e["group_b_metrics"], ensure_ascii=False),
                    e["projected_100_savings_yuan"], e["verdict"], e["verdict_label"],
                    e["latest_observation"], e["owner_staff"],
                ),
            )
    conn.commit()


def validate_new_saas_tool(conn: sqlite3.Connection, body: dict) -> dict:
    """校验登记新的外购 SaaS：社媒群控类严禁接入 API；自动核算当前月账与百号年化成本"""
    ensure_saas_center_seeded(conn)
    tool_key = (body.get("tool_key") or "").strip().lower()
    tool_name = (body.get("tool_name") or "").strip()
    cat_key = (body.get("category_key") or "").strip()
    access_mode = (body.get("access_mode") or "desktop_client").strip()
    if not tool_key or not tool_name:
        raise ValueError("请填写工具英文标识（tool_key）与软件名称")
    cat_map = {c["key"]: c["label"] for c in SAAS_CATEGORIES if c["key"] != "all"}
    if cat_key not in cat_map:
        raise ValueError("请选择正确的 SaaS 所属分类")
    if access_mode not in ("api", "rpa_local", "desktop_client", "hybrid_ab"):
        raise ValueError("接入模式必须是 api / rpa_local / desktop_client / hybrid_ab 之一")
    if cat_key == "social_rpa" and access_mode == "api":
        raise ValueError("硬规拦截：社媒群控类（小红书/抖音/快手）严禁接入非官方 API，请改选本地 RPA / 真机模拟！")

    try:
        base_m = max(0, int(body.get("base_monthly_yuan", 0) or 0))
        seat_y = max(0, int(body.get("per_seat_yearly_yuan", 0) or 0))
        seats = max(1, int(body.get("active_seats", 1) or 1))
        usage_m = max(0, int(body.get("monthly_usage_yuan", 0) or 0))
    except (TypeError, ValueError) as exc:
        raise ValueError("金额与席位数必须为整数") from exc

    proj_100 = (base_m + usage_m) * 12 + seat_y * 100
    mode_labels = {
        "api": "官方授权 API",
        "rpa_local": "纯本地RPA模拟（禁API）",
        "desktop_client": "桌面客户端 / 网页工具",
        "hybrid_ab": "API vs RPA 对照实验",
    }
    status = (body.get("status") or "active").strip()
    if status not in ("active", "ab_testing", "backup", "planned"):
        status = "active"

    return {
        "tool_key": tool_key,
        "tool_name": tool_name,
        "category_key": cat_key,
        "category_name": cat_map[cat_key],
        "vendor_url": (body.get("vendor_url") or "").strip(),
        "theme_color": (body.get("theme_color") or "#2563EB").strip(),
        "access_mode": access_mode,
        "access_mode_label": mode_labels[access_mode],
        "billing_model": (body.get("billing_model") or "基础订阅 + 按量消费").strip(),
        "base_fee_desc": (body.get("base_fee_desc") or f"基础月费 ¥{base_m}/月").strip(),
        "base_monthly_yuan": base_m,
        "per_seat_yearly_yuan": seat_y,
        "active_seats": seats,
        "usage_fee_desc": (body.get("usage_fee_desc") or (f"按量消耗约 ¥{usage_m}/月" if usage_m else "无额外按量收费")).strip(),
        "monthly_usage_yuan": usage_m,
        "projected_100_yearly_yuan": proj_100,
        "renewal_date": (body.get("renewal_date") or "2027-06-30").strip(),
        "use_case_summary": (body.get("use_case_summary") or "外购电商/自媒体辅助工具").strip(),
        "intervention_rule": (body.get("intervention_rule") or "搬货必过 image2image 洗图；社媒严禁接 API").strip(),
        "api_risk_note": (body.get("api_risk_note") or "").strip(),
        "status": status,
        "assigned_staff": (body.get("assigned_staff") or "陈晓雯").strip(),
        "ops_note": (body.get("ops_note") or "").strip(),
    }


def _loads_safe(val: str | None, default):
    if not val:
        return default
    try:
        return json.loads(val)
    except Exception:
        return default


def build_saas_center_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    """构建给 /api/bootstrap 使用的 SaaS 中心全量台账数据"""
    ensure_saas_center_seeded(conn)
    if viewer_role == "gm_office":
        return {}

    t_rows = conn.execute(
        "SELECT * FROM external_saas_tools ORDER BY sort_order ASC, tool_key ASC"
    ).fetchall()
    tools = []
    total_monthly_yuan = 0
    total_base_monthly = 0
    total_usage_monthly = 0
    total_seat_monthly = 0
    for r in t_rows:
        seat_monthly = round((r["per_seat_yearly_yuan"] * r["active_seats"]) / 12.0)
        eff_monthly = r["base_monthly_yuan"] + r["monthly_usage_yuan"] + seat_monthly
        total_base_monthly += r["base_monthly_yuan"]
        total_usage_monthly += r["monthly_usage_yuan"]
        total_seat_monthly += seat_monthly
        total_monthly_yuan += eff_monthly
        tools.append({
            "tool_key": r["tool_key"],
            "tool_name": r["tool_name"],
            "category_key": r["category_key"],
            "category_name": r["category_name"],
            "vendor_url": r["vendor_url"],
            "cover_image": (r["cover_image"] if "cover_image" in r.keys() else "") or SAAS_COVER_IMAGES.get(r["tool_key"], ""),
            "theme_color": r["theme_color"],
            "access_mode": r["access_mode"],
            "access_mode_label": r["access_mode_label"],
            "billing_model": r["billing_model"],
            "base_fee_desc": r["base_fee_desc"],
            "base_monthly_yuan": r["base_monthly_yuan"],
            "per_seat_yearly_yuan": r["per_seat_yearly_yuan"],
            "active_seats": r["active_seats"],
            "usage_fee_desc": r["usage_fee_desc"],
            "monthly_usage_yuan": r["monthly_usage_yuan"],
            "effective_monthly_yuan": eff_monthly,
            "projected_100_yearly_yuan": r["projected_100_yearly_yuan"],
            "renewal_date": r["renewal_date"],
            "use_case_summary": r["use_case_summary"],
            "intervention_rule": r["intervention_rule"],
            "api_risk_note": r["api_risk_note"],
            "pros": _loads_safe(r["pros_json"], []),
            "cons": _loads_safe(r["cons_json"], []),
            "status": r["status"],
            "assigned_staff": r["assigned_staff"],
            "ops_note": r["ops_note"],
            "sort_order": r["sort_order"],
            "updated_at": r["updated_at"],
        })

    e_rows = conn.execute(
        "SELECT * FROM saas_ab_experiments ORDER BY CASE verdict WHEN 'running' THEN 1 ELSE 2 END, id ASC"
    ).fetchall()
    experiments = []
    for er in e_rows:
        experiments.append({
            "id": er["id"],
            "title": er["title"],
            "platform_scope": er["platform_scope"],
            "hypothesis": er["hypothesis"],
            "group_a_label": er["group_a_label"],
            "group_a_accounts": er["group_a_accounts"],
            "group_a_yearly_cost_yuan": er["group_a_yearly_cost_yuan"],
            "group_a_metrics": _loads_safe(er["group_a_metrics_json"], {}),
            "group_b_label": er["group_b_label"],
            "group_b_accounts": er["group_b_accounts"],
            "group_b_yearly_cost_yuan": er["group_b_yearly_cost_yuan"],
            "group_b_metrics": _loads_safe(er["group_b_metrics_json"], {}),
            "projected_100_savings_yuan": er["projected_100_savings_yuan"],
            "verdict": er["verdict"],
            "verdict_label": er["verdict_label"],
            "latest_observation": er["latest_observation"],
            "owner_staff": er["owner_staff"],
            "updated_at": er["updated_at"],
        })

    xianyu_api = next((t for t in tools if t["tool_key"] == "xianguanjia_api"), None)
    return {
        "viewer_role": viewer_role,
        "categories": SAAS_CATEGORIES,
        "tools": tools,
        "experiments": experiments,
        "copy_intervention_steps": COPY_INTERVENTION_STEPS,
        "governance_rules": SAAS_GOVERNANCE_RULES,
        "summary": {
            "tool_count": len(tools),
            "experiment_count": len(experiments),
            "total_monthly_yuan": total_monthly_yuan,
            "total_base_monthly_yuan": total_base_monthly,
            "total_usage_monthly_yuan": total_usage_monthly,
            "total_seat_monthly_yuan": total_seat_monthly,
            "xianyu_100_api_yearly_yuan": xianyu_api["projected_100_yearly_yuan"] if xianyu_api else 20360,
        },
    }
