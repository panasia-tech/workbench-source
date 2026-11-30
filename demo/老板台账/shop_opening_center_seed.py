#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 开店中心（10 大电商平台入驻限额 · 多口径复核 · 微信等前置条件 · 个体户税收策略 · 5步极速任务）
覆盖平台：微信小店、淘宝、天猫、京东、拼多多、抖音电商、快手电商、小红书、转转、闲鱼。
合规声明：我司默认采用个体工商户开店（小规模纳税人按季30万增值税起征点优惠与个体户经营所得普惠减半政策），
仅天猫、京东POP品牌官旗等必须有限公司的平台才按需启用企业主体；绝不含任何违规词汇。
"""

from __future__ import annotations
import json
import sqlite3
import uuid


OPENING_CENTER_DDL = """
CREATE TABLE IF NOT EXISTS platform_opening_guides (
    platform_key TEXT PRIMARY KEY,
    platform_name TEXT NOT NULL,
    platform_group TEXT NOT NULL DEFAULT '货架电商',
    logo_file TEXT NOT NULL DEFAULT '',
    theme_color TEXT NOT NULL DEFAULT '#2563EB',
    personal_quota TEXT NOT NULL DEFAULT '',
    personal_max_num INTEGER NOT NULL DEFAULT 0,
    individual_quota TEXT NOT NULL DEFAULT '',
    individual_max_num INTEGER NOT NULL DEFAULT 0,
    llc_quota TEXT NOT NULL DEFAULT '',
    llc_max_num INTEGER NOT NULL DEFAULT 0,
    preferred_entity TEXT NOT NULL DEFAULT 'individual' CHECK (preferred_entity IN ('individual', 'llc')),
    entity_strategy_note TEXT NOT NULL DEFAULT '',
    rule_change_alert TEXT NOT NULL DEFAULT '',
    rule_before_vs_now TEXT NOT NULL DEFAULT '',
    prereqs_json TEXT NOT NULL DEFAULT '[]',
    fast_steps_json TEXT NOT NULL DEFAULT '[]',
    sources_json TEXT NOT NULL DEFAULT '[]',
    official_portal_url TEXT NOT NULL DEFAULT '',
    last_verified_at TEXT NOT NULL DEFAULT '2026-11-30',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS platform_opening_tasks (
    id TEXT PRIMARY KEY,
    platform_key TEXT NOT NULL REFERENCES platform_opening_guides(platform_key) ON DELETE CASCADE,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE SET NULL,
    business_entity_id TEXT REFERENCES business_entities(id) ON DELETE SET NULL,
    entity_type TEXT NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('personal', 'individual', 'llc')),
    store_name TEXT NOT NULL,
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    prereq_done_json TEXT NOT NULL DEFAULT '[]',
    steps_done_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);
"""


DEFAULT_PLATFORM_GUIDES = [
    {
        "platform_key": "wechat_shop",
        "platform_name": "微信小店",
        "platform_group": "私域社交电商",
        "logo_file": "/assets/brands/plat_wechat_shop.svg",
        "theme_color": "#07C160",
        "personal_quota": "0 家（已关闭纯个人无执照直接开店）",
        "personal_max_num": 0,
        "individual_quota": "单执照最多 5 家（注意：1 个实名微信号仅限创建 1 店）",
        "individual_max_num": 5,
        "llc_quota": "单执照 30~50 家（官方旗舰店限同品牌 1 家、同企业最多 5 家）",
        "llc_max_num": 50,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司首选个体工商户：个体可绑经营者个人银行卡收款且享小规模按季30万起征点及个体经营所得优惠；仅品牌官方旗舰店（需百万注册资本+一般纳税人）才考虑有限公司。",
        "rule_change_alert": "原「视频号小店」全面升级更名为「微信小店」；彻底取消纯个人无照入驻；个体单执照上限 5 家但受限于「1个微信号=1个小店超管入口」。",
        "rule_before_vs_now": "过去视频号小店曾支持零散个人小商店试水；2025–2026年全部整合进微信小店并收紧实名/白号风控，个体户上限 5 家且严查刚注册零好友微信号。",
        "prereqs": [
            "注册并实名认证独立微信号（绑银行卡 + 正常社交养号数日，严禁零好友新注册白号直接做超管）",
            "按「一主4副只充主号」配置主副卡手机号，确保微信与短信接码独立",
            "新办个体工商户营业执照须等待 3~5 个工作日，待工商信息同步至腾讯库后再提交",
            "准备对应数量的超管微信号（1 个微信号限主建 1 个微信小店，不可 1 个微信建多店）",
            "配置「1 条家宽 IP = 1 个浏览器窗口」运营后台环境，准备个体微信认证费与结算银行卡",
        ],
        "fast_steps": [
            "1. 准备资料：核对实名微信号（非白号）、个体户执照与经营者银行卡",
            "2. 注册店铺：微信扫码登录 store.weixin.qq.com 选「个体工商户」提交入驻",
            "3. 绑定环境与类目：绑独占家宽浏览器窗口，确认主营类目是否需定向资质",
            "4. 微信认证与打款：完成超管扫码人脸认证并验证收款账号",
            "5. 关联视频号/公众号并上第 1 款商品开卖（个体默认可关联视频号/公众号各 1 个）",
        ],
        "sources": [
            {"source": "微信小店官方帮助中心", "summary": "个体户单照最多开5家，企业最多50家；官旗限同企业最多5家；个体可对私卡结算。"},
            {"source": "卖家论坛 / 知乎实测", "summary": "1个微信号只能申请创建1个微信小店，多开须提前准备多个已实名活跃微信号。"},
            {"source": "小红书商家避坑帖", "summary": "刚发下的新执照立即提交会报错「未查到执照信息」，需等3~5天；刚注册白号扫码必报环境异常。"},
            {"source": "X / 行业风控社群", "summary": "部分美妆/食品/保健品属定向准入，个体户需补对应许可证并关注0保证金试运营类目。"},
        ],
        "official_portal_url": "https://store.weixin.qq.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 1,
    },
    {
        "platform_key": "taobao",
        "platform_name": "淘宝",
        "platform_group": "货架综合电商",
        "logo_file": "/assets/brands/plat_taobao.svg",
        "theme_color": "#FF5000",
        "personal_quota": "1 家（1身份证限1家；滚12月交易超10万强制办照亮照）",
        "personal_max_num": 1,
        "individual_quota": "最多 3 家（初始可开 2 家；前店达 L4 层级且无严违解锁第 3 家）",
        "individual_max_num": 3,
        "llc_quota": "最多 5 家（初始可开 2 家；达 L4 与综合评估后阶梯解锁至 5 家）",
        "llc_max_num": 5,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司首选个体工商户（一照稳定开 2~3 家）：个体户兼顾小规模按季30万增值税起征点及经营所得减半优惠，且只需同执照开店即可跑通 95% 实物与卡券业务。",
        "rule_change_alert": "以前常传单照开 5 家，现行收紧为「个体最高 3 家、公司最高 5 家，且均实行初始 2 家 + L4 层级动态解锁」。",
        "rule_before_vs_now": "早年企业/多店默认较松；2025–2026年企查查与工商数据直连，初始仅批2家，需近365天无B/C类违规并达到L4店级才能申请第3家。",
        "prereqs": [
            "备妥个体工商户营业执照、经营者身份证及企业支付宝（归集至唯一主资金号）",
            "准备独立手机号（一主4副只充主号）绑定淘宝/千牛登录",
            "在台账分配独占「1 条家宽 IP = 1 个浏览器窗口」，禁止同平台多淘宝店共窗共IP",
            "新店阶段先确认前2家店无售假/严重违规，为后续冲 L4 解锁第3家留余地",
        ],
        "fast_steps": [
            "1. 准备资料：执照、客户法人实名、一主4副手机号就位",
            "2. 开通企支：先走通企业支付宝绑卡与主资金户设置",
            "3. 淘宝开店：千牛/淘宝卖家中心选个体工商户开店并人脸核验",
            "4. 绑定专窗：绑定唯一独占家宽 IP 浏览器窗口（1:1 独占）",
            "5. 上第 1 个商品开卖：AI 洗图生成文案后当天挂网售卖",
        ],
        "sources": [
            {"source": "淘宝规则中心官方公告", "summary": "个体执照最多开3家，公司执照最多开5家；初始可开2家，第3~5家须满足L4层级考核。"},
            {"source": "知乎 / 卖家论坛", "summary": "2026个人店滚12个月超10万元必须强制亮照，建议直接用个体执照起店一步到位。"},
            {"source": "小红书实操贴", "summary": "淘宝与工商库实时直连，虚假地址或异常经营名录无法通过一照多开审核。"},
            {"source": "X / 店群避坑反馈", "summary": "同主体一家店发生严重B/C类违规会直接冻结同执照其他店铺的增开名额。"},
        ],
        "official_portal_url": "https://myseller.taobao.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 2,
    },
    {
        "platform_key": "tmall",
        "platform_name": "天猫",
        "platform_group": "品牌货架电商",
        "logo_file": "/assets/brands/plat_tmall.svg",
        "theme_color": "#FF0036",
        "personal_quota": "0 家（不支持个人入驻）",
        "personal_max_num": 0,
        "individual_quota": "0 家（不支持个体工商户，个体请改开淘宝店）",
        "individual_max_num": 0,
        "llc_quota": "无固定数字死限，按品牌与类目排他（同品牌同大类限 1 家旗舰店）",
        "llc_max_num": 5,
        "preferred_entity": "llc",
        "entity_strategy_note": "特殊硬门槛：天猫严禁个体工商户入驻，必须使用有限公司执照 + 商标/品牌授权 + 企业对公账户。一般常规铺货与二手3C业务优先用个体开淘宝/闲鱼，不轻易启用天猫高成本主体。",
        "rule_change_alert": "2025–2026持续维持「零个体户准入」铁律，并穿透审查实际控制人关联公司以防多头占坑。",
        "rule_before_vs_now": "早期曾有代办热招通道；现行严格按「一般纳税人/注册资本/商标授权链/品牌排他」审核。",
        "prereqs": [
            "必须是有效存续的有限公司营业执照（台账阻断个体户直接发起天猫任务）",
            "备妥商标注册证（R标或TM标按类目）或品牌一级独家授权书",
            "企业对公银行账户、一般纳税人证明（按类目招商标准）及对应官方企业支付宝",
            "配置独立企业千牛客服架构与专用宽带浏览器环境（1 家宽 = 1 窗口）",
        ],
        "fast_steps": [
            "1. 准备企业四件套：有限公司执照 + R/TM商标 + 对公户 + 企业支付宝",
            "2. 提交品牌招商入驻：登录 zhaoshang.tmall.com 选旗舰/专卖/专营店",
            "3. 签署协议缴保证金：企业支付宝冻存对应类目保证金与年费",
            "4. 绑定独占家宽窗口：1 条家宽 IP 绑定企业运营专窗",
            "5. 发布品牌商品与启用官方售后承诺开卖",
        ],
        "sources": [
            {"source": "天猫招商官方标准", "summary": "不接受个人及个体工商户入驻；同品牌同大类仅限1家旗舰店。"},
            {"source": "知乎企业商家实录", "summary": "多品牌可同企开多家专卖/专营店，但会穿透排查实控人与历史严重违规记录。"},
            {"source": "小红书运营讨论", "summary": "有限公司成本高且无个体户税收优惠，中小团队非品牌官旗优先跑淘宝企业/个体店。"},
            {"source": "X / 电商合规观察", "summary": "高货值3C或官方授权品上天猫仍需严格质检与3C证书核验。"},
        ],
        "official_portal_url": "https://zhaoshang.tmall.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 3,
    },
    {
        "platform_key": "jd",
        "platform_name": "京东 / 京小店",
        "platform_group": "货架综合电商",
        "logo_file": "/assets/brands/plat_jd.svg",
        "theme_color": "#E1251B",
        "personal_quota": "1~2 家（个人京东小店，限个人可售类目）",
        "personal_max_num": 2,
        "individual_quota": "默认 1 家；满足老店考核（如开店满 6 个月）最高增开至 3 家",
        "individual_max_num": 3,
        "llc_quota": "POP 企业店按不同一级类目与品牌授权动态评估（同品牌同类旗舰限 1 家）",
        "llc_max_num": 5,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司常规首选个体工商户入驻京小店（支持试运营减负并享个体户税收优惠）；仅当类目强制 POP 企业资质或品牌旗舰授权时才动用有限公司。",
        "rule_change_alert": "口碑变化较大：京东小店对个体户从早期宣传“零门槛多开”收紧为「默认先开 1 店，满 6 个月且星级达标最多增至 3 店」。",
        "rule_before_vs_now": "过去企业POP常说单证多开5家；现在个体默认1家起步（满半年最高3家），公司店也看店铺星级、类目风险与动销情况动态批额度。",
        "prereqs": [
            "备好个体工商户营业执照、经营者实名身份证与个人/企业结算银行卡",
            "准备独立京麦登录手机号（一主4副只充主号）及实名京东账号",
            "在台账分配 1:1 独占家宽浏览器窗口（同一窗口内可放淘宝+京东+闲鱼等各1店）",
            "核对所卖3C/二手/卡券类目是否属于京小店准入范围及对应试运营保证金政策",
        ],
        "fast_steps": [
            "1. 准备资料：个体户执照、实名京东号与手机号",
            "2. 申请入驻：进入京麦商家入驻选择「京东小店 / 个体工商户」",
            "3. 资质与类目确认：上传执照与经营者信息，先开第 1 家主力店",
            "4. 绑定家宽专窗与对账结算卡（确认 1 宽带 = 1 窗口）",
            "5. 上架首款商品开卖（稳健经营满 6 个月后解锁第 2、3 家名额）",
        ],
        "sources": [
            {"source": "京东招商 / 春晓计划规则", "summary": "支持自然人与个体户开京东小店；个体户初始1店，满6个月可评估增至3店。"},
            {"source": "知乎 / 卖家论坛", "summary": "公司POP店虽不设单一死数字，但重复铺货会被降权，同品牌同大类旗舰限1家。"},
            {"source": "小红书京小店实测", "summary": "前期试运营门槛友好，但对发货时效与售后服务率考核极严，慎用无货源多店。"},
            {"source": "X / 电商生态观察", "summary": "3C数码二手与配件若做京东自营外POP，需注重正品链路凭证留存。"},
        ],
        "official_portal_url": "https://zhaoshang.jd.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 4,
    },
    {
        "platform_key": "pinduoduo",
        "platform_name": "拼多多",
        "platform_group": "社交拼团电商",
        "logo_file": "/assets/brands/plat_pdd.svg",
        "theme_color": "#E02E24",
        "personal_quota": "最多 2 家（部分高评分达标账号升至 3 家）",
        "personal_max_num": 2,
        "individual_quota": "与个人店合并按身份证限 2 家（归入个人店体系，多张同法人个体照不能超限）",
        "individual_max_num": 2,
        "llc_quota": "普通/虚拟/医药等每主营大类最多 5 家（生鲜等高风险类目收紧至 3 家内）",
        "llc_max_num": 5,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司单法人优先用个体户享受经营所得及小规模按季30万起征点优惠；⚠️ 必知拼多多规则特殊性：同身份证下的个人+个体店共占 2 家上限，多开需由不同签约委托客户个体照承接，或刚需时使用有限公司（每类目最多5家）。",
        "rule_change_alert": "重磅变化：拼多多把「个体户」并入「个人店体系」（同身份证共限2~3家）；且以前传的单企业证开5~20家已被限流/同质化铺货稽查严封。",
        "rule_before_vs_now": "早年允许同执照开大量店群；2025–2026按身份证限个体2家、企业按大类最多5家且生鲜收紧到3家，强查年交易10万亮照与≥30%商品素材差异。",
        "prereqs": [
            "先在台账核查该委托客户身份证名下拼多多已占店数（个人+个体合计≤2家）",
            "准备独立未注册过拼多多店铺的实名手机号（1手机号限1店）",
            "实物业务提前在台账备齐个体户资金管家/有限公司API归集户与采购个人支（按年龄<60限2 / >=60限3）",
            "分配 1:1 独占家宽浏览器窗口 + 保证店铺间选品素材差异≥30%防重复铺货处罚",
        ],
        "fast_steps": [
            "1. 查配额：核对客户身份证拼多多现有店数，确认个体户名额或启用企业店",
            "2. 登录入驻：mms.pinduoduo.com 用独立手机号注册并传个体户执照",
            "3. 绑定结算与家宽：绑对应专户及 1:1 独占家宽窗口",
            "4. 差异化准备首款商品图与文案（防重复铺货限流）",
            "5. 上架开售并关注年交易额 10 万亮照与客服响应指标",
        ],
        "sources": [
            {"source": "拼多多商家规则中心", "summary": "个人+个体工商户合并按身份证限2家；企业店按普通/虚拟/医药等大类各限5家。"},
            {"source": "知乎 / 店群论坛实测", "summary": "以为办多张同法人个体执照就能无限开在拼多多走不通，同身份证依然卡死2个个体/个人店。"},
            {"source": "小红书拼多多避坑帖", "summary": "以前1个企业证开16~20家的老玩法已失效，现行生鲜等高危类目缩到3家内且强抓同质搬运。"},
            {"source": "X / 电商风控讨论", "summary": "拼多多对同WiFi/同设备登录极敏感，必须一窗一IP+独立手机号严格隔离。"},
        ],
        "official_portal_url": "https://mms.pinduoduo.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 5,
    },
    {
        "platform_key": "douyin",
        "platform_name": "抖音电商 / 抖店",
        "platform_group": "内容直播电商",
        "logo_file": "/assets/brands/plat_douyin.svg",
        "theme_color": "#111827",
        "personal_quota": "基本关闭 / 极度收紧（仅存量极少数特批，新店均要求持照）",
        "personal_max_num": 0,
        "individual_quota": "最多 3 家（一证多开：1 主店 + 最多 2 分店；美妆/医疗等限 1 家）",
        "individual_max_num": 3,
        "llc_quota": "普通企业最多 5 家独立抖店（品牌店受 1 商标 1 店限制）",
        "llc_max_num": 5,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司首选个体工商户：既完美满足抖音已全面要求持照上岗的规范，又享小规模按季30万及个体普惠减半政策，单执照合规开 1 主 + 2 分（共 3 店）。",
        "rule_change_alert": "2025–2026大幅收紧纯个人无照入驻（基本关闭），个体户开放一证3店但加强同身份证多执照关联与严重违规「同主体连坐」处罚。",
        "rule_before_vs_now": "过去可零星个人小店或产业带宽松多开；现行强制营业执照 + 法人人脸四要素 + 连坐风控（1店封则关联店同步降权）。",
        "prereqs": [
            "必须持有有效个体工商户或有限公司执照（台账阻断纯个人身份发起抖店开店）",
            "准备法人本人配合实名认证与人脸核验（银行卡四要素一致）",
            "备妥独立手机号与企业/经营者结算账户",
            "配置 1:1 独占家宽浏览器窗口，严禁两窗共用宽带引发抖店关联连坐",
        ],
        "fast_steps": [
            "1. 准备执照与法人人脸核验窗口（确认非美妆/医疗等限1店高危类目）",
            "2. 登录 fxg.jinritemai.com 选择「个体工商户普通店」填写主体资质",
            "3. 完成对私/对公银行卡验证与店铺命名认证",
            "4. 绑定 1:1 独占家宽浏览器窗口与千川/抖音号挂载渠道",
            "5. 按类目试运营挂出第 1 件商品，稳态后再按需增开第 2、3 分店",
        ],
        "sources": [
            {"source": "抖音电商官方招商规则", "summary": "个体户最多开3家（1主+2分）；普通企业最多开5家；个人无照店渠道已大幅关闭。"},
            {"source": "知乎 / 抖店交流社区", "summary": "同身份证下若持有多张个体照，抖音风控仍会合并穿透关联，注意各店发货/IP/商品差异。"},
            {"source": "小红书抖店踩坑笔记", "summary": "一家店铺因售后/假货被清退，同执照及同IP下其他抖店大概率会被连坐降权。"},
            {"source": "X / 直播电商风控贴", "summary": "虚拟/卡券与二手3C在抖店需走对应定向报白类目，不可错挂日用百货。"},
        ],
        "official_portal_url": "https://fxg.jinritemai.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 6,
    },
    {
        "platform_key": "kuaishou",
        "platform_name": "快手电商 / 快手小店",
        "platform_group": "内容直播电商",
        "logo_file": "/assets/brands/plat_kuaishou.svg",
        "theme_color": "#FF4906",
        "personal_quota": "1 家（一人一店，类目与功能受限）",
        "personal_max_num": 1,
        "individual_quota": "「一号一店」未设死限，实测受限于独立快手实名号与防同质稽查（建议单照控 2~3 家）",
        "individual_max_num": 3,
        "llc_quota": "按品牌授权与不同类目评估多开（旗舰/专卖受商标排他约束）",
        "llc_max_num": 5,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司首选个体工商户入驻快手小店，兼顾全类目权限与个体户税收优惠；每开 1 家配 1 个独立实名快手号及独占家宽窗口。",
        "rule_change_alert": "口风虽保留弹性「一快手号一店」，但同照跨号不得同质化重复铺货，品牌旗舰/专卖严格按商标排他校验。",
        "rule_before_vs_now": "早期快手个人小店即可自由卖货；现行全面规范类目资质、消费者保障金及多店同质铺货清理。",
        "prereqs": [
            "准备独立实名快手账号与「一主4副」独立手机号码（1 快手号限开 1 店）",
            "备妥个体工商户营业执照及对应经营者结算卡",
            "分配 1:1 独占家宽浏览器窗口并核对跨店商品差异度",
        ],
        "fast_steps": [
            "1. 准备实名快手号、一主4副手机号与个体户执照",
            "2. 进入 s.kwaixiaodian.com 提交个体工商户入驻审核",
            "3. 完成收款账户验证与对应类目基础保障金配置",
            "4. 绑定台账唯一家宽浏览器窗口（1:1 独占）",
            "5. 发布首个商品并打通小黄车/快手号挂载开卖",
        ],
        "sources": [
            {"source": "快手小店官方商家文档", "summary": "实行一个快手号开一家店（一号一店），个体户相比个人店开放更多主营类目。"},
            {"source": "知乎 / 快手电商论坛", "summary": "个体执照用不同实名快手号可挂多店，但同质化重复铺货与品牌重开会被直接拒绝。"},
            {"source": "小红书实操心得", "summary": "个人店受限多且权重低，团队起盘建议一步到位走个体户执照。"},
            {"source": "X / 行业交流动态", "summary": "快手对发错类目与超时发货扣分严厉，新店首单务必按实际库存出货。"},
        ],
        "official_portal_url": "https://s.kwaixiaodian.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 7,
    },
    {
        "platform_key": "xiaohongshu",
        "platform_name": "小红书",
        "platform_group": "内容种草电商",
        "logo_file": "/assets/brands/plat_xhs.svg",
        "theme_color": "#FF2442",
        "personal_quota": "1 家（1身份证限 1 家个人店 + 1 个个人专业号）",
        "personal_max_num": 1,
        "individual_quota": "单执照最多 2 家（配最多 2 个专业号与对应店铺）",
        "individual_max_num": 2,
        "llc_quota": "单执照最多 2~3 家（通常支持开通 2 个企业专业号/店铺）",
        "llc_max_num": 3,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司首选个体工商户：单本个体照即可合规开满 2 家千帆店铺（上限几乎与有限公司一致），无需为了 2~3 家名额去承担有限公司高额建账与税负。",
        "rule_change_alert": "单主体始终收紧在 2 家上限，且重内容、轻铺货；个体/企业做矩阵通常需配专业号认证（约600元/年视政策）并严打纯搬运。",
        "rule_before_vs_now": "早期一度必须强绑 600 元企业专业号才能卖货，近期部分个人/轻入驻放宽但个体/企业矩阵上限始终收紧在 2 家且严格清理店群搬运号。",
        "prereqs": [
            "注册并养熟小红书账号（独立手机号 + 真实种草内容互动，避免新号零笔记直接开店）",
            "备妥个体工商户营业执照（1张个体照最多配2店，超出需另用受托客户执照）",
            "规划好企业/个体专业号认证需求（600元/年认证按业务需要）与千帆后台结算户",
            "在台账绑定 1:1 独占家宽浏览器窗口 + 独立小米12Pro/华为Mate40 真机环境",
        ],
        "fast_steps": [
            "1. 准备资料：独立手机号小红书号 + 个体户营业执照",
            "2. 入驻千帆：登录 ark.xiaohongshu.com 申请个体工商户店铺",
            "3. 实名与认证：法人扫码实名认证并绑结算账户",
            "4. 绑定 1:1 家宽窗口与真机（绝不同WiFi登录同批多店）",
            "5. 发布图文笔记挂载第 1 款商品卡片直接开卖",
        ],
        "sources": [
            {"source": "小红书千帆商家文档", "summary": "个人1身份证限1家；个体工商户单执照最多开2家；公司执照通常2~3家。"},
            {"source": "小红书社区商家实测", "summary": "极重内容与原图笔记转化，纯搬运无货源店群极易限流封店，单证不要贪多。"},
            {"source": "知乎 / 种草运营问答", "summary": "个人店虽无需执照，但不能满足多店运营及部分数码/服务类目准入，个体户开2店性价比最高。"},
            {"source": "X / 出海与国内增长圈", "summary": "同网络或同设备切多个小红书商家号风险极大，真机一机一卡与指纹窗隔离必备。"},
        ],
        "official_portal_url": "https://ark.xiaohongshu.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 8,
    },
    {
        "platform_key": "zhuanzhuan",
        "platform_name": "转转",
        "platform_group": "垂直二手电商",
        "logo_file": "/assets/brands/plat_zhuanzhuan.svg",
        "theme_color": "#FF3B30",
        "personal_quota": "1 个个人主号（C2C 闲置，批量卖货极易被判职业卖家限流）",
        "personal_max_num": 1,
        "individual_quota": "1 张执照 = 1 家商家店铺（市场监管「一照多址」不适用线上多开）",
        "individual_max_num": 1,
        "llc_quota": "主流 1 企 1 店（重度履约与官方验供应链商家单独招商）",
        "llc_max_num": 1,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司二手 3C 与垂直回收业务首选个体工商户入驻转转商家版（支持经营者个人收款与个体税收优惠）；由于一照严格只开 1 店，如需扩店必须匹配对应独立的签约受托个体执照。",
        "rule_change_alert": "一照严格 1 店！2025–2026各地推行的线下「一照多址」在转转/闲鱼均不能换取多店名额；考核重点转向官方验机履约与退款率。",
        "rule_before_vs_now": "早期曾偏自由 C2C 个人卖闲置；如今全面转型「官方验 / 专业 B2C 商家」，对个体入驻收保证金并按 1 照 1 店严格查重。",
        "prereqs": [
            "准备有效个体工商户（或公司）营业执照，经营范围须含二手数码/电子产品/对应类目",
            "准备法人身份证、对公户或个体经营者银行卡及对应类目保证金预算（几千至数万元视类目）",
            "备好仓管验机实拍流程与 1080p 通电视频留档规范，防止高纠纷扣保证金",
            "绑定独立手机号（一主4副）与 1:1 独占家宽窗口",
        ],
        "fast_steps": [
            "1. 准备资料：含对应经营范围的个体户执照 + 法人证件 + 独立手机号",
            "2. 商家招商入驻：提交营业执照、行业资质与承诺函审核",
            "3. 缴存对应类目店铺保证金并绑定收款结算户",
            "4. 绑定台账独占家宽浏览器窗口与仓库发货面单地址",
            "5. 上架已过仓管分级全检并带实拍图的第 1 台 3C 商品开卖",
        ],
        "sources": [
            {"source": "转转商家入驻规则", "summary": "明确区分个人C2C与持照商家，主流执行一照一店与法人/经办人强绑定审核。"},
            {"source": "知乎二手3C卖家论坛", "summary": "转转极其看重质检一致性与发货时效，客诉/退货率高会迅速扣保证金并限流。"},
            {"source": "小红书个体户实测", "summary": "线下办个「一照多址」个体照并不能在转转开两家店，必须独立新主体与新手机号。"},
            {"source": "X / 二手交易观察", "summary": "个人号大批挂二手手机数码会被强制引导转商家或限流，合规走个体户入驻更稳。"},
        ],
        "official_portal_url": "https://zhuanzhuan.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 9,
    },
    {
        "platform_key": "xianyu",
        "platform_name": "闲鱼 / 鱼小铺",
        "platform_group": "C2C / 轻商家阵地",
        "logo_file": "/assets/brands/plat_xianyu.svg",
        "theme_color": "#D97706",
        "personal_quota": "1 身份证最多 3 个个人号（芝麻分≥550可试开个人鱼小铺；超10万/30件须持照）",
        "personal_max_num": 3,
        "individual_quota": "1 个企业支付宝主体通常认证 1 个核心专业/企业鱼小铺商家（配千牛子账号）",
        "individual_max_num": 1,
        "llc_quota": "同个体户（1 企支主体认证 1 个核心商家后台；多店矩阵靠多本独立执照）",
        "llc_max_num": 1,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司闲鱼绝对主力方案：签约委托客户办理个体工商户执照 + 开通企业支付宝升级合规鱼小铺（享小规模按季30万起征点），并严格执行「1 条家宽 IP = 只绑 1 个浏览器窗口」。",
        "rule_change_alert": "关键收紧：① 个人号年销超10万/年交易超104笔/在售超30件会被判定「经营性卖家」强制持照；② 彻底废止「1宽带给3闲鱼店共用」，强制「1 家宽 = 1 浏览器窗口」。",
        "rule_before_vs_now": "以前个人号铺几十件闲置甚至1宽带多开很普遍；2025–2026强制「无照职业卖家清退/持照上岗」，且同宽带多开闲鱼必触发关联限流。",
        "prereqs": [
            "委托客户先开好个体工商户营业执照 + 对应企业支付宝主资金号",
            "准备独立实名手机号（一主4副只充主号）绑定支付宝及闲鱼登录",
            "在台账严格绑定「1 条静态家宽 IP = 1 个 AdsPower 浏览器窗口（1:1 独占）」（绝不可2窗共1宽带）",
            "如需使用群控实体机，业务员工作机配小米 12 Pro，群控手机配华为 Mate 40 且隔离登录",
        ],
        "fast_steps": [
            "1. 准备资料：委托客户个体执照 + 身份证 + 一主4副手机号",
            "2. 开通企业支付宝并绑卡（同执照主号+因公支付）",
            "3. 登录闲鱼完成实名/企业鱼小铺升级认证（或达标开通鱼小铺）",
            "4. 绑定「1 家宽 = 1 浏览器窗口」专窗与 Google 动态码同步",
            "5. 按主营大类洗图 AI 生成文案，发布第 1 个商品直接开卖",
        ],
        "sources": [
            {"source": "闲鱼平台经营者规范", "summary": "在售超30件/年成交超104笔或10万元认定为经营性卖家，需持营业执照亮照经营。"},
            {"source": "知乎 / 闲管家矩阵实录", "summary": "1身份证最多3个个人闲鱼，但企业认证/专业鱼小铺基本1企支对应1核心主体，多店需多照。"},
            {"source": "小红书闲鱼防关联帖", "summary": "1条宽带绝对不能同时跑多个闲鱼窗口；同窗口仅能混跑淘宝+小红书+闲鱼不同平台各1店。"},
            {"source": "X / 社交与套利圈实测", "summary": "芝麻分≥550可自然养出免费鱼小铺邀请，切勿花钱找第三方做假互拍刷单触发封号。"},
        ],
        "official_portal_url": "https://www.goofish.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 10,
    },
]


def ensure_opening_center_seeded(conn: sqlite3.Connection) -> None:
    conn.executescript(OPENING_CENTER_DDL)
    existing = conn.execute("SELECT COUNT(*) FROM platform_opening_guides").fetchone()[0]
    if existing == 0:
        for g in DEFAULT_PLATFORM_GUIDES:
            conn.execute(
                """INSERT INTO platform_opening_guides (
                    platform_key, platform_name, platform_group, logo_file, theme_color,
                    personal_quota, personal_max_num, individual_quota, individual_max_num,
                    llc_quota, llc_max_num, preferred_entity, entity_strategy_note,
                    rule_change_alert, rule_before_vs_now, prereqs_json, fast_steps_json,
                    sources_json, official_portal_url, last_verified_at, sort_order
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    g["platform_key"], g["platform_name"], g["platform_group"], g["logo_file"], g["theme_color"],
                    g["personal_quota"], g["personal_max_num"], g["individual_quota"], g["individual_max_num"],
                    g["llc_quota"], g["llc_max_num"], g["preferred_entity"], g["entity_strategy_note"],
                    g["rule_change_alert"], g["rule_before_vs_now"],
                    json.dumps(g["prereqs"], ensure_ascii=False),
                    json.dumps(g["fast_steps"], ensure_ascii=False),
                    json.dumps(g["sources"], ensure_ascii=False),
                    g["official_portal_url"], g["last_verified_at"], g["sort_order"],
                ),
            )
    task_cnt = conn.execute("SELECT COUNT(*) FROM platform_opening_tasks").fetchone()[0]
    if task_cnt == 0:
        seed_tasks = [
            (
                "pot-wx-01", "wechat_shop", "lp-ljg", "ent-ljg-01", "individual",
                "青川餐饮卡券微信小店1店", "陈晓雯",
                json.dumps([True, True, True, False, False]),
                json.dumps([True, True, False, False, False]),
                "in_progress",
                "前置重点：已完成独立手机号注册微信与实名养号，正等待超管独立微信号就位后提交 store.weixin.qq.com。",
            ),
            (
                "pot-dy-01", "douyin", "lp-wyq", "ent-wyq-01", "individual",
                "山屿3C配件抖店1号主店", "赵宇",
                json.dumps([True, True, True, True]),
                json.dumps([True, True, True, True, False]),
                "in_progress",
                "个体户一证3店首家主店，已完成执照入驻与 1:1 独占家宽绑定，待发布首款配件商品开卖。",
            ),
        ]
        conn.executemany(
            """INSERT INTO platform_opening_tasks (
                id, platform_key, legal_person_id, business_entity_id, entity_type,
                store_name, assigned_staff, prereq_done_json, steps_done_json, status, notes
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
            seed_tasks,
        )
    conn.commit()


def validate_opening_task_payload(conn: sqlite3.Connection, data: dict) -> tuple[str, str]:
    ensure_opening_center_seeded(conn)
    pkey = (data.get("platform_key") or "").strip()
    etype = (data.get("entity_type") or "individual").strip()
    store_name = (data.get("store_name") or "").strip()
    if not store_name:
        raise ValueError("请填写要新开的店铺名称")
    g = conn.execute("SELECT * FROM platform_opening_guides WHERE platform_key = ?", (pkey,)).fetchone()
    if not g:
        raise ValueError(f"未知开店平台：{pkey}")
    if etype not in ("personal", "individual", "llc"):
        raise ValueError(f"非法主体类型：{etype}")
    if pkey == "tmall" and etype != "llc":
        raise ValueError("主体准入硬阻断：天猫只支持「有限公司（企业执照）」入驻，不支持个人或个体工商户（个体请改选淘宝）！")
    if pkey == "wechat_shop" and etype == "personal":
        raise ValueError("主体准入硬阻断：微信小店已关闭纯个人无执照开店通道，请改选「个体工商户（首选）」或有限公司！")
    if pkey == "douyin" and etype == "personal":
        raise ValueError("主体准入硬阻断：抖音电商（抖店）已全面收紧无执照个人开店，请改选「个体工商户（1主+2分最多3家）」或有限公司！")
    return pkey, etype


def build_opening_center_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    ensure_opening_center_seeded(conn)
    if viewer_role == "gm_office":
        return {}
    g_rows = conn.execute("SELECT * FROM platform_opening_guides ORDER BY sort_order, platform_key").fetchall()
    t_rows = conn.execute("SELECT * FROM platform_opening_tasks ORDER BY created_at DESC, id DESC").fetchall()
    ent_rows = conn.execute("SELECT id, entity_name, entity_type FROM business_entities").fetchall()
    lp_rows = conn.execute("SELECT id, name FROM legal_persons").fetchall()
    ent_map = {r["id"]: dict(r) for r in ent_rows}
    lp_map = {r["id"]: r["name"] for r in lp_rows}
    guide_map = {r["platform_key"]: dict(r) for r in g_rows}

    guides = []
    for r in g_rows:
        d = dict(r)
        d["prereqs"] = json.loads(d.pop("prereqs_json", "[]") or "[]")
        d["fast_steps"] = json.loads(d.pop("fast_steps_json", "[]") or "[]")
        d["sources"] = json.loads(d.pop("sources_json", "[]") or "[]")
        guides.append(d)

    tasks = []
    for r in t_rows:
        d = dict(r)
        g = guide_map.get(d["platform_key"], {})
        pr_list = json.loads(g.get("prereqs_json") or "[]")
        st_list = json.loads(g.get("fast_steps_json") or "[]")
        pr_done = json.loads(d.pop("prereq_done_json", "[]") or "[]")
        st_done = json.loads(d.pop("steps_done_json", "[]") or "[]")
        pr_done = (pr_done + [False] * len(pr_list))[: len(pr_list)]
        st_done = (st_done + [False] * len(st_list))[: len(st_list)]
        d["platform_name"] = g.get("platform_name", d["platform_key"])
        d["logo_file"] = g.get("logo_file", "")
        d["legal_person_name"] = lp_map.get(d.get("legal_person_id"), "-")
        d["entity_name"] = ent_map.get(d.get("business_entity_id"), {}).get("entity_name", "-")
        d["prereqs"] = pr_list
        d["fast_steps"] = st_list
        d["prereq_done"] = pr_done
        d["steps_done"] = st_done
        d["prereq_done_count"] = sum(1 for x in pr_done if x)
        d["steps_done_count"] = sum(1 for x in st_done if x)
        tasks.append(d)

    return {
        "entity_tax_strategy": (
            "我司各平台统一优先采用「个体工商户」开店：享小规模纳税人按季 30 万元增值税起征点优惠与个体工商户经营所得普惠减半政策，"
            "且无需强绑有限公司高额公账与财税成本；有限公司无个体户层面税收优惠，仅在天猫、京东POP官旗、拼多多企业矩阵或微信官旗等刚需门槛场景按需启用。"
        ),
        "guides": guides,
        "tasks": tasks,
        "summary": {
            "platform_count": len(guides),
            "individual_preferred_count": sum(1 for x in guides if x["preferred_entity"] == "individual"),
            "llc_only_count": sum(1 for x in guides if x["preferred_entity"] == "llc"),
            "active_tasks_count": sum(1 for x in tasks if x["status"] == "in_progress"),
            "completed_tasks_count": sum(1 for x in tasks if x["status"] == "completed"),
        },
    }
