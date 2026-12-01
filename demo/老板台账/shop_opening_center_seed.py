#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 开店中心（10大电商平台实景看图开店 · 闲鱼式副业/小红书出闲置与行家 · 三主体限额与多口径复核）
覆盖平台：微信小店、淘宝、天猫、京东、拼多多、抖音电商、快手电商、小红书、转转、闲鱼。
合规声明：我司默认采用个体工商户开店（小规模纳税人按季30万增值税起征点优惠与个体户经营所得普惠减半政策），
仅天猫、京东POP品牌官旗等必须有限公司的平台才按需启用企业主体；绝不含任何违规词汇。
"""

from __future__ import annotations
import json
import re
import sqlite3
import urllib.parse
import uuid

from shop_opening_mobile_catalog import MOBILE_ANTI_RISK_RULES, MOBILE_OPENING_GUIDES
from opening_lifecycle_seed import build_opening_lifecycle_payload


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
    hero_image TEXT NOT NULL DEFAULT '',
    side_hustle_json TEXT NOT NULL DEFAULT '{}',
    visual_steps_json TEXT NOT NULL DEFAULT '[]',
    official_links_json TEXT NOT NULL DEFAULT '[]',
    tutorial_videos_json TEXT NOT NULL DEFAULT '[]',
    mobile_guide_json TEXT NOT NULL DEFAULT '{}',
    last_verified_at TEXT NOT NULL DEFAULT '2026-11-30',
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS platform_opening_tasks (
    id TEXT PRIMARY KEY,
    platform_key TEXT NOT NULL REFERENCES platform_opening_guides(platform_key) ON DELETE CASCADE,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE SET NULL,
    business_entity_id TEXT REFERENCES business_entities(id) ON DELETE SET NULL,
    phone_device_id TEXT NOT NULL DEFAULT '',
    reg_date TEXT NOT NULL DEFAULT '',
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
        "hero_image": "/assets/opening_portals/wechat_shop_1.webp",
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
            "备好实名活跃微信号（非白号）与个体户执照",
            "微信扫码 store.weixin.qq.com 点开店并选个体工商户",
            "传执照与经营者身份证完成超管人脸核验",
            "绑 1:1 独占家宽窗口与结算卡并选类目",
            "关联视频号或公众号上第 1 款商品开卖",
        ],
        "side_hustle": {
            "has_feature": "affiliate_only",
            "badge": "带货者推客（无出闲置）",
            "feature_name": "微信小店带货者（视频号橱窗/推客分佣）",
            "license_needed": False,
            "threshold": "无类似闲鱼的 C2C 出闲置入口；免执照仅可帮别人带货赚佣金（需实名+通常约1000有效粉丝或自营绑定），选品在「微信小店带货助手」",
            "vs_formal_shop": "自卖自家商品、虚拟卡券或3C数码，必须办个体工商户营业执照开微信小店，无纯个人零门槛店。",
            "entry_path": [
                "微信点「发现」→「视频号」→ 右上角头像进创作者中心",
                "点「带货中心」→「个人中心」→「带货权限」提交实名",
                "或微信搜「微信小店带货助手」服务号点开通橱窗",
                "去选品广场挑佣金货源挂短视频/直播，不能直接上架自家商品",
            ],
            "tracks": [
                {
                    "title": "视频号带货者（免执照仅推别人货）",
                    "tag": "仅能分佣带货 · 不能出闲置",
                    "fee_note": "免营业执照；按推广佣金结算；部分需1000有效粉 + ≥10条公开视频",
                    "steps": [
                        "发现 → 视频号 → 右上角头像 → 创作者中心",
                        "带货中心 → 个人中心 → 申请带货权限",
                        "或搜服务号「微信小店带货助手」点开通",
                        "选品池加商品进橱窗，不能自己发二手/自营品",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "备号与看指引",
                "screenshot": "/assets/opening_portals/wechat_shop_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://store.weixin.qq.com/",
                "click_target": "先核对「入驻指引」并备活跃超管微信号",
                "hotspots": [
                    {"x": 5.5, "y": 91.8, "label": "① 先看官方入驻指引"},
                    {"x": 50.0, "y": 51.0, "label": "② 用活跃微信号扫码"},
                ],
                "ui_path": ["打开 store.weixin.qq.com", "核对入驻指引", "用非白号微信号准备扫码"],
                "do_now": ["主副卡一主4副备齐独立手机号", "微信号先绑卡聊几天不做新白号", "新下个体执照等 3~5 天同步库"],
                "pitfall": "刚注册零好友白号或当天刚下的新执照会直接报错。",
            },
            {
                "step_no": 2,
                "short_title": "扫码进开店",
                "screenshot": "/assets/opening_portals/wechat_shop_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://store.weixin.qq.com/chengzhang",
                "click_target": "常用工具 → 点击「申请开店」",
                "hotspots": [
                    {"x": 70.6, "y": 50.0, "label": "① 点这里「申请开店」"},
                    {"x": 11.5, "y": 71.5, "label": "② 01 小店入驻教程"},
                ],
                "ui_path": ["扫码登录成长中心", "点「申请开店」", "选「个体工商户」（我司首选）"],
                "do_now": ["不要选个人（官方已停个人开店）", "1 个微信号只能做 1 店超管", "确认「一店一超管微信号」"],
                "pitfall": "别拿已开过店的微信反复扫码，一微信号只能主建 1 家。",
            },
            {
                "step_no": 3,
                "short_title": "传照与人脸",
                "screenshot": "/assets/opening_portals/wechat_shop_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://store.weixin.qq.com/chengzhang",
                "click_target": "点「开店资料与费用」→ 上传个体照并扫码人脸",
                "hotspots": [
                    {"x": 82.0, "y": 50.0, "label": "① 核对开店资料与费用"},
                ],
                "ui_path": ["填店铺名称", "传个体执照+经营者身份证", "超管微信扫脸验证"],
                "do_now": ["个体户直接绑经营者个人银行卡收款", "确认主营类目是否需食品等许可", "支付微信小店主体认证费"],
                "pitfall": "新店命名禁含「官方/旗舰」除非品牌授权，会被驳回。",
            },
            {
                "step_no": 4,
                "short_title": "绑专窗环境",
                "screenshot": "/assets/opening_portals/wechat_shop_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://store.weixin.qq.com/",
                "click_target": "后台就位后在台账绑定「1 家宽 = 1 浏览器窗口」",
                "hotspots": [
                    {"x": 50.0, "y": 51.0, "label": "① 固定在该专窗扫码维护"},
                ],
                "ui_path": ["打开指纹浏览器独占专窗", "绑对应 1 条家宽 IP", "录入台账店铺网址与 Google 密码"],
                "do_now": ["1 条家宽只能进 1 个浏览器窗口", "同窗可放微信+淘宝+闲鱼各 1 店", "严禁 2 个微信小店挤同条家宽"],
                "pitfall": "千万别用办公公共 WiFi 切多个超管微信号登录后台。",
            },
            {
                "step_no": 5,
                "short_title": "关联与上架",
                "screenshot": "/assets/opening_portals/wechat_shop_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://store.weixin.qq.com/chengzhang",
                "click_target": "按「02 商品上架」传首款商品并关联视频号/公众号",
                "hotspots": [
                    {"x": 31.0, "y": 71.5, "label": "① 按 02 商品上架发布"},
                    {"x": 15.5, "y": 63.6, "label": "② 如做达人可看带货者"},
                ],
                "ui_path": ["后台商品发布传首品", "关联视频号/公众号各 1 个", "检查试运营0保证金类目开卖"],
                "do_now": ["个体小店默认可关联 1 个视频号+1 个公众号", "优先看试运营免保证金类目先上架", "首单及时发货稳住评分"],
                "pitfall": "莫把需定向准入的类目错挂到普通百货里，直接下架扣分。",
            },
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
        "hero_image": "/assets/opening_portals/taobao_1.webp",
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
            "备齐个体照、经营者身份与企业支付宝主号",
            "打开淘宝开店页点「0元开店」",
            "选「个体工商户开店」并用手机淘宝扫脸",
            "绑 1:1 独占家宽窗口配千牛与收款户",
            "AI 洗图生成文案后上架第 1 个商品开卖",
        ],
        "side_hustle": {
            "has_feature": "affiliate_only",
            "badge": "一键转闲鱼 + 逛逛/淘宝客",
            "feature_name": "淘宝已买到「一键转卖至闲鱼」/ 逛逛种草 / 0元个人店",
            "license_needed": False,
            "threshold": "站内没有直接卖他人闲置入口，已买宝贝可「一键转卖」同步去闲鱼；轻副业可走淘宝客/逛逛种草（免开店）或 1 身份证开 1 个 0 元个人店（年超10万须亮照）",
            "vs_formal_shop": "个人店仅限 1 店且滚动 12 月超 10 万元强制补办执照；做多店或高流水直接上个体工商户（最多 3 家）享税优。",
            "entry_path": [
                "转卖闲置：手机淘宝 →「我的淘宝」→「已买到的宝贝」→ 点「一键转卖」直发闲鱼",
                "免开店副业：淘宝逛逛发图文挂货赚佣金（或淘宝联盟发单）",
                "轻个人店：openshop 页点「0元开店」选个人店（限 1 家，超10万要执照）",
            ],
            "tracks": [
                {
                    "title": "淘宝已买宝贝 → 一键转卖到闲鱼",
                    "tag": "阿里生态互通 · 免重复拍照",
                    "fee_note": "自动带出原图与购买价直发闲鱼，30秒上架",
                    "steps": [
                        "打开手机淘宝 →「我的淘宝」",
                        "点开「已买到的宝贝」选订单",
                        "点商品下方「一键转卖」确认同步去闲鱼",
                    ],
                },
                {
                    "title": "逛逛种草 / 淘宝联盟 / 0元个人店",
                    "tag": "内容分佣或单人轻店",
                    "fee_note": "逛逛/淘宝客免开店只拿佣；个人店年超10万强制亮照",
                    "steps": [
                        "淘宝开店页点「0元开店」选「个人开店」",
                        "或进淘宝App「逛逛」发图文挂载官方宝贝",
                        "订单直走商家发货，个人只赚佣金差价",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "开企支主号",
                "screenshot": "/assets/opening_portals/taobao_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
                "click_target": "先核「资质与费用」→ 点底部橙色「0元开店」",
                "hotspots": [
                    {"x": 43.5, "y": 6.8, "label": "① 核对资质与费用"},
                    {"x": 50.0, "y": 95.0, "label": "② 点橙色「0元开店」"},
                ],
                "ui_path": ["打开淘宝开店官网", "点底部橙色「0元开店」", "登录对应企业支付宝或个体号"],
                "do_now": ["先在台账开通对应企业支付宝并归集", "配好「一主4副只充主号」独立手机号", "在独占家宽浏览器窗口打开官网"],
                "pitfall": "别用主资金个人号或别人的宽带窗口去点开店注册。",
            },
            {
                "step_no": 2,
                "short_title": "选个体开店",
                "screenshot": "/assets/opening_portals/taobao_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
                "click_target": "进「入驻流程」后选择「个体工商户 / 企业店铺」",
                "hotspots": [
                    {"x": 36.5, "y": 6.8, "label": "① 查看入驻流程"},
                    {"x": 50.0, "y": 95.0, "label": "② 点「0元开店」选主体"},
                ],
                "ui_path": ["点「0元开店」", "选「个体工商户开店」（我司首选）", "确认初始第1~2家名额"],
                "do_now": ["个体照初始先批 2 家，别贪多", "滚 12 月交易高所以直接上个体户别用个人店", "输入店铺名称（避开禁用词）"],
                "pitfall": "千万别听信「一照开5家」旧谣言，个体上限已收紧为 3 家。",
            },
            {
                "step_no": 3,
                "short_title": "手淘扫人脸",
                "screenshot": "/assets/opening_portals/taobao_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
                "click_target": "传个体营业执照并用经营者手机淘宝扫脸",
                "hotspots": [
                    {"x": 50.0, "y": 95.0, "label": "① 按页面引导扫脸过审"},
                ],
                "ui_path": ["上传高清营业执照照片", "经营者手机淘宝扫二维码人脸核验", "同意淘宝平台开店协议"],
                "do_now": ["保证经营者在场实时配合扫脸", "拍照勿反光遮挡工商二维码", "提交后约 10 分钟~1 天出结果"],
                "pitfall": "工商异常名录或地址失联状态会被实时工商库直接拒批。",
            },
            {
                "step_no": 4,
                "short_title": "定专窗绑卡",
                "screenshot": "/assets/opening_portals/taobao_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
                "click_target": "开店后进千牛工作台，绑定 1:1 家宽窗口与 Google 动态码",
                "hotspots": [
                    {"x": 7.0, "y": 77.0, "label": "① 后续可配逛逛种草引流"},
                ],
                "ui_path": ["进千牛卖家工作台", "绑定企业支付宝与消保/保证金", "台账登记专窗 IP 与店铺网址"],
                "do_now": ["很多虚拟/百货类目支持消保保单或极低保证金", "严守「1 家宽 = 1 窗口」（勿同窗双淘宝）", "用 Google 动态码存好主号账密"],
                "pitfall": "同执照一家店出现 B/C 类严重违规会锁死第 3 家解锁资格。",
            },
            {
                "step_no": 5,
                "short_title": "洗图上商品",
                "screenshot": "/assets/opening_portals/taobao_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
                "click_target": "千牛「发布宝贝」上传洗净实拍/AI图，当天挂网开卖",
                "hotspots": [
                    {"x": 7.0, "y": 77.0, "label": "① 发逛逛笔记带出首页流量"},
                ],
                "ui_path": ["千牛点「发布宝贝」", "用 AI 洗图+生成标题卖点", "检查运费模板与售后地址开卖"],
                "do_now": ["先发 3~5 款主营引流品激活店铺权重", "稳健做满 L4 层级后再申请第 3 店", "严禁直接盗用原同行未经洗处理的图片"],
                "pitfall": "新店莫乱铺不相关类目，集中发主营大类防权重分散。",
            },
        ],
        "sources": [
            {"source": "淘宝规则中心官方公告", "summary": "个体执照最多开3家，公司执照最多开5家；初始可开2家，第3~5家须满足L4层级考核。"},
            {"source": "知乎 / 卖家论坛", "summary": "2026个人店滚12个月超10万元必须强制亮照，建议直接用个体执照起店一步到位。"},
            {"source": "小红书实操贴", "summary": "淘宝与工商库实时直连，虚假地址或异常经营名录无法通过一照多开审核。"},
            {"source": "X / 店群避坑反馈", "summary": "同主体一家店发生严重B/C类违规会直接冻结同执照其他店铺的增开名额。"},
        ],
        "official_portal_url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
        "last_verified_at": "2026-11-30",
        "sort_order": 2,
    },
    {
        "platform_key": "tmall",
        "platform_name": "天猫",
        "platform_group": "品牌货架电商",
        "logo_file": "/assets/brands/plat_tmall.svg",
        "hero_image": "/assets/opening_portals/tmall_1.webp",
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
            "备齐有限公司执照、商标R/TM标、对公户与企业支付宝",
            "进 zhaoshang.tmall.com 点「立即入驻」选店型",
            "上传公司资质、品牌独占/一级授权链交平台审核",
            "签协议冻结保证金与绑 1:1 独占家宽窗口",
            "激活店铺账号上品牌商品并配官旗售后开卖",
        ],
        "side_hustle": {
            "has_feature": "none",
            "badge": "无个人副业入口",
            "feature_name": "无个人/闲置副业通道（纯B2C企业品牌招商）",
            "license_needed": True,
            "threshold": "天猫无任何个人出闲置、免执照轻店或个人副业入口；必须有限公司+商标+高额保证金。",
            "vs_formal_shop": "个人与个体工商户做副业或轻量铺货，请改用「闲鱼」「小红书出闲置/行家」或「个体开淘宝店」。",
            "entry_path": [
                "天猫完全不支持个人/个体户或无执照副业",
                "品牌带货分佣可走阿里妈妈「淘宝客」推广天猫链接",
            ],
            "tracks": [
                {
                    "title": "天猫无个人副业通道",
                    "tag": "硬拦截个人与个体户",
                    "fee_note": "纯品牌企业门槛（建议仅大品牌官旗才考虑）",
                    "steps": [
                        "想卖个人闲置或技能 → 去「闲鱼」或「小红书个人售卖」",
                        "想零成本帮天猫货赚佣金 → 走「淘宝客/阿里妈妈」",
                        "无品牌授权莫提交天猫入驻，100% 驳回",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "查类目招商",
                "screenshot": "/assets/opening_portals/tmall_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.tmall.com/",
                "click_target": "先点「入驻材料与费用」自查门槛 → 再点红色「立即入驻」",
                "hotspots": [
                    {"x": 41.0, "y": 4.0, "label": "① 先查入驻材料与费用"},
                    {"x": 50.0, "y": 94.0, "label": "② 点「立即入驻」"},
                ],
                "ui_path": ["打开 zhaoshang.tmall.com", "点「入驻材料与费用」查类目", "确认已有有限公司+商标"],
                "do_now": ["必须具备有限公司营业执照（个体户直接跳过天猫）", "核对注册资本、一般纳税人及 R/TM 标要求", "确认品牌在该大类下未已有旗舰店排他"],
                "pitfall": "没有公司执照与正式商标授权不要提交，系统直接拦截。",
            },
            {
                "step_no": 2,
                "short_title": "选店交材料",
                "screenshot": "/assets/opening_portals/tmall_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.tmall.com/",
                "click_target": "点击「立即入驻」→ 登录企业支付宝 → 选旗舰/专卖/专营店",
                "hotspots": [
                    {"x": 11.0, "y": 89.0, "label": "① 步骤 01 提交入驻材料"},
                    {"x": 50.0, "y": 94.0, "label": "② 点立即入驻填品牌"},
                ],
                "ui_path": ["用企业支付宝登录", "选旗舰店 / 专卖店 / 专营店", "传营业执照+商标证+授权书"],
                "do_now": ["品牌旗舰需独占授权，专营店需多品牌", "所有复印件均需盖清晰企业公章", "同步准备公司开户许可证与法人身份证"],
                "pitfall": "授权链条断层或公章模糊是初审打回最高频原因。",
            },
            {
                "step_no": 3,
                "short_title": "等审核3~5日",
                "screenshot": "/assets/opening_portals/tmall_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.tmall.com/",
                "click_target": "跟踪页面「02 平台审核（3~5个工作日）」品牌评估",
                "hotspots": [
                    {"x": 12.0, "y": 13.0, "label": "① 02 平台审核（3~5日）"},
                ],
                "ui_path": ["进入招商进度查看「02 平台审核」", "补充品牌影响/质检报告（如有）", "查收短信与千牛通知"],
                "do_now": ["3C 数码品牌备齐 3C 认证与质检报告", "留意审核补件通知（限期修改）", "实控人关联公司须无历史清退黑名单"],
                "pitfall": "补件超时未改申请单直接作废，需重新排队。",
            },
            {
                "step_no": 4,
                "short_title": "签约冻保证金",
                "screenshot": "/assets/opening_portals/tmall_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.tmall.com/",
                "click_target": "按「03 完善信息」激活企业账号并缴存保证金",
                "hotspots": [
                    {"x": 12.0, "y": 32.0, "label": "② 03 完善信息缴费用"},
                ],
                "ui_path": ["点「03 完善信息」激活商家号", "绑对公户与企业支付宝", "在 1:1 独占家宽窗口冻结保证金"],
                "do_now": ["核对可否用履约险替代大额现金冻结", "台账登记企业专窗 IP 与 Google 动态码", "完成考试与物流退货地址配置"],
                "pitfall": "缴费超期未完成会自动失效，务必专人盯付款倒计时。",
            },
            {
                "step_no": 5,
                "short_title": "装修上线卖",
                "screenshot": "/assets/opening_portals/tmall_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.tmall.com/",
                "click_target": "按「04 店铺上线」发布首款品牌商品",
                "hotspots": [
                    {"x": 12.0, "y": 51.0, "label": "① 04 店铺上线入驻完成"},
                ],
                "ui_path": ["发布符合品牌授权的首款商品", "配齐千牛官方客服承诺与7天退换", "上线开卖"],
                "do_now": ["在规定天数内完成首次店铺上线动作", "严查 3C 资质与授权品类一致性", "接入ERP日常订单与售后台账"],
                "pitfall": "超授权类目上架其它杂牌会被立刻扣分清退。",
            },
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
        "hero_image": "/assets/opening_portals/jd_1.webp",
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
            "备齐个体户执照、实名京东号与一主4副手机号",
            "点 zhaoshang.jd.com 右侧「0元入驻京东」",
            "选「个人/个体店 → 个体工商户」传执照并人脸核验",
            "绑结算卡与台账 1:1 独占家宽专窗",
            "京麦上架首款商品开卖（满 6 个月解锁第 2~3 店）",
        ],
        "side_hustle": {
            "has_feature": "partial",
            "badge": "拍拍二手 + 自然人京小店",
            "feature_name": "京东「拍拍/爱回收」官收变现 + 自然人京东小店（1~2家）",
            "license_needed": False,
            "threshold": "免执照可在京东App内走「拍拍回收/爱回收」一键估价变现闲置3C，或以个人身份证试开「自然人京小店」（限个人可售小百货类目，高客单3C/品牌仍需个体照）",
            "vs_formal_shop": "自然人京小店类目和额度受限，做全品类长期经营直接办个体工商户执照（默认1店，半年升3店）更稳且享税优。",
            "entry_path": [
                "自用闲置极速变现：京东App搜「拍拍回收 / 爱回收」在线估价顺丰上门打款",
                "免照轻量小店：zhaoshang.jd.com 点「个人/个体店」选个人身份证入驻",
                "达人分佣：京东联盟 App 拿高佣链接发私域赚返佣",
            ],
            "tracks": [
                {
                    "title": "自然人京小店（个人0照试开）",
                    "tag": "免营业执照 · 限基础百货类目",
                    "fee_note": "1 身份证可开 1~2 家；试运营期减免前期保证金",
                    "steps": [
                        "打开 zhaoshang.jd.com 点「0元入驻京东」",
                        "切换至「个人/个体店」选个人身份证",
                        "1~2 分钟上传身份证 + 人脸核验即可开通",
                    ],
                },
                {
                    "title": "拍拍 / 爱回收 & 京东联盟分佣",
                    "tag": "闲置3C快速回血 / 推广赚佣",
                    "fee_note": "京东不开放个人随意直卖二手手机，闲置统一走官方质检回收",
                    "steps": [
                        "京东 App 首页搜「爱回收」或「拍拍二手」",
                        "勾选成色在线估价 → 预约工程师上门或寄检打款",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "点0元入驻",
                "screenshot": "/assets/opening_portals/jd_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.jd.com/",
                "click_target": "打开 zhaoshang.jd.com → 点右侧红色「0元入驻京东」",
                "hotspots": [
                    {"x": 86.4, "y": 51.3, "label": "① 点右侧「0元入驻京东」"},
                    {"x": 31.0, "y": 3.9, "label": "② 或点顶部「开店流程」"},
                ],
                "ui_path": ["浏览器打开 zhaoshang.jd.com", "点右侧红按钮「0元入驻京东」", "用独立京东号/手机号登录"],
                "do_now": ["提前用「一主4副只充主号」注册独立京东账号", "确认已在 1:1 独占家宽浏览器窗口内操作", "先开第 1 家主力店，半年后再扩第 2~3 家"],
                "pitfall": "别指望同张个体照一天内连开 3 家京东店，默认限 1 家。",
            },
            {
                "step_no": 2,
                "short_title": "选个人/个体",
                "screenshot": "/assets/opening_portals/jd_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.jd.com/",
                "click_target": "切到左侧「个人/个体店」页签 → 选「个体工商户」→ 点「0元开店」",
                "hotspots": [
                    {"x": 5.0, "y": 27.5, "label": "① 确认选中「个人/个体店」"},
                    {"x": 50.0, "y": 93.0, "label": "② 点底部红按钮「0元开店」"},
                ],
                "ui_path": ["点「个人/个体店」页签", "选「个体工商户」（我司首选）", "点「0元开店」进填表"],
                "do_now": ["我司常规选「个体工商户」（类目全+享税优）", "填写店名及主营类目（注意京东命名规范）", "二手 3C 须确认对应二手/准新准入类目"],
                "pitfall": "企业店页签专给公司+品牌授权用，常规业务别误选企业POP。",
            },
            {
                "step_no": 3,
                "short_title": "传照扫人脸",
                "screenshot": "/assets/opening_portals/jd_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.jd.com/",
                "click_target": "按左侧步骤 2~3：填写店铺信息 → 传身份证与营业执照刷脸",
                "hotspots": [
                    {"x": 17.0, "y": 43.0, "label": "① 跟着左侧1~5步填表刷脸"},
                ],
                "ui_path": ["填写营业执照信息", "上传经营者身份证正反面", "手机扫二维码人脸核验（约2分钟）"],
                "do_now": ["保证执照清晰、无反光、未过有效期", "经营者现场扫脸 2 分钟即可走完", "同步看一眼试运营期间保证金减免范围"],
                "pitfall": "京小店对高客单二手3C需留存采购与质检链路，别乱套普通百货类目。",
            },
            {
                "step_no": 4,
                "short_title": "绑卡定专窗",
                "screenshot": "/assets/opening_portals/jd_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://zhaoshang.jd.com/",
                "click_target": "过审后上「京麦」工作台，绑结算银行卡与台账专窗",
                "hotspots": [
                    {"x": 17.0, "y": 55.0, "label": "① 上京麦领新商权益与绑卡"},
                ],
                "ui_path": ["用主号登录京麦工作台", "绑定经营者本人收款银行卡", "台账登记专窗 IP 与 Google 动态码"],
                "do_now": ["1 条家宽 IP 绑定这 1 个独占浏览器窗口", "确认京东钱包对私结算打款测试通过", "设好仓库发货地址与物流模板"],
                "pitfall": "京小店严抓发货超时与虚假物流，仓库物流单号务必直出。",
            },
            {
                "step_no": 5,
                "short_title": "上京麦开卖",
                "screenshot": "/assets/opening_portals/jd_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://zhaoshang.jd.com/",
                "click_target": "按春晓计划新商引导发第 1 款商品，跑稳 6 个月后扩店",
                "hotspots": [
                    {"x": 15.0, "y": 44.5, "label": "① 查看春晓计划新商激励"},
                ],
                "ui_path": ["京麦商品管理发布首品", "打开试运营动销与权益包", "稳满 6 个月再开第 2~3 店"],
                "do_now": ["按台账 3~5 步极速上架首品", "盯紧前 30 单发货时效与客服 3 分钟响应", "星级达标满半年即可回开店中心开第2店"],
                "pitfall": "首店星级不达标或售后率过高，后续第2、3家名额会被卡。",
            },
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
        "hero_image": "/assets/opening_portals/pinduoduo_1.webp",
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
            "核对委托客户身份证拼多多现有店数（共限2家）",
            "打开 ims.pinduoduo.com 填独立手机号点「0元入驻」",
            "进 mms.pinduoduo.com 传个体户执照完成扫脸",
            "绑收款户与 1:1 独占家宽专窗（素材差异≥30%）",
            "上架首款商品并盯紧年超10万亮照与客服指标",
        ],
        "side_hustle": {
            "has_feature": "affiliate_only",
            "badge": "多多视频带货 + 0元个人店",
            "feature_name": "多多视频带货 / 多多进宝分佣 / 0元个人身份证店",
            "license_needed": False,
            "threshold": "无专门的二手出闲置板块，但免执照可做两件事：① 注册「多多进宝」发短视频进多多视频挂车赚佣（0粉丝门槛）；② 凭身份证开「0元个人店」（免缴开店前押金，每身份证限 2 家）",
            "vs_formal_shop": "个人+个体身份证合并只给 2 个名额！长期高成交额（年超10万）仍要亮营业执照，建议起步直接绑定客户个体户执照。",
            "entry_path": [
                "免开店赚佣：微信/App搜「多多进宝」注册 → 在拼多多App左下「多多视频」发混剪挂货链接",
                "0元个人开店：打开 mms.pinduoduo.com 点「0元开店」用独立手机号+身份证开",
            ],
            "tracks": [
                {
                    "title": "多多视频带货 & 多多进宝（无需开店）",
                    "tag": "0粉门槛 · 无需进货售后",
                    "fee_note": "只负责发带货短片赚 CPS 佣金，物流与售后归商家",
                    "steps": [
                        "注册多多进宝账号并绑定个人拼多多号",
                        "在多多进宝挑高佣百货/3C爆品生成推广",
                        "在拼多多 App「多多视频」发实拍/二次剪辑视频挂车",
                    ],
                },
                {
                    "title": "拼多多 0 元个人店（身份证直开）",
                    "tag": "开店前0押金 · 占用1/2身份证名额",
                    "fee_note": "先入驻后按需交小额类目保证金；记住与个体户共用 2 店上限",
                    "steps": [
                        "ims.pinduoduo.com 填未绑过店的手机号点「0元入驻」",
                        "选「个人入驻」扫身份证与人脸即可挂品（限 2 家）",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "查身份证额",
                "screenshot": "/assets/opening_portals/pinduoduo_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ims.pinduoduo.com/",
                "click_target": "先在台账核身份证余量 → 再填右侧「中国+86 手机号」点「0元入驻」",
                "hotspots": [
                    {"x": 80.0, "y": 39.5, "label": "① 填独立新手机号+验证码"},
                    {"x": 79.5, "y": 62.9, "label": "② 点红按钮「0元入驻」"},
                ],
                "ui_path": ["打开 ims.pinduoduo.com", "输入未开过拼多多的手机号", "点「获取验证码」→「0元入驻」"],
                "do_now": ["先看同一委托客户身份证名下拼多多是否已满 2 家", "多张同法人个体照在拼多多不能加名额", "必须用「一主4副」中独立未使用手机号"],
                "pitfall": "同一个手机号只能开 1 家拼多多，切勿复用老号。",
            },
            {
                "step_no": 2,
                "short_title": "进工作台填照",
                "screenshot": "/assets/opening_portals/pinduoduo_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://mms.pinduoduo.com/",
                "click_target": "进入 mms.pinduoduo.com（或点「0元开店」/「账号登录」）选择店铺类型",
                "hotspots": [
                    {"x": 83.3, "y": 57.8, "label": "① 新手点「0元开店」"},
                    {"x": 79.0, "y": 46.0, "label": "② 已有账号扫码登录"},
                ],
                "ui_path": ["登录 mms.pinduoduo.com", "选「个体工商户」（我司首选）或企业", "填写店铺名与经营类目"],
                "do_now": ["我司优先选个体户享受税收优惠（限2店内）", "需要5店矩阵时改换有限公司（按大类最多5家）", "注意生鲜等高危类目企业也只给开 3 家内"],
                "pitfall": "生鲜/高风险类目及多店同质铺货目前是拼多多稽查重点。",
            },
            {
                "step_no": 3,
                "short_title": "人脸与资质",
                "screenshot": "/assets/opening_portals/pinduoduo_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ims.pinduoduo.com/",
                "click_target": "按「入驻流程」上传清晰个体营业执照与法人人脸核验",
                "hotspots": [
                    {"x": 20.0, "y": 17.2, "label": "① 查看官方入驻流程指引"},
                ],
                "ui_path": ["上传营业执照与法人身份证", "扫码人脸实名验证", "等待系统自动机审（通常当天下店）"],
                "do_now": ["可选择部分类目先「0保证金」试发商品", "发满一定单数前按后台提示补足类目基础保证金", "确保经营者本人可随时人脸通过提现"],
                "pitfall": "别把需特许资质的商品上架到普通类目里。",
            },
            {
                "step_no": 4,
                "short_title": "隔窗防同质",
                "screenshot": "/assets/opening_portals/pinduoduo_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://mms.pinduoduo.com/",
                "click_target": "后台就位后固定 1:1 独占家宽窗口 + 差异化首图",
                "hotspots": [
                    {"x": 79.0, "y": 46.0, "label": "① 固定在专窗扫码维护"},
                ],
                "ui_path": ["绑 1:1 独占家宽浏览器窗口", "电脑可下「拼多多商家版」但须隔开宽带", "登记台账网址与 Google 动态码"],
                "do_now": ["拼多多极度敏感同 WiFi 多店关联，务必一窗一IP", "同产品跨店上架必须做到 ≥30% 标题与主图差异", "绑好台账对应的对公/经营者收款户"],
                "pitfall": "千万别在同一条宽带或手机热点切两家拼多多后台。",
            },
            {
                "step_no": 5,
                "short_title": "传品开卖",
                "screenshot": "/assets/opening_portals/pinduoduo_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://mms.pinduoduo.com/",
                "click_target": "在商家后台「发布新商品」上主图洗好的首品，当天开卖",
                "hotspots": [
                    {"x": 15.0, "y": 17.0, "label": "① 切「账号登录」进后台上货"},
                ],
                "ui_path": ["商品管理点「发布新商品」", "设置48小时发货/无假一赔十雷区", "打开多多客服5分钟内首响"],
                "do_now": ["拼多多仅退款与回复率考核极重，务必设好自动回复", "发货单号真实准确，杜绝虚假轨迹罚款", "盯紧「三年/年10万」亮照更新弹窗"],
                "pitfall": "5 分钟回复率低于要求会直接限流并被活动屏蔽。",
            },
        ],
        "sources": [
            {"source": "拼多多商家规则中心", "summary": "个人+个体工商户合并按身份证限2家；企业店按普通/虚拟/医药等大类各限5家。"},
            {"source": "知乎 / 店群论坛实测", "summary": "以为办多张同法人个体执照就能无限开在拼多多走不通，同身份证依然卡死2个个体/个人店。"},
            {"source": "小红书拼多多避坑帖", "summary": "以前1个企业证开16~20家的老玩法已失效，现行生鲜等高危类目缩到3家内且强抓同质搬运。"},
            {"source": "X / 电商风控讨论", "summary": "拼多多对同WiFi/同设备登录极敏感，必须一窗一IP+独立手机号严格隔离。"},
        ],
        "official_portal_url": "https://ims.pinduoduo.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 5,
    },
    {
        "platform_key": "douyin",
        "platform_name": "抖音电商 / 抖店",
        "platform_group": "内容直播电商",
        "logo_file": "/assets/brands/plat_douyin.svg",
        "hero_image": "/assets/opening_portals/douyin_1.webp",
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
            "备好个体户执照（禁无照个人）与法人人脸核验条件",
            "进 fxg.jinritemai.com 点左侧「个体工商户 → 0元开店」",
            "手机号验证后上传执照与银行卡四要素认证",
            "绑 1:1 独占家宽窗口与抖音官方挂载账号",
            "试运营上架第 1 款商品（稳后再增开第2、3分店）",
        ],
        "side_hustle": {
            "has_feature": "affiliate_only",
            "badge": "0粉基础橱窗达人带货",
            "feature_name": "抖音「0粉丝基础商品橱窗」& 精选联盟带货（无需自己开店）",
            "license_needed": False,
            "threshold": "抖音没有像闲鱼那样的个人 C2C 出闲置入口，但免营业执照可在抖音 App 开通「商品橱窗」推广精选联盟商品赚佣金：基础橱窗已放宽至 0 粉可申（交500元可退押金/部分试0元），短视频挂车通常需 ≥500 有效粉、直播带货 ≥200 有效粉",
            "vs_formal_shop": "自己卖 3C/二手/虚拟或自有卡券，必须用个体户执照去 fxg.jinritemai.com 开抖店（1主+2分限3家）。",
            "entry_path": [
                "打开抖音 App →「我」→ 右上角「三条杠≡」→ 点「抖音创作者中心」",
                "点「电商带货」→「立即加入抖音电商」",
                "完成身份证+人脸实名，按需缴 500 元保证金（注销全退）或走试运营免押",
                "去「精选联盟」把别人店铺的货加到橱窗挂短视频/直播赚佣",
            ],
            "tracks": [
                {
                    "title": "抖音商品橱窗达人带货（无需开抖店）",
                    "tag": "0粉开基础橱窗 · 仅赚佣金",
                    "fee_note": "无需执照；基础橱窗0粉可开（500元可退保证金）；短视频挂车约需≥500有效粉",
                    "steps": [
                        "抖音 App「我」→ 右上角「≡」→「创作者中心」",
                        "点「电商带货」→ 选「加入抖音电商（达人带货）」",
                        "实名核验后进「精选联盟」加高佣商品进个人橱窗",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "选个体0元开",
                "screenshot": "/assets/opening_portals/douyin_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://fxg.jinritemai.com/",
                "click_target": "弹窗直接点最左侧「营业执照是个体工商户」蓝色「0元开店」",
                "hotspots": [
                    {"x": 30.0, "y": 52.2, "label": "① 点这里「个体工商户 0元开店」"},
                    {"x": 91.7, "y": 5.0, "label": "② 已开点右上角「登录抖店」"},
                ],
                "ui_path": ["打开 fxg.jinritemai.com", "认准最左卡片「营业执照是个体工商户」", "点蓝色按钮「0元开店」"],
                "do_now": ["不要点最右「我没有营业执照」（已基本卡死且无权益）", "先用「一主4副」手机号接收登录验证码", "确认在 1:1 独占家宽浏览器窗口内"],
                "pitfall": "官网弹窗上写「一证可开20家」，2026实测个体实际稳妥限 3 家（1主+2分）且严防连坐。",
            },
            {
                "step_no": 2,
                "short_title": "验执照四要素",
                "screenshot": "/assets/opening_portals/douyin_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://fxg.jinritemai.com/",
                "click_target": "填手机号登录后上传个体执照、经营者身份证与结算卡四要素",
                "hotspots": [
                    {"x": 30.0, "y": 52.2, "label": "① 进入个体户填表审核"},
                ],
                "ui_path": ["手机号+短信登录入驻页", "传个体户执照与经营者身份证", "经营者配合扫脸+绑本人银行卡"],
                "do_now": ["提前核对主营类目是否属美妆/保健品等（高危限1店）", "银行卡预留手机号、姓名、身份证号须一致", "虚拟/卡券或二手3C需按类目申请定向报白"],
                "pitfall": "严禁错挂日用百货卖电子券或二手数码，秒封店+扣分。",
            },
            {
                "step_no": 3,
                "short_title": "看新商权益",
                "screenshot": "/assets/opening_portals/douyin_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://fxg.jinritemai.com/",
                "click_target": "审核通过后先用「6大权益 → 0保证金试运营」起店",
                "hotspots": [
                    {"x": 45.0, "y": 74.0, "label": "① 持执照享百单运费补贴/多店权益"},
                    {"x": 37.1, "y": 5.0, "label": "② 顶部「入驻材料」可复查明细"},
                ],
                "ui_path": ["在抖店后台签约主体协议", "确认是否需先缴基础保证金", "解锁个体「一证多开」权限"],
                "do_now": ["第 1 家主店先跑通真实单、拿稳口碑分", "确认主店没有售后/物流严重违规再开分店", "台账登记店铺名称与对应委托客户"],
                "pitfall": "1 家抖店因假货/极差体验被清退，同执照和同 IP 下其它抖店会连坐降权。",
            },
            {
                "step_no": 4,
                "short_title": "绑宽带专窗",
                "screenshot": "/assets/opening_portals/douyin_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://fxg.jinritemai.com/",
                "click_target": "严格执行「1 条家宽 = 1 浏览器窗口」与 Google 动态码托管",
                "hotspots": [
                    {"x": 91.7, "y": 5.0, "label": "① 固定在专窗点「登录抖店」"},
                ],
                "ui_path": ["把该抖店锁死在独占家宽窗口", "绑定专属官方抖音号/企业号带货", "录入台账密码库"],
                "do_now": ["同窗口可并存 1 淘宝+1 抖店+1 闲鱼", "绝不让 2 个抖店共用同一条静态家宽", "开通子账号区分客服与发货操作"],
                "pitfall": "用同一个手机号或同一个 WiFi 登录两个独立主体抖店极易关联。",
            },
            {
                "step_no": 5,
                "short_title": "传品挂车卖",
                "screenshot": "/assets/opening_portals/douyin_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://fxg.jinritemai.com/",
                "click_target": "后台上架首款商品 → 同步给抖音号短视频/直播挂小黄车开卖",
                "hotspots": [
                    {"x": 30.0, "y": 52.2, "label": "① 主店起量后再扩分店2与3"},
                ],
                "ui_path": ["抖店「商品创建」发第1款货", "配置飞鸽客服3分钟响应模板", "挂载到抖音号小黄车直接收单"],
                "do_now": ["利用 AI 生成规范详情页减少违规词", "保证 48 小时内上传真实可查物流", "稳态后按 1主+2分 扩充同执照店面"],
                "pitfall": "抖音详情页广告极限词（最/第一）审核极严，AI 生成完也要看一眼。",
            },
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
        "hero_image": "/assets/opening_portals/kuaishou_1.webp",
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
            "备齐独立实名快手号、一主4副手机号与个体户执照",
            "进 www.kwaixiaodian.com 点「个体工商户 → 立即0元开店」",
            "传执照过审并完成收款账户与类目保障金配置",
            "绑 1:1 独占家宽专窗防同照多店同质铺货",
            "上首款商品打通快手小黄车直接开卖",
        ],
        "side_hustle": {
            "has_feature": "affiliate_only",
            "badge": "快分销带货 + 1人1个人店",
            "feature_name": "快手「快分销达人带货」（免执照）/ 个人小店（1人1店）",
            "license_needed": False,
            "threshold": "无专门的闲鱼式二手出闲置集市；免执照可直接申请快手小店里的「达人推广（快分销）」帮商家卖货赚佣金（0粉丝门槛可申基础推客），或用个人身份证开 1 家功能受限的个人小店",
            "vs_formal_shop": "个人小店类目与流量权重明显受限，长期运营或开 2~3 家必须走个体工商户执照。",
            "entry_path": [
                "免开店赚佣：快手 App →「菜单≡」→「创作者中心」→「快手小店（达人/我想带货）」→ 进「快分销」挑货",
                "个人开店：www.kwaixiaodian.com 下拉点「个人身份开店 → 立即0元开店」（一人限 1 家）",
            ],
            "tracks": [
                {
                    "title": "快手「快分销」达人带货（无需开店）",
                    "tag": "人货撮合分佣 · 0屯货压力",
                    "fee_note": "免营业执照；在快分销挑商家已设好佣金的商品挂直播/短视频",
                    "steps": [
                        "快手 App 菜单 →「创作者中心」→「快手小店」",
                        "点「达人推广 / 开通带货权限」实名认证",
                        "进「快分销」把高佣日百/数码挂入小黄车",
                    ],
                },
                {
                    "title": "快手个人身份开店（1人1店）",
                    "tag": "1身份证1店 · 权限受限",
                    "fee_note": "仅适合少量标品测试，不支持扩充矩阵与多类目",
                    "steps": [
                        "kwaixiaodian.com 右侧弹窗点底部「个人身份开店」",
                        "上传个人身份证 + 实名扫脸开通",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "选个体开店",
                "screenshot": "/assets/opening_portals/kuaishou_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.kwaixiaodian.com/",
                "click_target": "弹窗右侧选最上方「个体工商户」点蓝色「立即0元开店」",
                "hotspots": [
                    {"x": 74.2, "y": 34.5, "label": "① 点这里「个体工商户 立即0元开店」"},
                    {"x": 94.3, "y": 4.4, "label": "② 已开点右上角「已开店, 登录」"},
                ],
                "ui_path": ["打开 www.kwaixiaodian.com", "右侧主体卡片认准「个体工商户」", "点「立即0元开店」"],
                "do_now": ["先用「一主4副只充主号」注册独立实名快手号", "确认 1 个快手号只开 1 家店", "个体户可享 6 大权益里的 0 元试运营"],
                "pitfall": "不要用同一个快手号去重复绑不同店铺。",
            },
            {
                "step_no": 2,
                "short_title": "店主扫码登录",
                "screenshot": "/assets/opening_portals/kuaishou_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://s.kwaixiaodian.com/",
                "click_target": "切换到「我是店主」→ 点「短信登录 / 扫码登录」或底部「免费注册开店」",
                "hotspots": [
                    {"x": 78.0, "y": 49.0, "label": "①「我是店主」扫码或短信登录"},
                    {"x": 80.5, "y": 89.8, "label": "② 无号点底部「免费注册开店」"},
                ],
                "ui_path": ["进 s.kwaixiaodian.com", "选「我是店主」页签", "快手商家版App扫码或短信登录"],
                "do_now": ["员工后续日常运营走右侧「我是员工」子账号", "店主账号仅绑定在公司主号及专窗", "确保未注册过其它快手店冲突"],
                "pitfall": "别把店主主号随便给普通子账户乱扫。",
            },
            {
                "step_no": 3,
                "short_title": "传照核对类目",
                "screenshot": "/assets/opening_portals/kuaishou_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.kwaixiaodian.com/",
                "click_target": "提交个体户营业执照、法人身份证并确认 1~2 日审核",
                "hotspots": [
                    {"x": 22.0, "y": 4.0, "label": "① 可点「入驻材料与费用」复查"},
                ],
                "ui_path": ["上传个体营业执照照片", "经营者扫脸核验并填收款银行卡", "等 1~2 个工作日平台审核"],
                "do_now": ["核对可享受的新商退货包运费/0元开店权益", "若做 2~3 店务必换用另外的独立实名快手号", "同一执照跨号保持选品不完全同质"],
                "pitfall": "发错类目（如拿百货类目卖虚拟/3C）会被严厉扣分。",
            },
            {
                "step_no": 4,
                "short_title": "固定1:1专窗",
                "screenshot": "/assets/opening_portals/kuaishou_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://s.kwaixiaodian.com/",
                "click_target": "下店后在台账绑定「1 条家宽 = 1 浏览器窗口」与密码库",
                "hotspots": [
                    {"x": 10.0, "y": 32.0, "label": "① 也可按需下快手小店商家版"},
                ],
                "ui_path": ["固定在独占家宽浏览器窗口", "配置结算账户与仓库退货地址", "登记台账网址与 Google 动态码"],
                "do_now": ["同窗可兼顾淘宝/闲鱼各 1 店但绝不双快手", "群控手机仅在对应华为 Mate 40 隔离登录", "盯紧超时发货（快手扣分很狠）"],
                "pitfall": "空发或延迟传单号处罚极重，确认有货再挂上架。",
            },
            {
                "step_no": 5,
                "short_title": "挂车直接开卖",
                "screenshot": "/assets/opening_portals/kuaishou_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://s.kwaixiaodian.com/",
                "click_target": "工作台上架首品 → 同步快手短视频/直播间小黄车开卖",
                "hotspots": [
                    {"x": 78.0, "y": 49.0, "label": "① 登录商家后台发布首款商品"},
                ],
                "ui_path": ["商家工作台创建首款商品", "绑主快手号开播或发种草短片", "稳健单照控 2~3 店放量"],
                "do_now": ["可同步把好卖商品挂进快分销让达人一起推", "每日复查快手小店体验分保持权重", "第 1 单优先测试物流链路正常"],
                "pitfall": "店铺体验分跌穿红线会被直接停播与关停小黄车。",
            },
        ],
        "sources": [
            {"source": "快手小店官方商家文档", "summary": "实行一个快手号开一家店（一号一店），个体户相比个人店开放更多主营类目。"},
            {"source": "知乎 / 快手电商论坛", "summary": "个体执照用不同实名快手号可挂多店，但同质化重复铺货与品牌重开会被直接拒绝。"},
            {"source": "小红书实操心得", "summary": "个人店受限多且权重低，团队起盘建议一步到位走个体户执照。"},
            {"source": "X / 行业交流动态", "summary": "快手对发错类目与超时发货扣分严厉，新店首单务必按实际库存出货。"},
        ],
        "official_portal_url": "https://www.kwaixiaodian.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 7,
    },
    {
        "platform_key": "xiaohongshu",
        "platform_name": "小红书",
        "platform_group": "内容种草电商",
        "logo_file": "/assets/brands/plat_xhs.svg",
        "hero_image": "/assets/opening_portals/xiaohongshu_1.webp",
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
            "备齐养熟的独立小红书号与个体户执照",
            "进 zhaoshang.xiaohongshu.com 选「个体工商户」",
            "点「登录千帆」手机号/扫码提交执照2步审核",
            "绑 1:1 家宽窗口与一机一卡（禁同WiFi切多号）",
            "发布图文笔记挂载首款商品直接开卖",
        ],
        "side_hustle": {
            "has_feature": "full",
            "badge": "出闲置 + 行家（免照双轨）",
            "feature_name": "「出闲置（个人售卖/快捷售卖）」+「行家认证（金V技能服务）」",
            "license_needed": False,
            "threshold": "最接近「闲鱼」的站内副业双轨！①「出闲置 / 个人售卖」：免大额保证金（仅约0.6%基础服务费），通常要求号龄≥180天+个人实名/个人专业号；②「行家认证（金V）」：垂直技能/设计/咨询达人认证，主页开专属「服务」栏站内收款",
            "vs_formal_shop": "出闲置仅限个人少量断舍离或轻量交付，若做高频批量实物/多品卖货，平台会按经营性判罚，仍需转进千帆开「个体工商户店铺」（单照限 2 家）。",
            "entry_path": [
                "出闲置（快捷/个人售卖）：小红书 App「我」→ 左上角「≡」→「创作中心 / 更多服务 / 新功能体验」→「个人售卖（快捷售卖）」",
                "发闲置商品：发布图文笔记或私聊界面直接点「添加商品 / 个人售卖卡片」设价与运费",
                "行家认证（金V卖服务/技能）：App「我」→ 左上角「≡」→「设置」→「账号与安全」→「官方认证」→「个人/行家认证」",
            ],
            "tracks": [
                {
                    "title": "轨道一：小红书「出闲置（个人售卖 / 快捷售卖）」",
                    "tag": "小红书版闲鱼 · 免大额押金",
                    "fee_note": "约 0.6% 基础服务费 · 通常需注册满 180 天 + 个人实名认证 · 单品标价通常限1万内",
                    "steps": [
                        "App 右下「我」→ 左上角「三条杠≡」菜单",
                        "点「创作中心」或「新功能体验 / 更多服务」找「个人售卖（快捷售卖）」",
                        "完成实名认证（部分老号灰度免审自动出）",
                        "发布笔记下方直接挂「个人售卖」卡片，或私聊直接发卡片收款",
                    ],
                },
                {
                    "title": "轨道二：小红书「行家认证（金V技能服务）」",
                    "tag": "设计/AI生图/CAD/刷机排障等技术副业专属",
                    "fee_note": "点亮金V与个人主页专属「服务」页签 · 支持站内合规收款不触发站外导流限流",
                    "steps": [
                        "App「我」→「≡」→「设置」→「账号与安全」",
                        "点进「官方认证」选「个人专业身份 / 行家认证」",
                        "选择垂直类目（摄影/设计/咨询/技术服务等）传作品集与身份材料",
                        "过审后主页出现专属服务栏，站内直接接单收钱（约7工作日出结果）",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "选个体入驻",
                "screenshot": "/assets/opening_portals/xiaohongshu_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.xiaohongshu.com/",
                "click_target": "认准「个体工商户」页签 → 点右上角红边「登录千帆」",
                "hotspots": [
                    {"x": 17.0, "y": 58.0, "label": "① 确认选「个体工商户」"},
                    {"x": 94.6, "y": 4.2, "label": "② 点右上角「登录千帆」"},
                ],
                "ui_path": ["打开 zhaoshang.xiaohongshu.com", "选「个体工商户」（单照开2店性价比最高）", "点右上角「登录千帆」"],
                "do_now": ["先用独立手机号养熟小红书号（发几条真实生活笔记）", "个体照上限 2 店与公司(2~3店)几乎一致，无需上有限公司", "若是单人技能/卖闲置，优先看左侧「副业与轻交易」免开千帆店"],
                "pitfall": "刚注册零笔记白号直接申千帆或发搬运图，开店必限流。",
            },
            {
                "step_no": 2,
                "short_title": "千帆登录开店",
                "screenshot": "/assets/opening_portals/xiaohongshu_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://ark.xiaohongshu.com/",
                "click_target": "输入「一主4副」手机号短信登录 → 点红色「登录」（或顶部「我要入驻」）",
                "hotspots": [
                    {"x": 80.0, "y": 42.0, "label": "① 填独立手机号接验证码"},
                    {"x": 79.6, "y": 67.3, "label": "② 点「登录」进千帆入驻"},
                ],
                "ui_path": ["打开 ark.xiaohongshu.com", "输入独立手机号 + 验证码勾选协议", "点红按钮「登录」或顶部「我要入驻」"],
                "do_now": ["记住右上角也可切换扫码登录", "确认手机号归属于对应「一主4副」台账组", "别用老店号重复申超限第 3 店"],
                "pitfall": "同身份证与同执照超过 2 店上限会被千帆风控卡掉。",
            },
            {
                "step_no": 3,
                "short_title": "2步交照审核",
                "screenshot": "/assets/opening_portals/xiaohongshu_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://zhaoshang.xiaohongshu.com/",
                "click_target": "按左下「开店仅需 2 步」提交执照实名，等待 1~3 工作日过审",
                "hotspots": [
                    {"x": 11.0, "y": 80.0, "label": "① 按第 1~2 步传执照等审核"},
                    {"x": 47.0, "y": 84.0, "label": "② 查看新商扶持与0保证金政策"},
                ],
                "ui_path": ["上传个体户营业执照与法人身份证", "扫码人脸完成实名认证", "等待 1~3 工作日审核通过"],
                "do_now": ["点「查询材料」核对类目是否需额外许可证", "规划是否同步买 600 元/年专业号认证", "利用 0 保证金新商政策轻起步"],
                "pitfall": "专业号名称尽量贴合主营视觉定位，勿用乱码店名。",
            },
            {
                "step_no": 4,
                "short_title": "真机家宽隔离",
                "screenshot": "/assets/opening_portals/xiaohongshu_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://ark.xiaohongshu.com/",
                "click_target": "后台绑 1:1 独占家宽窗口 + 手机端固定「一机一卡」",
                "hotspots": [
                    {"x": 68.5, "y": 5.0, "label": "① 后续从千帆固定窗进入管理"},
                ],
                "ui_path": ["网页千帆绑 1:1 独占家宽窗口", "手机端发笔记绑定独立小米/华为真机", "台账存好店铺网址与 Google 密码"],
                "do_now": ["小红书对多号共设备/共 WiFi 极度敏感", "发笔记只在对应的独立真机+流量卡操作", "千万别把多家薯店挤进同条家宽或同一部手机"],
                "pitfall": "切号登多个小红书商家号是最常见「违规限流小黑屋」元凶。",
            },
            {
                "step_no": 5,
                "short_title": "笔记挂品开卖",
                "screenshot": "/assets/opening_portals/xiaohongshu_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://zhaoshang.xiaohongshu.com/",
                "click_target": "千帆上架首品 → 发原图种草笔记挂载商品卡片开卖",
                "hotspots": [
                    {"x": 38.0, "y": 4.0, "label": "① 核对「电商学习中心」笔记挂车规范"},
                ],
                "ui_path": ["千帆上传原创洗净主图商品", "真机发笔记点击「添加商品」挂上商品卡", "及时回复私信与站内下单"],
                "do_now": ["小红书极吃高颜值实拍原图与场景笔记", "站内成交严禁在评论/私信引导加微信跑路", "用行家/商品卡正经在站内收钱最稳"],
                "pitfall": "私信发微信号或引流闲鱼会被直接拦截限流。",
            },
        ],
        "sources": [
            {"source": "小红书千帆商家文档", "summary": "个人1身份证限1家；个体工商户单执照最多开2家；公司执照通常2~3家。"},
            {"source": "小红书社区商家实测", "summary": "支持「出闲置（个人售卖）」免押金约0.6%费率及「行家认证」金V接技能单；千帆重内容拒纯搬运。"},
            {"source": "知乎 / 种草运营问答", "summary": "个人店虽无需执照，但不能满足多店运营及部分数码/服务类目准入，个体户开2店性价比最高。"},
            {"source": "X / 出海与国内增长圈", "summary": "同网络或同设备切多个小红书商家号风险极大，真机一机一卡与指纹窗隔离必备。"},
        ],
        "official_portal_url": "https://zhaoshang.xiaohongshu.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 8,
    },
    {
        "platform_key": "zhuanzhuan",
        "platform_name": "转转",
        "platform_group": "垂直二手电商",
        "logo_file": "/assets/brands/plat_zhuanzhuan.svg",
        "hero_image": "/assets/opening_portals/zhuanzhuan_1.webp",
        "theme_color": "#FF3B30",
        "personal_quota": "1 个个人主号（C2C 自由市场已关停转型；仅保留官方验寄卖/回收）",
        "personal_max_num": 1,
        "individual_quota": "1 张执照 = 1 家商家店铺（市场监管「一照多址」不适用线上多开）",
        "individual_max_num": 1,
        "llc_quota": "主流 1 企 1 店（重度履约与官方验供应链商家单独招商）",
        "llc_max_num": 1,
        "preferred_entity": "individual",
        "entity_strategy_note": "我司二手 3C 与垂直回收业务首选个体工商户入驻转转商家版（支持经营者个人收款与个体税收优惠）；由于一照严格只开 1 店，如需扩店必须匹配对应独立的签约受托个体执照。",
        "rule_change_alert": "一照严格 1 店 & 原个人「自由市场」已关停！2025–2026各地「一照多址」在转转均不能换取多店名额；个人仅走「官方验寄卖 / 省心卖回收」。",
        "rule_before_vs_now": "早期曾有类似闲鱼的自由 C2C 个人市场；如今已彻底关停纯自由市场，全面转型「官方验 C2B2C / 专业持照商家」，按 1 照 1 店严格查重。",
        "prereqs": [
            "准备有效个体工商户（或公司）营业执照，经营范围须含二手数码/电子产品/对应类目",
            "准备法人身份证、对公户或个体经营者银行卡及对应类目保证金预算（几千至数万元视类目）",
            "备好仓管验机实拍流程与 1080p 通电视频留档规范，防止高纠纷扣保证金",
            "绑定独立手机号（一主4副）与 1:1 独占家宽窗口",
        ],
        "fast_steps": [
            "备妥含数码二手范围的个体照与独立手机号",
            "按官方招商通道提交营业执照与承诺函审核",
            "缴对应类目保证金并绑定经营者收款卡",
            "绑 1:1 独占家宽窗口与仓库验机发货地址",
            "发布已过仓管全检实拍的第 1 台 3C 开卖",
        ],
        "side_hustle": {
            "has_feature": "partial",
            "badge": "官方验寄卖（原自由市场已停）",
            "feature_name": "转转「省心卖（上门/邮寄回收）」&「官方验打包寄卖」（⚠️ 原 C2C 自由市场已关停）",
            "license_needed": False,
            "threshold": "过去转转可以像闲鱼那样个人自己挂货卖（自由市场），但现已分阶段关停转型为「平台质检官方验 C2B2C」。个人无需执照只能走「官方上门回收」或「寄给平台质检拍照帮你寄卖（成交收服务费）」",
            "vs_formal_shop": "个人不能像闲鱼一样自由无限发品做无货源或虚拟服务；要稳定自营开店卖 3C 必须办「个体工商户执照」走 B 端商家入驻（且 1 照严格只开 1 店）。",
            "entry_path": [
                "打开转转 App 或微信小程序 → 底部/首页点「卖闲置」（或官网点「快捷回收 / 我现在就要卖」）",
                "想快回血：选「转转回收（省心卖）」估价后工程师上门或顺丰寄检当场打款",
                "想卖更高价：选「打包寄卖 / 官方验寄售」寄去质检中心出报告代挂卖",
            ],
            "tracks": [
                {
                    "title": "转转「省心卖回收 / 官方验寄卖」（免执照个人）",
                    "tag": "原C2C自由市场已关闭 · 由平台质检代卖",
                    "fee_note": "免营业执照；适合真实自用闲置手机/潮玩/3C，不适合虚拟/多品搬运",
                    "steps": [
                        "转转 App / 微信小程序点「卖闲置」（官网点「快捷回收 / 我现在就要卖」）",
                        "勾选型号与成色拿 AI 预估价",
                        "选「上门检测打款」或「寄去平台出367道官方验报告挂牌代售」",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "认清自由市场已停",
                "screenshot": "/assets/opening_portals/zhuanzhuan_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.zhuanzhuan.com/",
                "click_target": "看准转转「官方验」定位：个人走「快捷回收」；长期开店必须持照走商家入驻",
                "hotspots": [
                    {"x": 35.5, "y": 5.0, "label": "① 个人闲置点「快捷回收」"},
                    {"x": 64.5, "y": 5.0, "label": "② 合作通道与线下合作"},
                ],
                "ui_path": ["打开 www.zhuanzhuan.com", "区分个人回收 vs 持照B端商家", "个体商家先在官网/App联系招商获取工作台链接"],
                "do_now": ["先在台账核对执照经营范围含「二手电子/数码」", "明确转转只吃「1 张执照 = 1 家商家店」", "一照多址的个体户不能在转转拆出第二家店"],
                "pitfall": "千万别按老攻略找「个人自由市场直发链接」，该功能已被官方验代替。",
            },
            {
                "step_no": 2,
                "short_title": "选个人卖或商家",
                "screenshot": "/assets/opening_portals/zhuanzhuan_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.zhuanzhuan.com/",
                "click_target": "个人单品点「我现在就要卖」估价；B端入驻进转转商家工作台传照",
                "hotspots": [
                    {"x": 50.8, "y": 34.8, "label": "① 个人闲置点「我现在就要卖」"},
                    {"x": 91.0, "y": 89.0, "label": "② 右下扫码进 App 商家/寄卖口"},
                ],
                "ui_path": ["个人回收点「我现在就要卖」", "B端商家从官网客服拿「转转商家后台」链接", "上传个体执照+法人证件审核"],
                "do_now": ["B端入驻切勿轻信百度野鸡广告，认准官网客服给的链接", "备好经营者个人卡或对公户收款", "确认所选类目保证金预算（数千至数万不等）"],
                "pitfall": "误入第三方代理钓鱼链接极易泄露营业执照与手机号。",
            },
            {
                "step_no": 3,
                "short_title": "缴保验质检",
                "screenshot": "/assets/opening_portals/zhuanzhuan_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://www.zhuanzhuan.com/",
                "click_target": "B端入驻过审后缴存类目保证金，接入仓管 1080p 通电验机单",
                "hotspots": [
                    {"x": 50.8, "y": 34.8, "label": "① 对照官方验标准过审"},
                ],
                "ui_path": ["缴纳对应类目店铺保证金", "绑定收款结算户", "打通仓管质检实拍标准"],
                "do_now": ["转转对成色描述与拆修排查极其苛刻", "发货前必录 1080p 通电全检视频存台账", "如实标明屏幕/主板/电池暗病避免扣保证金"],
                "pitfall": "转转退货/质检不一致会扣保证金并迅速限流。",
            },
            {
                "step_no": 4,
                "short_title": "1:1 家宽隔离",
                "screenshot": "/assets/opening_portals/zhuanzhuan_1.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://www.zhuanzhuan.com/",
                "click_target": "台账绑定「1 条家宽 = 1 浏览器窗口」+「一主4副」手机号",
                "hotspots": [
                    {"x": 35.5, "y": 5.0, "label": "① 固定在专窗操作商家后台"},
                ],
                "ui_path": ["锁定在独占家宽浏览器窗口", "配置仓库真实顺丰发货面单地址", "存入台账密码库 Google 验证"],
                "do_now": ["多本委托客户执照扩店务必各配独立手机号与专窗", "不可两家转转店共用同一静态 IP", "发货面单由仓管工位机扫码枪出单"],
                "pitfall": "多个转转账号用同一部手机/同一 WiFi 登录会触发关联封号。",
            },
            {
                "step_no": 5,
                "short_title": "实拍上3C开卖",
                "screenshot": "/assets/opening_portals/zhuanzhuan_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.zhuanzhuan.com/",
                "click_target": "上架已过仓管全检的二手 3C/数码（含实拍图与 IMEI），开卖",
                "hotspots": [
                    {"x": 50.8, "y": 34.8, "label": "① 挂出首台带验机实拍的商品"},
                ],
                "ui_path": ["商家后台选二手数码类目发品", "传仓管干净实拍图+成色报告", "开卖后按官方验要求及时打包发出"],
                "do_now": ["手机/显卡/扫地机等高单价优先附保修卡规范", "售后遵循协商一致防恶意投诉", "每卖完一台同步减扣台账库存"],
                "pitfall": "严禁拿未通电未验机的统货直接挂到转转高质检类目。",
            },
        ],
        "sources": [
            {"source": "转转商家入驻规则", "summary": "已分阶段关闭纯自由C2C市场转官验体系，B端商家执行一照一店严格绑定审核。"},
            {"source": "知乎二手3C卖家论坛", "summary": "转转极其看重质检一致性与发货时效，客诉/退货率高会迅速扣保证金并限流。"},
            {"source": "小红书个体户实测", "summary": "线下办个「一照多址」个体照并不能在转转开两家店，必须独立新主体与新手机号。"},
            {"source": "X / 二手交易观察", "summary": "个人号大批挂二手手机数码会被限制并引导走官方寄卖/回收，合规走个体户入驻更稳。"},
        ],
        "official_portal_url": "https://www.zhuanzhuan.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 9,
    },
    {
        "platform_key": "xianyu",
        "platform_name": "闲鱼 / 鱼小铺",
        "platform_group": "C2C / 轻商家阵地",
        "logo_file": "/assets/brands/plat_xianyu.svg",
        "hero_image": "/assets/opening_portals/xianyu_1.webp",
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
            "备齐客户个体照、企业支付宝与一主4副手机号",
            "打开 www.goofish.com 扫码登录或「发闲置」起号",
            "进闲鱼 App「我的」→ 达标免费开通「鱼小铺」或企业认证",
            "死守「1 家宽 = 1 浏览器窗口」绑定专窗与 Google 密码",
            "按主营项目洗图 AI 生成文案发布第 1 个宝贝开卖",
        ],
        "side_hustle": {
            "has_feature": "full",
            "badge": "发闲置 + 闲鱼简历（技能集市）",
            "feature_name": "闲鱼「发闲置（1证3号免照起步）」+「闲鱼简历/简历集市（技能副业）」+「免费鱼小铺」",
            "license_needed": False,
            "threshold": "全国副业发源地！1 张身份证可开最多 3 个个人闲鱼号：直接点「发闲置」挂实物、卡券或填写「闲鱼简历」接 AI/设计/CAD/排障技术单；芝麻分≥600+闲气值达标会在 App「我的」自动出现免费「开通鱼小铺」（上限扩到300+件）；⚠️ 超在售30件/年销10万须亮个体照",
            "vs_formal_shop": "个人副业零成本最顺手；一旦做成团队矩阵（多店高频发品/代付/3C流水大），必须在「企业鱼小铺/个体照」基础上配 1:1 独占家宽窗口防止封号限流。",
            "entry_path": [
                "电脑网页版发品：打开 www.goofish.com 点右侧「发闲置」或右上角「登录」扫码",
                "技能接单：闲鱼 App 首页/搜「闲鱼简历」填写技能、空闲时间挂入「简历集市」",
                "升级鱼小铺：App 右下「我的」→ 看邀请横幅点「立即开通」填店名（禁买付费强开）",
            ],
            "tracks": [
                {
                    "title": "个人「发闲置」&「闲鱼简历」（技能/副业集市）",
                    "tag": "1身份证最多3号 · 0成本直发",
                    "fee_note": "在售≤30件、年交易≤10万/104笔内按普通个人闲置；超限收基础服务费并须亮照",
                    "steps": [
                        "网页 www.goofish.com 点最右「发闲置」或 App 底部「+卖闲置」",
                        "技能/代做类目进 App 搜「闲鱼简历」填技能标签并发布服务宝贝",
                        "支持电脑「闲管家/千牛协作」但死守 1 家宽 = 1 窗口",
                    ],
                },
                {
                    "title": "免费升级「鱼小铺」（系统定向邀请制）",
                    "tag": "商品上限扩至300+件 · 分组与看板",
                    "fee_note": "需双实名 + 芝麻分≥600 + 闲气值≥80 + 无纠纷违规，App【我的】自出入口",
                    "steps": [
                        "先用真实闲置保持日活、95%+好评率与高回复率",
                        "打开闲鱼 App 右下「我的」等待出现「鱼小铺」邀请卡片",
                        "点「立即开通」→ 填店铺名与主营类目提交即可（切勿花钱找人强开）",
                    ],
                },
            ],
        },
        "visual_steps": [
            {
                "step_no": 1,
                "short_title": "开企支定专窗",
                "screenshot": "/assets/opening_portals/xianyu_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.goofish.com/",
                "click_target": "先锁定「1 家宽 = 1 浏览器窗口」，打开 goofish.com 点右上「登录」或最右「发闲置」",
                "hotspots": [
                    {"x": 81.7, "y": 6.1, "label": "① 点右上角「登录」"},
                    {"x": 97.4, "y": 30.0, "label": "② 或直接点右侧「发闲置」"},
                ],
                "ui_path": ["在 1:1 独占家宽浏览器窗打开 goofish.com", "点右上角「登录」", "备齐个体照+企业支付宝+一主4副手机卡"],
                "do_now": ["⚠️ 绝对废止「1宽带给3闲鱼共用」！1 条家宽只绑 1 个窗口", "同一个窗口可混放 1 淘宝+1 小红书+1 闲鱼，严禁双闲鱼", "用「一主4副只充主号」绑死独立手机号与支付宝"],
                "pitfall": "只要两条闲鱼窗口共用同 1 条静态家宽，风控关联必限流降权！",
            },
            {
                "step_no": 2,
                "short_title": "闲鱼APP扫码",
                "screenshot": "/assets/opening_portals/xianyu_2.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.goofish.com/",
                "click_target": "用对应独立真机的闲鱼 App 扫右侧二维码「手机扫码安全登录」（或短信登录）",
                "hotspots": [
                    {"x": 70.0, "y": 52.0, "label": "① 用独立闲鱼 App 扫码登录"},
                    {"x": 36.6, "y": 68.4, "label": "② 或点黄色「登录」短信验证"},
                ],
                "ui_path": ["手机打开独立闲鱼 App 左上角扫一扫", "扫右侧二维码登录网页版", "勾选协议确认"],
                "do_now": ["业务员工作手机配小米 12 Pro", "群控专机用华为 Mate 40 且一机一账号隔离", "登录密码与 TOTP 同步进台账 Google 密码库"],
                "pitfall": "刚注册白号别一上来猛改价格/猛上架，先自然浏览 2 天。",
            },
            {
                "step_no": 3,
                "short_title": "升企业鱼小铺",
                "screenshot": "/assets/opening_portals/xianyu_2.webp",
                "screenshot_kind": "official_plus_path",
                "portal_url": "https://www.goofish.com/",
                "click_target": "在闲鱼 App「我的」查「鱼小铺 / 专业卖家」完成个体户营业执照认证",
                "hotspots": [
                    {"x": 70.0, "y": 52.0, "label": "① 手机端【我的】里点立即开通鱼小铺"},
                ],
                "ui_path": ["打开闲鱼 App 点右下「我的」", "看「鱼小铺」入口或商家认证", "绑上个体工商户营业执照与企业支付宝"],
                "do_now": ["1 个企业支付宝主体通常认证 1 个核心商家", "多开矩阵靠另外的委托客户个体户营业执照", "在售超 30 件或年交易超 10 万一定要亮照"],
                "pitfall": "市场上花钱「强开鱼小铺」多为盗绑/假互拍，100% 触发封号。",
            },
            {
                "step_no": 4,
                "short_title": "查技能与卡券",
                "screenshot": "/assets/opening_portals/xianyu_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.goofish.com/",
                "click_target": "按主营选左侧「技能 / 卡券 / 潮玩」或「手机 / 数码」大类对位",
                "hotspots": [
                    {"x": 19.0, "y": 28.5, "label": "① 技能/卡券大类（或上方手机数码）"},
                    {"x": 97.4, "y": 30.0, "label": "② 点击「发闲置」填商品"},
                ],
                "ui_path": ["对照我司「店铺大全」主营大类", "选定实物 3C / 卡券电影票 / AI与CAD技能", "技能类可同步挂「闲鱼简历」双曝光"],
                "do_now": ["按店铺大全选定单一垂直封面主营（忌杂货铺）", "餐饮代付（点都德/绿茶）与电影卡券分开建店", "复杂 AI/CAD 类开启赛马槽（主用+备选A/B）"],
                "pitfall": "一家店既卖二手显示器又卖餐饮券又卖刷机，权重一定崩盘。",
            },
            {
                "step_no": 5,
                "short_title": "洗图AI上架卖",
                "screenshot": "/assets/opening_portals/xianyu_1.webp",
                "screenshot_kind": "official_web",
                "portal_url": "https://www.goofish.com/",
                "click_target": "点最右「发闲置」上传洗过防重图的实拍/AI文案，当天开卖",
                "hotspots": [
                    {"x": 97.4, "y": 30.0, "label": "① 点这里「发闲置」当日挂网"},
                ],
                "ui_path": ["点最右「发闲置」进发品框", "上传已洗净像素图的实物/服务海报图", "AI 生成痛点大白话文案当天挂网接单"],
                "do_now": ["客服成交前发实拍+保修卡，防鱼力值误关单", "协商退款优先引导「我不想要了」保账号健康", "采购在闲鱼捡漏须严守频率围栏（只慢不快）"],
                "pitfall": "没洗图直接搬同行主图不仅没曝光，还可能吃盗图投诉扣鱼力值。",
            },
        ],
        "sources": [
            {"source": "闲鱼平台经营者规范", "summary": "在售超30件/年成交超104笔或10万元认定为经营性卖家，需持营业执照亮照经营。"},
            {"source": "知乎 / 闲管家矩阵实录", "summary": "支持「发闲置」与「闲鱼简历（技能集市）」双轨副业；企业认证/专业鱼小铺1企支对应1核心主体，多店需多照。"},
            {"source": "小红书闲鱼防关联帖", "summary": "1条宽带绝对不能同时跑多个闲鱼窗口；同窗口仅能混跑淘宝+小红书+闲鱼不同平台各1店。"},
            {"source": "X / 社交与套利圈实测", "summary": "芝麻分≥550~600且高好评可自然养出免费鱼小铺邀请，切勿花钱找第三方强开触发封号。"},
        ],
        "official_portal_url": "https://www.goofish.com",
        "last_verified_at": "2026-11-30",
        "sort_order": 10,
    },
]


def parse_video_embed_url(channel: str, raw_url: str) -> str:
    """将 Bilibili BV 链接或 YouTube 视频链接转换为可内嵌播放的 iframe URL；抖音等外跳返回空串。"""
    u = (raw_url or "").strip()
    ch = (channel or "").strip().lower()
    if ch == "bilibili":
        m = re.search(r"(BV[0-9A-Za-z]+)", u)
        if m:
            return f"https://player.bilibili.com/player.html?bvid={m.group(1)}&page=1&high_quality=1&autoplay=0"
    elif ch == "youtube":
        parsed = urllib.parse.urlparse(u)
        vid = ""
        if "youtu.be" in parsed.netloc:
            vid = parsed.path.strip("/").split("/")[0]
        elif "/embed/" in parsed.path:
            vid = parsed.path.split("/embed/")[-1].split("/")[0]
        elif "/shorts/" in parsed.path:
            vid = parsed.path.split("/shorts/")[-1].split("/")[0]
        else:
            qs = urllib.parse.parse_qs(parsed.query)
            vid = (qs.get("v") or [""])[0]
        if vid:
            return f"https://www.youtube.com/embed/{vid}"
    return ""


def _v_bili(vid: str, bvid: str, title: str, author: str, duration: str, scope: str) -> dict:
    raw = f"https://www.bilibili.com/video/{bvid}/"
    return {
        "id": vid,
        "channel": "bilibili",
        "title": title,
        "author": author,
        "duration": duration,
        "raw_url": raw,
        "embed_url": parse_video_embed_url("bilibili", raw),
        "scope": scope,
        "review_status": "unreviewed",
        "verify_record": "2026-11-30 公开收录 · 待业务主管核验",
    }


def _v_yt(vid: str, yt_id: str, title: str, author: str, scope: str) -> dict:
    raw = f"https://www.youtube.com/watch?v={yt_id}"
    return {
        "id": vid,
        "channel": "youtube",
        "title": title,
        "author": author,
        "duration": "YouTube",
        "raw_url": raw,
        "embed_url": parse_video_embed_url("youtube", raw),
        "scope": scope,
        "review_status": "unreviewed",
        "verify_record": "2026-11-30 公开收录 · 待业务主管核验",
    }


def _v_dy(vid: str, raw_url: str, title: str, author: str, scope: str) -> dict:
    return {
        "id": vid,
        "channel": "douyin",
        "title": title,
        "author": author,
        "duration": "抖音外跳",
        "raw_url": raw_url,
        "embed_url": "",
        "scope": scope,
        "review_status": "unreviewed",
        "verify_record": "2026-11-30 公开收录 · 跳出第三方播放前显式警示",
    }


PLATFORM_VIDEO_LINK_CATALOG = {
    "wechat_shop": {
        "official_links": [
            {"label": "微信小店官方扫码开店直链", "url": "https://store.weixin.qq.com/", "kind": "portal", "scope": "官网超管扫码入驻"},
            {"label": "官方成长中心（小店百科入驻视频）", "url": "https://store.weixin.qq.com/chengzhang/home", "kind": "official_video", "scope": "微信小店官方新手视频课"},
            {"label": "官方规则与入驻 Wiki 文档", "url": "https://store.weixin.qq.com/chengzhang/webdoc/wiki", "kind": "official_guide", "scope": "资质类目与保证金官方口径"},
        ],
        "tutorial_videos": [
            _v_bili("wx-b1", "BV1mzf8B5Erp", "微信小店 2026 新手开店操作指南（个体户入驻实操）", "UP主：奶爸小店运营", "09:44", "个体户营业执照开微信小店全流程"),
            _v_bili("wx-b2", "BV1N87Z6SExv", "微信小店新手开店三个步骤（2026 最新学习教程）", "UP主：陈奶爸V", "04:16", "微信小店3步开店速览"),
            _v_bili("wx-b3", "BV1pVh1zFEY1", "开通微信小店很简单，只需要这两样东西（手机端直办速览）", "UP主：电商小亮", "01:21", "手机微信内准备材料直接开通"),
            _v_yt("wx-y1", "shoLkv65PB4", "微信小店入驻全流程详解：注册、后台功能、上架与视频号关联", "创业都知道", "注册至视频号挂载完整演示"),
            _v_dy("wx-d1", "https://www.douyin.com/search/%E5%BE%AE%E4%BF%A1%E5%B0%8F%E5%BA%97%E5%BC%80%E5%BA%97%E6%95%99%E7%A8%8B?type=video", "抖音 · 微信小店个体户开店与实名养号避坑合集", "抖音电商创作者", "实名微信号+个体照实操视频"),
        ],
    },
    "taobao": {
        "official_links": [
            {"label": "淘宝官方 0 元开店直链", "url": "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm", "kind": "portal", "scope": "个体工商户/个人 0 元开店入口"},
            {"label": "千牛卖家工作台官方登录", "url": "https://sell.taobao.com/", "kind": "official_guide", "scope": "店铺装修与发布首款宝贝"},
        ],
        "tutorial_videos": [
            _v_bili("tb-b1", "BV1EskkBsEoY", "最新版淘宝新手开店从 0 到 1 保姆级教程", "UP主：丰淼服务有限公司", "合集长课", "支付宝认证到千牛开店实操"),
            _v_bili("tb-b2", "BV12eUNBLEM8", "淘宝开店实战课：申请店铺不踩坑与宝贝发布", "UP主：bili_354666", "实战课", "开店防坑与初始店铺设置"),
            _v_yt("tb-y1", "3tHQUo2onTs", "淘宝开店教程新手入门开网店流程步骤实操", "淘宝开店教程", "基础注册到商品上架步骤"),
            _v_dy("tb-d1", "https://www.douyin.com/video/7412077504548113727", "抖音 · 淘宝开店具体流程与千牛后台操作演示", "抖音创作者", "手机/PC 同步开淘宝实操"),
        ],
    },
    "tmall": {
        "official_links": [
            {"label": "天猫官方招商入驻首页与标准", "url": "https://zhaoshang.tmall.com/", "kind": "portal", "scope": "有限公司+商标入驻（01~04全流程）"},
        ],
        "tutorial_videos": [
            _v_bili("tm-b1", "BV12vtMeFE7B", "新版开天猫店需要什么条件？入驻材料与流程详解", "UP主：潘老师讲淘宝", "07:32", "有限公司+R/TM标入驻条件拆解"),
            _v_bili("tm-b2", "BV1VKSbYKEyY", "天猫品牌类目旗舰店入驻方式与审核注意事项", "UP主：派达电商", "00:55", "旗舰店/专卖店/专营店区分"),
            _v_yt("tm-y1", "_4HGFVjNCSY", "天猫入驻流程图与品牌评估审核指引", "爱店家", "品牌资质链路与审图要点"),
            _v_dy("tm-d1", "https://www.douyin.com/search/%E5%A4%A9%E7%8C%AB%E5%85%A5%E9%A9%BB%E6%B5%81%E7%A8%8B%E6%95%99%E7%A8%8B?type=video", "抖音 · 天猫旗舰店入驻流程与保证金实拍讲解", "抖音电商创作者", "企业资质与保证金实操"),
        ],
    },
    "jd": {
        "official_links": [
            {"label": "京东招商 0 元入驻直链", "url": "https://zhaoshang.jd.com/", "kind": "portal", "scope": "个人/个体京小店与企业POP总入口"},
            {"label": "官方 5 步开店视频介绍页", "url": "https://lai-pop.jd.com/lainew/openStoreFlow", "kind": "official_video", "scope": "京东官方开店介绍视频与分步指南"},
            {"label": "京东商家学习中心", "url": "https://learn-jdm.jd.com/knowledge/xue", "kind": "official_guide", "scope": "京麦后台操作与规则课程"},
        ],
        "tutorial_videos": [
            _v_bili("jd-b1", "BV1as4y1d7Am", "【京东开店】京东开店与后台运营全套实操课程", "UP主：实战王网络科技", "合集全课", "京东入驻到京麦工作台演示"),
            _v_bili("jd-b2", "BV1rG3kzeE37", "不要乱开京东店铺，手机+京麦入驻核心流程提示", "UP主：汤圆电商", "00:12", "避坑选京东小店入驻路径"),
            _v_yt("jd-y1", "lM_2Tlyxsm4", "京东 C 店 / 京小店开店与商品上货数量指南", "山林小胖哥", "自然人/个体京小店上货限额"),
            _v_dy("jd-d1", "https://www.douyin.com/search/%E4%BA%AC%E4%B8%9C%E5%B0%8F%E5%BA%97%E5%BC%80%E5%BA%97%E6%95%99%E7%A8%8B?type=video", "抖音 · 京小店个体户开店与人脸核验实操合集", "抖音电商创作者", "京小店 5 分钟极速入驻视频"),
        ],
    },
    "pinduoduo": {
        "official_links": [
            {"label": "拼多多境内商家 0 元入驻直链", "url": "https://ims.pinduoduo.com/", "kind": "portal", "scope": "手机号免押先入驻入口"},
            {"label": "拼多多商家后台登录页", "url": "https://mms.pinduoduo.com/", "kind": "official_guide", "scope": "店铺管理、发品与多多视频绑定"},
        ],
        "tutorial_videos": [
            _v_bili("pdd-b1", "BV1iV4vzyE68", "2025 拼多多开店与新手起店 50 集保姆级教程", "UP主：电商教程合集", "合集全课", "个人/个体入驻到防同质选品"),
            _v_yt("pdd-y1", "1HPQ-TCZeWM", "拼多多运营第 1 节：平台开店及店铺基本信息完善", "拼多多老兵", "后台基本信息设置与资质提交"),
            _v_dy("pdd-d1", "https://www.douyin.com/shipin/7266241487237695544", "抖音 · 拼多多新手开店与入驻实操视频", "抖音创作者", "拼多多 0 元入驻实操步骤"),
            _v_dy("pdd-d2", "https://www.douyin.com/zhuanti/7211024050192418831", "抖音 · 拼多多开店与防关联专题视频", "抖音专题", "个人/个体合并限额与防同质"),
        ],
    },
    "douyin": {
        "official_links": [
            {"label": "抖店官方 0 元开店直链", "url": "https://fxg.jinritemai.com/", "kind": "portal", "scope": "个体工商户 1 主 + 2 分入驻入口"},
            {"label": "抖音电商学习中心（官方课程）", "url": "https://school.jinritemai.com/doudian/web/home", "kind": "official_video", "scope": "官方开店规则与商品卡视频课"},
            {"label": "抖店官方入驻材料问答", "url": "https://fxg.jinritemai.com/h5/ask/3a1bb378a5fd1b98", "kind": "official_guide", "scope": "个体户四要素与类目报白指引"},
        ],
        "tutorial_videos": [
            _v_bili("dy-b1", "BV1664MzGEAd", "【2025 最新抖音小店】抖店全过程保姆级实操教学", "UP主：抖店观察员", "60:31", "个体户入驻、0保证金试运营与商品卡"),
            _v_yt("dy-y1", "sJ11_2RWLQI", "抖店运营起店全流程实战课（选品与商品卡自然流）", "米豆学社", "抖店注册后商品卡起量思路"),
            _v_dy("dy-d1", "https://www.douyin.com/shipin/7264058665912272950", "抖音 · 个人/个体 0 元开抖音小店实操视频", "抖音创作者", "个体户营业执照入驻操作"),
            _v_dy("dy-d2", "https://www.douyin.com/zhuanti/7211321383878658104", "抖音 · 抖店开店教程与橱窗挂载专题", "抖音专题", "达人 0 粉橱窗与抖店入驻合集"),
        ],
    },
    "kuaishou": {
        "official_links": [
            {"label": "快手小店官方 0 元开店直链", "url": "https://www.kwaixiaodian.com/", "kind": "portal", "scope": "个体工商户/个人小店开店页"},
            {"label": "快手电商学习中心", "url": "https://edu.kwaixiaodian.com/bbs/web/home/recommend", "kind": "official_video", "scope": "官方入驻教程与快分销指导"},
            {"label": "快手小店入驻与资质知识库", "url": "https://university.kwaixiaodian.com/kwaishop/knowledge/1451", "kind": "official_guide", "scope": "一号一店主体资质明细"},
        ],
        "tutorial_videos": [
            _v_bili("ks-b1", "BV1N924YyEvD", "快手小店开店流程视频实操讲解全过程", "UP主：张导chck5566", "01:54", "网页端扫码开通与资质填报"),
            _v_bili("ks-b2", "BV1aHTuzyENh", "快手小店新手入门开店具体步骤拆解", "UP主：冰雪日记88", "00:51", "店主登录与个人/个体区别"),
            _v_yt("ks-y1", "PbGs1Hy7o8Y", "2025 全新快手小店上手与爆款起店技巧", "创业都知道", "快手小店开通与快分销挂车"),
            _v_dy("ks-d1", "https://www.douyin.com/search/%E5%BF%AB%E6%89%8B%E5%B0%8F%E5%BA%97%E5%BC%80%E5%BA%97%E6%95%99%E7%A8%8B?type=video", "抖音 · 快手小店个体户开店与达人带货合集", "抖音电商创作者", "快手小店开通与小黄车绑定"),
        ],
    },
    "xiaohongshu": {
        "official_links": [
            {"label": "小红书新商招募 2 步开店直链", "url": "https://zhaoshang.xiaohongshu.com/", "kind": "portal", "scope": "个体工商户 0 保证金起店入口"},
            {"label": "小红书电商学习中心", "url": "https://school.xiaohongshu.com/", "kind": "official_video", "scope": "官方千帆开店、专业号与笔记挂车课"},
            {"label": "小红书千帆商家后台直链", "url": "https://ark.xiaohongshu.com/", "kind": "official_guide", "scope": "个体/企业店铺发布与管理"},
        ],
        "tutorial_videos": [
            _v_bili("xhs-b1", "BV1bEPnzvEJJ", "小红书开店教程：2026 小红书开店到千帆运营全流程指南", "UP主：无货源开店6", "合集长课", "个人/个体入驻与笔记挂商品卡"),
            _v_bili("xhs-b2", "BV1nnpNz9Ehg", "小红书千帆商家后台新手快速实操", "UP主：路阳轻创业", "00:38", "千帆登录与店铺基础操作"),
            _v_yt("xhs-y1", "d6aSrMzkzZA", "0 粉丝个人开店到小红书店铺开店带货全流程教程", "小鱼创业笔记", "个人轻售卖/千帆开店全流程"),
            _v_dy("xhs-d1", "https://www.douyin.com/search/%E5%B0%8F%E7%BA%A2%E4%B9%A6%E5%BC%80%E5%BA%97%E5%87%BA%E9%97%B2%E7%BD%AE%E8%A1%8C%E5%AE%B6%E6%95%99%E7%A8%8B?type=video", "抖音 · 小红书开店 / 出闲置（个人售卖）/ 行家认证实操", "抖音创作者", "站内个人出闲置与金V行家认证"),
        ],
    },
    "zhuanzhuan": {
        "official_links": [
            {"label": "转转官方主页与快捷回收/合作", "url": "https://www.zhuanzhuan.com/", "kind": "portal", "scope": "省心卖回收与 B端官方验商家联系口"},
        ],
        "tutorial_videos": [
            _v_bili("zz-b1", "BV1QYXzYME6g", "转转自由市场转型变化与验机避坑实测", "UP主：大嘴淘机王", "00:38", "自由市场关停后与官方验对比"),
            _v_bili("zz-b2", "BV1wV4y1T7hY", "转转二手闲置售卖流程与防骗注意事项", "UP主：高桥媛子", "01:33", "个人寄卖实操与验货留档"),
            _v_yt("zz-y1", "Dj0fkoK_q8M", "二手电商对决：转转官方验 C2B2C 体系解析", "马前卒", "理解转转重质检模式与一照一店"),
            _v_dy("zz-d1", "https://www.douyin.com/search/%E8%BD%AC%E8%BD%AC%E5%95%86%E5%AE%B6%E5%85%A5%E9%A9%BB%E5%BC%80%E5%BA%97%E6%95%99%E7%A8%8B?type=video", "抖音 · 转转商家入驻与官方验寄卖操作合集", "抖音创作者", "3C二手商家入驻与寄卖实操"),
        ],
    },
    "xianyu": {
        "official_links": [
            {"label": "闲鱼官方网页版登录与发闲置", "url": "https://www.goofish.com/", "kind": "portal", "scope": "网页扫码发闲置与技能类目查看"},
        ],
        "tutorial_videos": [
            _v_bili("xy-b1", "BV1Qb8yzKERs", "如何快速开通闲鱼店铺 / 鱼小铺入门实操", "UP主：小秦地盘889", "01:42", "鱼小铺开通门槛与基础发品"),
            _v_bili("xy-b2", "BV1axexzcErh", "新手做闲鱼手机开通鱼小铺的方法有哪些？", "UP主：闲鱼运营优化师", "07:24", "手机闲鱼App内开通鱼小铺流程"),
            _v_bili("xy-b3", "BV1Q3q8YqET1", "闲鱼管家 0 成本开通鱼小铺提高曝光实操", "UP主：小郑ZK156666", "53:13", "多商品上架、防关联与鱼小铺养号"),
            _v_yt("xy-y1", "UZepLQldoxU", "闲鱼秘籍：详细全面的鱼小铺开通方法操作指南", "無名分享", "App【我的】自助触发鱼小铺邀请"),
            _v_yt("xy-y2", "y6O46IFQhXU", "闲鱼免费开通鱼小铺步骤与新手防骗拆解", "Venor Kearm", "避开付费代开骗局自助养出权限"),
            _v_dy("xy-d1", "https://www.douyin.com/search/%E9%97%B2%E9%B1%BC%E9%B1%BC%E5%B0%8F%E9%93%BA%E5%BC%80%E9%80%9A%E6%95%99%E7%A8%8B?type=video", "抖音 · 闲鱼鱼小铺开通与闲鱼简历接单实操合集", "抖音创作者", "个体企支鱼小铺与1:1家宽风控"),
        ],
    },
}

for _guide in DEFAULT_PLATFORM_GUIDES:
    _extra = PLATFORM_VIDEO_LINK_CATALOG.get(_guide["platform_key"], {})
    _guide["official_links"] = _extra.get("official_links", [])
    _guide["tutorial_videos"] = _extra.get("tutorial_videos", [])
    _guide["mobile_guide"] = MOBILE_OPENING_GUIDES.get(_guide["platform_key"], {})


def ensure_opening_center_seeded(conn: sqlite3.Connection) -> None:
    conn.executescript(OPENING_CENTER_DDL)
    cols = {r[1] for r in conn.execute("PRAGMA table_info(platform_opening_guides)").fetchall()}
    for col_name, ddl_def in (
        ("hero_image", "TEXT NOT NULL DEFAULT ''"),
        ("side_hustle_json", "TEXT NOT NULL DEFAULT '{}'"),
        ("visual_steps_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("official_links_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("tutorial_videos_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("mobile_guide_json", "TEXT NOT NULL DEFAULT '{}'"),
    ):
        if col_name not in cols:
            conn.execute(f"ALTER TABLE platform_opening_guides ADD COLUMN {col_name} {ddl_def}")

    existing_rows = {
        r["platform_key"]: dict(r)
        for r in conn.execute("SELECT * FROM platform_opening_guides").fetchall()
    }
    for g in DEFAULT_PLATFORM_GUIDES:
        pkey = g["platform_key"]
        if pkey not in existing_rows:
            conn.execute(
                """INSERT INTO platform_opening_guides (
                    platform_key, platform_name, platform_group, logo_file, theme_color,
                    personal_quota, personal_max_num, individual_quota, individual_max_num,
                    llc_quota, llc_max_num, preferred_entity, entity_strategy_note,
                    rule_change_alert, rule_before_vs_now, prereqs_json, fast_steps_json,
                    sources_json, official_portal_url, hero_image, side_hustle_json,
                    visual_steps_json, official_links_json, tutorial_videos_json, mobile_guide_json,
                    last_verified_at, sort_order
                ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (
                    g["platform_key"], g["platform_name"], g["platform_group"], g["logo_file"], g["theme_color"],
                    g["personal_quota"], g["personal_max_num"], g["individual_quota"], g["individual_max_num"],
                    g["llc_quota"], g["llc_max_num"], g["preferred_entity"], g["entity_strategy_note"],
                    g["rule_change_alert"], g["rule_before_vs_now"],
                    json.dumps(g["prereqs"], ensure_ascii=False),
                    json.dumps(g["fast_steps"], ensure_ascii=False),
                    json.dumps(g["sources"], ensure_ascii=False),
                    g["official_portal_url"],
                    g["hero_image"],
                    json.dumps(g["side_hustle"], ensure_ascii=False),
                    json.dumps(g["visual_steps"], ensure_ascii=False),
                    json.dumps(g["official_links"], ensure_ascii=False),
                    json.dumps(g["tutorial_videos"], ensure_ascii=False),
                    json.dumps(g["mobile_guide"], ensure_ascii=False),
                    g["last_verified_at"], g["sort_order"],
                ),
            )
        else:
            cur = existing_rows[pkey]
            updates = []
            vals = []
            if not (cur.get("hero_image") or "").strip():
                updates.append("hero_image = ?")
                vals.append(g["hero_image"])
            if (cur.get("side_hustle_json") or "").strip() in ("", "{}"):
                updates.append("side_hustle_json = ?")
                vals.append(json.dumps(g["side_hustle"], ensure_ascii=False))
            if (cur.get("visual_steps_json") or "").strip() in ("", "[]"):
                updates.append("visual_steps_json = ?")
                vals.append(json.dumps(g["visual_steps"], ensure_ascii=False))
            if (cur.get("official_links_json") or "").strip() in ("", "[]"):
                updates.append("official_links_json = ?")
                vals.append(json.dumps(g["official_links"], ensure_ascii=False))
            if (cur.get("tutorial_videos_json") or "").strip() in ("", "[]"):
                updates.append("tutorial_videos_json = ?")
                vals.append(json.dumps(g["tutorial_videos"], ensure_ascii=False))
            if (cur.get("mobile_guide_json") or "").strip() in ("", "{}"):
                updates.append("mobile_guide_json = ?")
                vals.append(json.dumps(g["mobile_guide"], ensure_ascii=False))
            # 清理旧版 fast_steps 前缀并修正淘宝官方落地页链接
            if pkey == "taobao" and "myseller.taobao.com" in (cur.get("official_portal_url") or ""):
                updates.append("official_portal_url = ?")
                vals.append(g["official_portal_url"])
            old_steps = json.loads(cur.get("fast_steps_json") or "[]")
            if old_steps and isinstance(old_steps[0], str) and old_steps[0].startswith("1. "):
                updates.append("fast_steps_json = ?")
                vals.append(json.dumps(g["fast_steps"], ensure_ascii=False))
            if updates:
                vals.append(pkey)
                conn.execute(f"UPDATE platform_opening_guides SET {', '.join(updates)} WHERE platform_key = ?", vals)

    t_cols = {r[1] for r in conn.execute("PRAGMA table_info(platform_opening_tasks)").fetchall()}
    for col_name, ddl_def in (
        ("phone_device_id", "TEXT NOT NULL DEFAULT ''"),
        ("reg_date", "TEXT NOT NULL DEFAULT ''"),
    ):
        if col_name not in t_cols:
            conn.execute(f"ALTER TABLE platform_opening_tasks ADD COLUMN {col_name} {ddl_def}")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_opening_tasks_daily_pace ON platform_opening_tasks(platform_key, reg_date, phone_device_id, legal_person_id)"
    )

    two_days_ago = conn.execute("SELECT date('now', 'localtime', '-2 days')").fetchone()[0]
    task_cnt = conn.execute("SELECT COUNT(*) FROM platform_opening_tasks").fetchone()[0]
    if task_cnt == 0:
        seed_tasks = [
            (
                "pot-wx-01", "wechat_shop", "lp-ljg", "ent-ljg-01", "dev-ph-01", two_days_ago, "individual",
                "青川餐饮卡券微信小店1店", "陈晓雯",
                json.dumps([True, True, True, False, False]),
                json.dumps([True, True, False, False, False]),
                "in_progress",
                "前置重点：已完成独立手机号注册微信与实名养号，正等待超管独立微信号就位后提交 store.weixin.qq.com。",
            ),
            (
                "pot-dy-01", "douyin", "lp-wyq", "ent-wyq-01", "dev-ph-02", two_days_ago, "individual",
                "山屿3C配件抖店1号主店", "赵宇",
                json.dumps([True, True, True, True]),
                json.dumps([True, True, True, True, False]),
                "in_progress",
                "个体户一证3店首家主店，已完成执照入驻与 1:1 独占家宽绑定，待发布首款配件商品开卖。",
            ),
        ]
        conn.executemany(
            """INSERT INTO platform_opening_tasks (
                id, platform_key, legal_person_id, business_entity_id, phone_device_id, reg_date, entity_type,
                store_name, assigned_staff, prereq_done_json, steps_done_json, status, notes
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            seed_tasks,
        )
    else:
        conn.execute(
            "UPDATE platform_opening_tasks SET reg_date = ?, phone_device_id = COALESCE(NULLIF(phone_device_id, ''), 'dev-ph-01') WHERE id = 'pot-wx-01' AND reg_date = ''",
            (two_days_ago,),
        )
        conn.execute(
            "UPDATE platform_opening_tasks SET reg_date = ?, phone_device_id = COALESCE(NULLIF(phone_device_id, ''), 'dev-ph-02') WHERE id = 'pot-dy-01' AND reg_date = ''",
            (two_days_ago,),
        )
        conn.execute(
            "UPDATE platform_opening_tasks SET reg_date = substr(created_at, 1, 10) WHERE reg_date = ''"
        )
    conn.commit()


def validate_opening_task_payload(conn: sqlite3.Connection, data: dict) -> tuple[str, str, str, str]:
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

    today = conn.execute("SELECT date('now', 'localtime')").fetchone()[0]
    reg_date = (data.get("reg_date") or "").strip() or today
    if len(reg_date) != 10 or reg_date[4] != "-" or reg_date[7] != "-":
        raise ValueError("注册日期格式须为 YYYY-MM-DD")
    phone_device_id = (data.get("phone_device_id") or "").strip()
    legal_person_id = (data.get("legal_person_id") or "").strip()

    if phone_device_id or legal_person_id:
        hit = conn.execute(
            """SELECT id, store_name, entity_type FROM platform_opening_tasks
               WHERE platform_key = ?
                 AND COALESCE(NULLIF(reg_date, ''), substr(created_at, 1, 10)) = ?
                 AND (
                   (? != '' AND phone_device_id = ?)
                   OR (? != '' AND legal_person_id = ?)
                 )
               LIMIT 1""",
            (pkey, reg_date, phone_device_id, phone_device_id, legal_person_id, legal_person_id),
        ).fetchone()
        if hit:
            et_lbl = {"personal": "个人身份", "individual": "个体工商户", "llc": "有限公司"}.get(hit["entity_type"], hit["entity_type"])
            raise ValueError(
                f"防风控频率红线阻断：同手机/同法人在【{g['platform_name']}】于 {reg_date} 当天已发起「{hit['store_name']}」（{et_lbl}）！"
                "不管以个体工商户、个人还是有限公司名义，同一平台每天最多注册 1 个账号（1 台手机覆盖 10 大平台每天各开 1 个已够 10 店），请改选其他平台或明天再开同平台！"
            )
    return pkey, etype, phone_device_id, reg_date


def build_opening_center_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    ensure_opening_center_seeded(conn)
    if viewer_role == "gm_office":
        return {}
    g_rows = conn.execute("SELECT * FROM platform_opening_guides ORDER BY sort_order, platform_key").fetchall()
    t_rows = conn.execute("SELECT * FROM platform_opening_tasks ORDER BY created_at DESC, id DESC").fetchall()
    ent_rows = conn.execute("SELECT id, entity_name, entity_type FROM business_entities").fetchall()
    lp_rows = conn.execute("SELECT id, name FROM legal_persons").fetchall()
    dev_map: dict[str, str] = {}
    try:
        for dr in conn.execute("SELECT id, device_code, brand_model FROM physical_devices").fetchall():
            short_bm = str(dr["brand_model"] or "").split("(")[0].strip()
            dev_map[dr["id"]] = f"{dr['device_code']} · {short_bm}" if short_bm else dr["device_code"]
    except sqlite3.OperationalError:
        pass
    ent_map = {r["id"]: dict(r) for r in ent_rows}
    lp_map = {r["id"]: r["name"] for r in lp_rows}
    guide_map = {r["platform_key"]: dict(r) for r in g_rows}
    today = conn.execute("SELECT date('now', 'localtime')").fetchone()[0]

    guides = []
    for r in g_rows:
        d = dict(r)
        d["prereqs"] = json.loads(d.pop("prereqs_json", "[]") or "[]")
        d["fast_steps"] = json.loads(d.pop("fast_steps_json", "[]") or "[]")
        d["sources"] = json.loads(d.pop("sources_json", "[]") or "[]")
        d["side_hustle"] = json.loads(d.pop("side_hustle_json", "{}") or "{}")
        d["visual_steps"] = json.loads(d.pop("visual_steps_json", "[]") or "[]")
        d["official_links"] = json.loads(d.pop("official_links_json", "[]") or "[]")
        d["tutorial_videos"] = json.loads(d.pop("tutorial_videos_json", "[]") or "[]")
        d["mobile_guide"] = json.loads(d.pop("mobile_guide_json", "{}") or "{}")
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
        d["phone_device_id"] = d.get("phone_device_id") or ""
        d["phone_device_label"] = dev_map.get(d["phone_device_id"], d["phone_device_id"] or "未绑手机")
        d["reg_date"] = (d.get("reg_date") or "") or str(d.get("created_at") or "")[:10]
        d["prereqs"] = pr_list
        d["fast_steps"] = st_list
        d["prereq_done"] = pr_done
        d["steps_done"] = st_done
        d["prereq_done_count"] = sum(1 for x in pr_done if x)
        d["steps_done_count"] = sum(1 for x in st_done if x)
        tasks.append(d)

    xianyu_like_cnt = sum(1 for x in guides if (x.get("side_hustle") or {}).get("has_feature") in ("full", "partial"))
    affiliate_cnt = sum(1 for x in guides if (x.get("side_hustle") or {}).get("has_feature") == "affiliate_only")

    return {
        "entity_tax_strategy": (
            "我司各平台统一优先采用「个体工商户」开店：享小规模纳税人按季 30 万元增值税起征点优惠与个体工商户经营所得普惠减半政策，"
            "且无需强绑有限公司高额公账与财税成本；有限公司无个体户层面税收优惠，仅在天猫、京东POP官旗、拼多多企业矩阵或微信官旗等刚需门槛场景按需启用。"
        ),
        "daily_pacing_rule": "同手机/同法人在同一个平台每天限注册 1 个账号（个体工商户、个人、有限公司合并计数）；1 台手机跨 10 大平台每日开 10 店已足够。",
        "today_str": today,
        "guides": guides,
        "tasks": tasks,
        "mobile_anti_risk_rules": MOBILE_ANTI_RISK_RULES,
        "lifecycle": build_opening_lifecycle_payload(conn, viewer_role=viewer_role),
        "summary": {
            "platform_count": len(guides),
            "individual_preferred_count": sum(1 for x in guides if x["preferred_entity"] == "individual"),
            "llc_only_count": sum(1 for x in guides if x["preferred_entity"] == "llc"),
            "mobile_first_count": sum(1 for x in guides if (x.get("mobile_guide") or {}).get("recommended_device") == "mobile_first"),
            "side_hustle_xianyu_like_count": xianyu_like_cnt,
            "side_hustle_affiliate_count": affiliate_cnt,
            "total_video_count": sum(len(x.get("tutorial_videos") or []) for x in guides),
            "total_official_link_count": sum(len(x.get("official_links") or []) for x in guides),
            "active_tasks_count": sum(1 for x in tasks if x["status"] == "in_progress"),
            "completed_tasks_count": sum(1 for x in tasks if x["status"] == "completed"),
            "today_registered_count": sum(1 for x in tasks if x["reg_date"] == today),
        },
    }
