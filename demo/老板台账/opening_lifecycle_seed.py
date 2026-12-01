#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚老板全量台账 · 开店中心全生命周期（双端本地APK离线仓 · 华为/小米USB开发者授权 · ADB批量装机 · 真机RPA自动注册）
核心业务痛点解决：
1. 10 大电商平台 × 20 款（客户端 + 商家端）安装包提前缓存在公司本地客户端，USB 直连离线 ADB 批量安装：
   - 若 100 台手机全走办公室 Wi-Fi 下安装包，不仅吃掉 ~380GB 宽带流量且暴露同出口环境，人工点装更耗数十小时；
2. 内置华为 HarmonyOS / 小米 HyperOS 图文真机指引（含小米 USB安装+安全设置、华为 仅充电允许ADB+关闭纯净监控）；
3. 本地真机/无障碍 RPA 自动完成填手机号、收短信、拍传执照与选类目；遇到活体扫脸或人机滑块立即暂停叫业务员接管（严禁绕过验证码或接第三方黑盒API）；
4. 严格联动「单平台每天限注册 1 号」红线（1 台手机跨 10 平台每日稳开 10 家新店）。
"""

from __future__ import annotations
import json
import sqlite3

OPENING_LIFECYCLE_DDL = """
CREATE TABLE IF NOT EXISTS opening_apk_packages (
    apk_key TEXT PRIMARY KEY,
    platform_key TEXT NOT NULL,
    platform_name TEXT NOT NULL,
    app_role TEXT NOT NULL CHECK (app_role IN ('client', 'merchant')),
    app_name TEXT NOT NULL,
    package_name TEXT NOT NULL,
    version_name TEXT NOT NULL DEFAULT '1.0.0',
    size_mb INTEGER NOT NULL DEFAULT 150,
    sha256_short TEXT NOT NULL DEFAULT '',
    local_cache_path TEXT NOT NULL DEFAULT '',
    cache_status TEXT NOT NULL DEFAULT 'verified' CHECK (cache_status IN ('verified', 'updating')),
    sort_order INTEGER NOT NULL DEFAULT 10,
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS opening_adb_batches (
    id TEXT PRIMARY KEY,
    batch_name TEXT NOT NULL,
    brand_scope TEXT NOT NULL DEFAULT 'all' CHECK (brand_scope IN ('xiaomi', 'huawei', 'mixed', 'all')),
    device_ids_json TEXT NOT NULL DEFAULT '[]',
    apk_keys_json TEXT NOT NULL DEFAULT '[]',
    apk_count INTEGER NOT NULL DEFAULT 0,
    device_count INTEGER NOT NULL DEFAULT 0,
    saved_wifi_mb INTEGER NOT NULL DEFAULT 0,
    saved_minutes INTEGER NOT NULL DEFAULT 0,
    adb_script TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'installing', 'completed')),
    assigned_staff TEXT NOT NULL DEFAULT '陈晓雯',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS opening_rpa_runs (
    id TEXT PRIMARY KEY,
    run_title TEXT NOT NULL,
    phone_device_id TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT 'xiaomi' CHECK (brand IN ('xiaomi', 'huawei')),
    legal_person_id TEXT NOT NULL DEFAULT '',
    entity_type TEXT NOT NULL DEFAULT 'individual' CHECK (entity_type IN ('personal', 'individual', 'llc')),
    reg_date TEXT NOT NULL DEFAULT '',
    platform_keys_json TEXT NOT NULL DEFAULT '[]',
    current_idx INTEGER NOT NULL DEFAULT 0,
    current_platform TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'running_autofill' CHECK (status IN ('running_autofill', 'waiting_human_face', 'completed', 'paused')),
    human_prompt TEXT NOT NULL DEFAULT '',
    saved_minutes INTEGER NOT NULL DEFAULT 0,
    assigned_staff TEXT NOT NULL DEFAULT '赵宇',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS opening_device_apk_inventory (
    id TEXT PRIMARY KEY,
    phone_device_id TEXT NOT NULL,
    apk_key TEXT NOT NULL,
    install_status TEXT NOT NULL DEFAULT 'missing' CHECK (install_status IN ('installed', 'missing', 'outdated', 'not_required')),
    installed_version TEXT NOT NULL DEFAULT '',
    install_source TEXT NOT NULL DEFAULT 'usb_adb' CHECK (install_source IN ('usb_adb', 'preinstalled', 'manual_checked', 'pending')),
    last_scanned_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    notes TEXT NOT NULL DEFAULT '',
    UNIQUE(phone_device_id, apk_key)
);

CREATE INDEX IF NOT EXISTS idx_dev_apk_phone_status ON opening_device_apk_inventory(phone_device_id, install_status);
CREATE INDEX IF NOT EXISTS idx_dev_apk_key_status ON opening_device_apk_inventory(apk_key, install_status);
"""


def _apk(
    apk_key: str,
    platform_key: str,
    platform_name: str,
    app_role: str,
    app_name: str,
    package_name: str,
    version_name: str,
    size_mb: int,
    sha256_short: str,
    sort_order: int,
) -> dict:
    return {
        "apk_key": apk_key,
        "platform_key": platform_key,
        "platform_name": platform_name,
        "app_role": app_role,
        "app_name": app_name,
        "package_name": package_name,
        "version_name": version_name,
        "size_mb": size_mb,
        "sha256_short": sha256_short,
        "local_cache_path": f"./apk_cache/{platform_key}_{app_role}_{version_name}.apk",
        "cache_status": "verified",
        "sort_order": sort_order,
    }


OPENING_APK_PACKAGES: list[dict] = [
    # 1. 抖音 / 抖店
    _apk("douyin_client", "douyin", "抖音电商", "client", "抖音 App（养号/逛店）", "com.ss.android.ugc.aweme", "31.8.0", 248, "9f2a1c4b", 11),
    _apk("douyin_merchant", "douyin", "抖音电商", "merchant", "抖店商家版 App", "com.ss.android.ecom.seller", "6.9.2", 162, "7e41bd02", 12),
    # 2. 快手 / 快手小店
    _apk("kuaishou_client", "kuaishou", "快手电商", "client", "快手 App（养号/刷视频）", "com.smile.gifmaker", "12.10.20", 232, "3c81f90e", 21),
    _apk("kuaishou_merchant", "kuaishou", "快手电商", "merchant", "快手小店商家端 App", "com.kuaishou.nebula.merchant", "5.7.1", 148, "5a19d3c4", 22),
    # 3. 小红书 / 千帆商家版
    _apk("xhs_client", "xiaohongshu", "小红书", "client", "小红书 App（专业号/出闲置）", "com.xingin.xhs", "8.62.0", 196, "a1b2c3d4", 31),
    _apk("xhs_merchant", "xiaohongshu", "小红书", "merchant", "小红书千帆商家版 App", "com.xingin.merchant", "3.42.0", 138, "e5f60718", 32),
    # 4. 淘宝 / 千牛
    _apk("taobao_client", "taobao", "淘宝", "client", "手机淘宝 App（实名买家底包）", "com.taobao.taobao", "10.42.0", 236, "4d118a72", 41),
    _apk("taobao_merchant", "taobao", "淘宝", "merchant", "千牛工作台 App", "com.taobao.qianniu", "9.18.5", 174, "8b9204e1", 42),
    # 5. 天猫 / 千牛企业版
    _apk("tmall_client", "tmall", "天猫", "client", "手机天猫 / 淘宝客户端", "com.tmall.wireless", "15.20.0", 184, "1d2f3a4b", 51),
    _apk("tmall_merchant", "tmall", "天猫", "merchant", "千牛商家端（企业扫脸领牌）", "com.taobao.qianniu", "9.18.5", 174, "8b9204e1", 52),
    # 6. 京东 / 京麦
    _apk("jd_client", "jd", "京东", "client", "京东 App（实名前置校验）", "com.jingdong.app.mall", "13.8.2", 215, "6c7d8e9f", 61),
    _apk("jd_merchant", "jd", "京东", "merchant", "京麦商家工作台 App", "com.jd.jmworkstation", "6.24.0", 156, "2a3b4c5d", 62),
    # 7. 拼多多 / 拼多多商家版
    _apk("pdd_client", "pinduoduo", "拼多多", "client", "拼多多 App", "com.xunmeng.pinduoduo", "7.38.0", 172, "7a8b9c0d", 71),
    _apk("pdd_merchant", "pinduoduo", "拼多多", "merchant", "拼多多商家版 App", "com.xunmeng.merchant", "5.32.0", 134, "1e2f3a4c", 72),
    # 8. 微信 / 微信小店助手配套
    _apk("wechat_client", "wechat_shop", "微信小店", "client", "微信官方包（含小店助手入口）", "com.tencent.mm", "8.0.54", 268, "9a0b1c2d", 81),
    _apk("wechat_merchant", "wechat_shop", "微信小店", "merchant", "微信小店助手独立伴侣插件", "com.tencent.wework", "4.1.28", 182, "3e4f5a6b", 82),
    # 9. 转转 / 转转商家版（采货侠）
    _apk("zhuanzhuan_client", "zhuanzhuan", "转转", "client", "转转 App（个人官方验入口）", "com.wuba.zhuanzhuan", "11.12.0", 168, "4f5a6b7c", 91),
    _apk("zhuanzhuan_merchant", "zhuanzhuan", "转转", "merchant", "转转商家 / 采货侠端", "com.zhuanzhuan.caihuoxia", "4.16.0", 118, "8c9d0e1f", 92),
    # 10. 闲鱼 / 支付宝实名套件
    _apk("xianyu_client", "xianyu", "闲鱼", "client", "闲鱼 App（鱼小铺/闲鱼简历）", "com.taobao.idlefish", "7.19.60", 192, "2b3c4d5e", 101),
    _apk("xianyu_merchant", "xianyu", "闲鱼", "merchant", "支付宝 App（企支刷脸认证伴侣）", "com.eg.android.AlipayGphone", "10.6.60", 295, "6d7e8f9a", 102),
]


def _dev_scr(app_bar: str, status_badge: str, screen_title: str, subtitle: str, items: list[dict], active_tab: int = 3) -> dict:
    return {
        "app_bar": app_bar,
        "status_badge": status_badge,
        "screen_title": screen_title,
        "subtitle": subtitle,
        "items": items,
        "bottom_tabs": ["连线准备", "开开发者", "开ADB权限", "确认授权"],
        "active_tab": active_tab,
    }


def _dev_it(icon: str, title: str, sub: str = "", badge: str = "", *, is_target: bool = False, tap_label: str = "点这里") -> dict:
    return {"icon": icon, "title": title, "sub": sub, "badge": badge, "is_target": is_target, "tap_label": tap_label}


USB_DEVELOPER_GUIDES: dict[str, dict] = {
    "xiaomi": {
        "brand_key": "xiaomi",
        "brand_name": "小米 / 红米（HyperOS / MIUI）",
        "usb_driver_hint": "插上工位 Mac/Win 电脑 Type-C 数据线即可直连，系统弹出选「传输文件」模式",
        "key_switches": ["USB调试", "USB安装（必须插SIM卡验证）", "USB调试（安全设置）"],
        "steps": [
            {
                "step_no": 1,
                "short_title": "连点版本号开启开发者",
                "tap_target": "手机设置 → 我的设备 → 全部参数 → 连点「OS版本 / MIUI版本」7 下",
                "ui_path": ["打开手机「设置」", "点「我的设备」→「全部参数与信息」", "连续点击版本号 7 次直至提示已开启"],
                "do_now": ["插入公司「一主4副」SIM 副卡（小米开启 USB 安装必须有 SIM 卡联网校验）", "提示「您现在处于开发者模式」即代表解锁"],
                "pitfall": "如果不插 SIM 卡或关流量，小米「USB安装」开关会报错无法打开！",
                "phone_screen": _dev_scr(
                    "小米 12 Pro · 设置",
                    "HyperOS · 已插副卡",
                    "全部参数与信息",
                    "连续点击版本号 7 次解锁隐藏菜单",
                    [
                        _dev_it("📱", "设备型号", "Xiaomi 12 Pro · 12G/256G"),
                        _dev_it("⚙️", "OS 版本", "连续快速点击这里 7 下", is_target=True, tap_label="连点 7 次"),
                        _dev_it("📶", "移动网络状态", "中国移动 5G（已关闭 Wi-Fi）", badge="就绪"),
                    ],
                    active_tab=1,
                ),
            },
            {
                "step_no": 2,
                "short_title": "开齐 3 个 USB 核心开关",
                "tap_target": "设置 → 更多设置 → 开发者选项 → 打开「USB调试 + USB安装 + USB调试(安全设置)」",
                "ui_path": ["返回「设置」→「更多设置」", "进「开发者选项」", "依次打开 3 个 USB 开关（按需登录公司调试小米号）"],
                "do_now": ["打开【USB 调试】让电脑能看见手机", "打开【USB 安装】允许电脑免确认静默推送 20 个 APK", "打开【USB 调试（安全设置）】让本地 RPA 脚本能模拟点击"],
                "pitfall": "小米必须 3 个开关全开！只开第 1 个的话，推到手机端会自动安装失败，RPA 也点不动按钮。",
                "phone_screen": _dev_scr(
                    "小米 · 开发者选项",
                    "更多设置 → 开发者选项",
                    "必须同时开启以下 3 项",
                    "少开任何 1 项均会导致 ADB 安装或 RPA 失败",
                    [
                        _dev_it("🔌", "1. USB 调试", "允许电脑通过数据线识别设备", is_target=True, tap_label="必开 ①"),
                        _dev_it("📦", "2. USB 安装", "允许从本地 APK 仓库免应用商店装包", is_target=True, tap_label="必开 ②"),
                        _dev_it("🤖", "3. USB 调试（安全设置）", "允许本地 RPA 无障碍脚本自动模拟点击", is_target=True, tap_label="必开 ③"),
                    ],
                    active_tab=2,
                ),
            },
            {
                "step_no": 3,
                "short_title": "关闭系统拦截与插线授权",
                "tap_target": "插上电脑 USB 线 → 选「传输文件」→ 勾选「一律允许此电脑调试」点确定",
                "ui_path": ["插好 USB 数据线", "手机弹窗选「传输文件 / Android Auto」", "勾「一律允许使用这台计算机进行调试」→ 点「允许」"],
                "do_now": ["在「应用包管理组件」通知顺手关闭「安全守护检测」免除每次安装弹窗", "执行 adb devices 看见状态从 unauthorized 变为 device"],
                "pitfall": "别选成「仅充电」模式，否则部分 MIUI 版本会断开调试通道。",
                "phone_screen": _dev_scr(
                    "USB 调试授权确认",
                    "ADB 连接握手",
                    "允许 USB 调试吗？",
                    "勾选永久信任，以后百台巡检免重授",
                    [
                        _dev_it("💻", "调试主机 RSA 指纹", "WORKSTATION-MACPRO-01 (已核验)"),
                        _dev_it("☑️", "勾选：一律允许使用这台计算机", "强烈建议勾选", is_target=True, tap_label="勾选并确定"),
                        _dev_it("⚡", "ADB 状态验证", "dev-ph-01  device（连接成功）", badge="绿色在线"),
                    ],
                    active_tab=3,
                ),
            },
            {
                "step_no": 4,
                "short_title": "离线全量推包 & 启动 RPA",
                "tap_target": "保持 Wi-Fi 关闭 → 在工作台点「⚡ 发起 USB 批量装机」一次推 20 个官方 APK",
                "ui_path": ["工作台选「小米批组 (1~8号)」", "一键下发本地缓存的 20 个客户/商家端 APK", "装完直接启动真机 RPA 自动填表注册"],
                "do_now": ["约 3~4 分钟自动推完单台全部 20 个包，消耗 0KB 办公室 Wi-Fi 流量", "进入「🤖 RPA全自动注册」开跑每日各平台 1 店"],
                "pitfall": "装包全程保持手机熄屏常亮或充电状态，切勿中途拔掉 USB Hub 数据线。",
                "phone_screen": _dev_scr(
                    "离线 ADB 批量装机中",
                    "0KB Wi-Fi · 本地仓库直推",
                    "全量 20 款双端 APK 极速写入",
                    "跳过应用商店 · 环境天然隔离无痕迹",
                    [
                        _dev_it("📦", "客户端 10 款（抖音/快手/小红书/淘宝/闲鱼…）", "本地校验通过 · 推送中", badge="10/10"),
                        _dev_it("🏪", "商家端 10 款（抖店/千帆/千牛/京麦/拼多多商家…）", "批量静默写入", is_target=True, tap_label="直连完成"),
                        _dev_it("🤖", "装机完自动衔接「真机 RPA 注册」", "省 3.8GB/台 · 零人工点按", badge="下一步"),
                    ],
                    active_tab=3,
                ),
            },
        ],
    },
    "huawei": {
        "brand_key": "huawei",
        "brand_name": "华为 / 荣耀（HarmonyOS / EMUI）",
        "usb_driver_hint": "插 USB 线弹窗若选仅充电，必须提前在开发者选项里开启「仅充电模式下允许 ADB 调试」",
        "key_switches": ["USB调试", "仅充电模式下允许ADB调试", "关闭「监控ADB安装应用」与纯净模式"],
        "steps": [
            {
                "step_no": 1,
                "short_title": "连点版本号开启开发者",
                "tap_target": "设置 → 关于手机 → 连续点击「HarmonyOS 版本 / 版本号」7 次并输锁屏密码",
                "ui_path": ["打开华为「设置」", "滑动到底部点「关于手机」", "连点版本号 7 下，输入工作机解锁密码完成开启"],
                "do_now": ["先在桌面关闭 WLAN（保持独立 5G 副卡流量）", "验证屏幕上提示「您已处于开发者模式」"],
                "pitfall": "华为开启开发者模式最后会弹窗要求输入锁屏密码，输完才算真正打开。",
                "phone_screen": _dev_scr(
                    "华为 Mate 40 · 设置",
                    "HarmonyOS · 独立 5G",
                    "关于手机",
                    "连续点击版本号 7 下开启开发人员选项",
                    [
                        _dev_it("📱", "型号", "HUAWEI Mate 40 · 8G/256G"),
                        _dev_it("⚙️", "版本号 / HarmonyOS 版本", "连点 7 次并输入锁屏密码", is_target=True, tap_label="连点 7 次"),
                        _dev_it("🛡️", "网络隔离校验", "WLAN 已关闭 · 使用副卡 5G", badge="合规"),
                    ],
                    active_tab=1,
                ),
            },
            {
                "step_no": 2,
                "short_title": "开 ADB 开关并关纯净拦截",
                "tap_target": "设置 → 系统和更新 → 开发人员选项 → 开「USB调试」+「仅充电ADB」+ 关「监控ADB安装」",
                "ui_path": ["进入「系统和更新」→「开发人员选项」", "打开「USB调试」与「仅充电模式下允许ADB调试」", "关闭「监控ADB安装应用」，并进纯净模式关闭增强防护"],
                "do_now": ["务必关闭【监控 ADB 安装应用】，否则每次推 APK 都要在手机上点「继续安装」并输华为密码！", "建议关闭「华为纯净模式增强防护」避免误杀本地离线官方包"],
                "pitfall": "华为若没关「监控 ADB 安装应用」和纯净模式，ADB 批量推送 20 个包会被弹窗卡死！",
                "phone_screen": _dev_scr(
                    "华为 · 开发人员选项",
                    "系统和更新 → 开发人员选项",
                    "开 2 项 · 关 1 项安全拦截",
                    "关掉拦截后，20 个包才会静默自动安装",
                    [
                        _dev_it("🔌", "1. USB 调试 + 仅充电允许 ADB", "插线即连接，不怕误选仅充电", is_target=True, tap_label="开启这 2 项"),
                        _dev_it("🔓", "2. 关闭「监控 ADB 安装应用」", "关键！免去每个 APK 输华为密码", is_target=True, tap_label="务必关闭"),
                        _dev_it("🛡️", "3. 纯净模式 / 外部来源管理", "临时退出增强防护以便离线装包", badge="防拦截"),
                    ],
                    active_tab=2,
                ),
            },
            {
                "step_no": 3,
                "short_title": "插线勾选始终允许此电脑",
                "tap_target": "插上工位主机 USB 数据线 → 勾选「始终允许使用这台计算机调试」→ 点确定",
                "ui_path": ["将华为 Mate 40 接入主机/HUB", "确认弹窗 RSA 指纹", "勾选「始终允许」后点「确定」"],
                "do_now": ["检查设备列表中 `DEV-PH-09~14` 全员显示为 device（在线）", "若有显示 offline 则重新拔插或开关一次 USB 调试"],
                "pitfall": "劣质充电线没有数据芯会导致电脑根本识别不到手机，必须使用带数据传输线的 Type-C。",
                "phone_screen": _dev_scr(
                    "华为 USB 调试确认",
                    "ADB 握手成功",
                    "是否允许 USB 调试？",
                    "勾选始终允许，避免重连后重复授权",
                    [
                        _dev_it("💻", "计算机密钥指纹", "WORKSTATION-MACPRO-01"),
                        _dev_it("☑️", "始终允许使用这台计算机调试", "勾选后点击确定", is_target=True, tap_label="始终允许"),
                        _dev_it("⚡", "ADB 探测返回", "dev-ph-09  device", badge="已授权"),
                    ],
                    active_tab=3,
                ),
            },
            {
                "step_no": 4,
                "short_title": "一键全量装机 + RPA 开店",
                "tap_target": "在工作台点击「⚡ 发起 USB 批量装机」推送 20 个本地 APK，完后跑 RPA",
                "ui_path": ["勾选华为 Mate 40 批组", "离线推送 10 平台客户端+商家端", "完成后启动华为无障碍真机 RPA"],
                "do_now": ["全程不走任何 Wi-Fi 下载通道，百台集群节省 380GB+ 流量且无应用市场登录痕迹", "随后每天每平台由 RPA 跑完前置填表，人只扫脸确认"],
                "pitfall": "群控华为机跑完装机后，记得把纯净模式检查保留为低干扰状态，避免后台杀无障碍服务。",
                "phone_screen": _dev_scr(
                    "华为离线装机完成",
                    "20/20 APK 就绪",
                    "双端 20 款 App 全部静默装毕",
                    "下一步交由真机 RPA 自动填表注册",
                    [
                        _dev_it("✅", "本地离线仓写入校验", "10 客户端 + 10 商家端 SHA256 匹配", badge="100%"),
                        _dev_it("🤖", "开启华为无障碍 / ADB RPA 权限", "自动填号、接码与拍执照准备就绪", is_target=True, tap_label="启动 RPA"),
                    ],
                    active_tab=3,
                ),
            },
        ],
    },
}


RPA_REGISTRATION_TEMPLATES: list[dict] = [
    {
        "platform_key": "douyin",
        "platform_name": "抖音电商（抖店）",
        "entry_app": "抖音 + 抖店商家版",
        "auto_steps": ["校验关 Wi-Fi 用 5G → 先进抖音 App 刷 3 分钟养号", "打开「抖店 App」填一主4副手机号并自动读短信验证码", "调用本地图库原件或现拍框自动回填个体工商户执照与类目"],
        "human_checkpoint": "⏸ 到「法定代表人活体眨眼扫脸」+「支付宝/微信交保证金」时自动暂停，提示业务员真人扫脸",
        "manual_minutes": 35,
        "rpa_minutes": 4,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "kuaishou",
        "platform_name": "快手电商（快手小店）",
        "entry_app": "快手 + 快手小店商家端",
        "auto_steps": ["先进快手 App 模拟正常看 2 条短视频防白号", "打开「快手小店 App」自动填手机号+收验证码登录", "自动选个体户入驻并填入主营虚拟/本地券类目"],
        "human_checkpoint": "⏸ 到「身份证正反面原相机现拍 + 人脸识别确认」暂停交人工",
        "manual_minutes": 32,
        "rpa_minutes": 4,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "xiaohongshu",
        "platform_name": "小红书（小店 + 出闲置）",
        "entry_app": "小红书 + 千帆商家版",
        "auto_steps": ["打开小红书 App 模拟浏览点赞 3 分钟防风控", "RPA 点右上/三横进「创作中心」选专业开店或出闲置开关", "切千帆商家版自动填入个体执照信息与联系方式"],
        "human_checkpoint": "⏸ 触发小红书高敏人脸核验或人机滑块时强制暂停交业务员现场操作",
        "manual_minutes": 30,
        "rpa_minutes": 5,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "taobao",
        "platform_name": "淘宝（个体集市店）",
        "entry_app": "手机淘宝 + 千牛",
        "auto_steps": ["进手机淘宝先完成实名信息预核对", "打开千牛工作台 App 自动勾选个人/个体户0元开店协议", "自动填写店铺名、发货退货地址与主副手机号"],
        "human_checkpoint": "⏸ 到「芝麻信用/支付宝端刷脸认证」时暂停叫经营者扫码/扫脸",
        "manual_minutes": 28,
        "rpa_minutes": 4,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "tmall",
        "platform_name": "天猫（企业领牌 + 网页填表）",
        "entry_app": "千牛企业版（配合 1 家宽网页）",
        "auto_steps": ["本地 RPA 协助预填有限公司基础字段与类目模板", "自动检测千牛 App 是否处于登录待扫脸状态", "同步回填任务进度至开店台账"],
        "human_checkpoint": "⏸ 天猫强限企业对公打款验证 + 法人手机千牛刷脸 + 品牌授权人工核签",
        "manual_minutes": 50,
        "rpa_minutes": 12,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "jd",
        "platform_name": "京东（京小店）",
        "entry_app": "京东 + 京麦工作台",
        "auto_steps": ["打开京麦 App 填手机号收短信登录", "自动勾选「京东个体店/京小店快速通道」", "预填类目、个体执照统一信用代码与售后手机号"],
        "human_checkpoint": "⏸ 到京东「经营者原件拍照 + 人脸活体」与结算绑卡时暂停交人工",
        "manual_minutes": 34,
        "rpa_minutes": 5,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "pinduoduo",
        "platform_name": "拼多多（个体/旗舰）",
        "entry_app": "拼多多 + 拼多多商家版",
        "auto_steps": ["打开拼多多商家版 App 输入独立主副卡号接码", "自动选「0元入驻（个人或个体户）」并填充店铺基础资料", "校验同一身份证未超 2 家上限防白跑"],
        "human_checkpoint": "⏸ 到拼多多「原相机拍执照 + 实名扫脸」步骤暂停交人工",
        "manual_minutes": 25,
        "rpa_minutes": 3,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "wechat_shop",
        "platform_name": "微信小店（微信生态）",
        "entry_app": "微信 + 微信小店助手小程序",
        "auto_steps": ["检查该微信是否已绑卡养号（防白号拦截）", "自动打开「微信小店助手」小程序填入个体执照社会信用代码", "自动填充门店名称、类目与客服退货手机"],
        "human_checkpoint": "⏸ 超级管理员本机「微信刷脸核验 + 法人签署协议」暂停交超管本人",
        "manual_minutes": 26,
        "rpa_minutes": 4,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "zhuanzhuan",
        "platform_name": "转转（个体/采货侠）",
        "entry_app": "转转 + 采货侠商家端",
        "auto_steps": ["进转转 App 完成账号登录与地址预设", "切换「采货侠商家端」预填个体执照与退换售后地址", "预设自动回复与官方验寄卖默认开关"],
        "human_checkpoint": "⏸ 转转人脸认证 + 微信收款提现账号绑定交人工确认",
        "manual_minutes": 22,
        "rpa_minutes": 3,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
    {
        "platform_key": "xianyu",
        "platform_name": "闲鱼（个人 + 鱼小铺）",
        "entry_app": "闲鱼 + 支付宝",
        "auto_steps": ["打开闲鱼 App 先自动刷首页 3 分钟模拟真人", "自动进「我的 → 鱼小铺 / 闲鱼简历」填入个人/个体介绍页", "绑定当前实体对应的企业/个人支付宝账号触发授权"],
        "human_checkpoint": "⏸ 跳转到支付宝刷脸认证与芝麻分授权时暂停交真人完成",
        "manual_minutes": 20,
        "rpa_minutes": 3,
        "supported_brands": ["小米 HyperOS", "华为 HarmonyOS"],
    },
]


def _make_adb_script(device_ids: list[str], apk_paths: list[str]) -> str:
    lines = ["# 离线 USB ADB 全量装机脚本（0KB Wi-Fi 消耗 · 自动授常规权限）"]
    for did in device_ids[:3]:
        lines.append(f"# --- 设备 {did} ---")
        for path in apk_paths[:4]:
            lines.append(f"adb -s {did} install -r -g {path}")
    if len(device_ids) > 3 or len(apk_paths) > 4:
        lines.append(f"# ... 共 {len(device_ids)} 台手机 × {len(apk_paths)} 个本地 APK（跳过重复粘贴）")
    return "\n".join(lines)


DEVICE_APK_SEED_PROFILES: dict[str, dict] = {
    "dev-ph-01": {"all_installed": True, "source": "usb_adb", "notes": "adb-xm-01 已离线推齐 20 包"},
    "dev-ph-02": {"all_installed": True, "source": "usb_adb", "notes": "adb-xm-01 已离线推齐 20 包"},
    "dev-ph-03": {"all_installed": True, "source": "usb_adb", "notes": "adb-xm-01 已离线推齐 20 包"},
    "dev-ph-04": {
        "all_installed": True,
        "outdated": {"douyin_client": "30.5.0"},
        "missing": ["xhs_merchant"],
        "source": "usb_adb",
        "notes": "抖音客户端版本偏旧且缺小红书千帆商家版",
    },
    "dev-ph-05": {
        "installed": [
            "xianyu_client", "xianyu_merchant", "taobao_client", "taobao_merchant",
            "douyin_client", "douyin_merchant", "wechat_client", "wechat_merchant",
        ],
        "source": "preinstalled",
    },
    "dev-ph-06": {
        "installed": [
            "xianyu_client", "douyin_client", "douyin_merchant",
            "xhs_client", "xhs_merchant", "kuaishou_client",
        ],
        "source": "preinstalled",
    },
    "dev-ph-07": {"installed": ["xianyu_client", "xianyu_merchant"], "source": "preinstalled"},
    "dev-ph-08": {"installed": ["xianyu_client"], "source": "preinstalled"},
    "dev-ph-09": {
        "installed": [
            "xianyu_client", "xianyu_merchant", "jd_client", "jd_merchant",
            "wechat_client", "wechat_merchant", "taobao_client", "taobao_merchant",
            "douyin_client", "douyin_merchant", "pdd_client", "pdd_merchant",
        ],
        "source": "usb_adb",
    },
    "dev-ph-10": {
        "installed": ["xianyu_client", "wechat_client", "wechat_merchant", "kuaishou_client"],
        "source": "preinstalled",
    },
    "dev-ph-11": {
        "installed": ["xianyu_client", "xhs_client", "xhs_merchant", "pdd_client"],
        "source": "preinstalled",
    },
    "dev-ph-12": {"installed": ["xianyu_client"], "source": "preinstalled"},
    "dev-ph-13": {
        "installed": ["douyin_client", "taobao_client", "xianyu_client", "xianyu_merchant", "pdd_client", "wechat_client"],
        "procurement_mode": True,
        "source": "preinstalled",
    },
    "dev-ph-14": {
        "installed": ["douyin_client", "taobao_client", "jd_client", "xianyu_client", "xianyu_merchant", "pdd_client", "wechat_client"],
        "procurement_mode": True,
        "source": "preinstalled",
    },
    "dev-ph-15": {"installed": [], "source": "pending", "notes": "全新备用空白机，20 款双端均待 ADB 装机"},
}


def _default_inventory_slot(phone_id: str, device_kind: str, apk: dict) -> tuple[str, str, str, str]:
    """生成单台手机单个 APK 槽位的初始状态 (install_status, installed_version, install_source, notes)"""
    ak = apk["apk_key"]
    prof = DEVICE_APK_SEED_PROFILES.get(phone_id, {})
    is_proc = bool(prof.get("procurement_mode") or device_kind == "procurement_phone")

    if ak in (prof.get("outdated") or {}):
        return ("outdated", str(prof["outdated"][ak]), "preinstalled", "版本低于仓库最新包，待 ADB 覆盖升级")
    if ak in (prof.get("missing") or []):
        return ("missing", "", "pending", prof.get("notes") or "待 USB ADB 补装")
    if prof.get("all_installed") or ak in (prof.get("installed") or []):
        return ("installed", apk["version_name"], prof.get("source") or "usb_adb", prof.get("notes") or "")
    if is_proc and apk["app_role"] == "merchant" and ak != "xianyu_merchant":
        return ("not_required", "", "pending", "采购专用机免装商家后台端")
    return ("missing", "", "pending", prof.get("notes") or "未安装")


def ensure_opening_lifecycle_seeded(conn: sqlite3.Connection) -> None:
    """幂等初始化开店全生命周期数据（20款双端APK、2组ADB批量装机、2条真机RPA注册任务、单机20款装机台账）"""
    conn.executescript(OPENING_LIFECYCLE_DDL)
    for a in OPENING_APK_PACKAGES:
        conn.execute(
            """INSERT INTO opening_apk_packages (
                apk_key, platform_key, platform_name, app_role, app_name,
                package_name, version_name, size_mb, sha256_short, local_cache_path, cache_status, sort_order
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(apk_key) DO UPDATE SET
                platform_name = excluded.platform_name,
                app_name = excluded.app_name,
                package_name = excluded.package_name,
                version_name = excluded.version_name,
                size_mb = excluded.size_mb,
                local_cache_path = excluded.local_cache_path,
                sort_order = excluded.sort_order""",
            (
                a["apk_key"], a["platform_key"], a["platform_name"], a["app_role"],
                a["app_name"], a["package_name"], a["version_name"], a["size_mb"],
                a["sha256_short"], a["local_cache_path"], a["cache_status"], a["sort_order"],
            ),
        )

    batch_cnt = conn.execute("SELECT COUNT(*) FROM opening_adb_batches").fetchone()[0]
    if batch_cnt == 0:
        all_keys = [x["apk_key"] for x in OPENING_APK_PACKAGES]
        all_paths = [x["local_cache_path"] for x in OPENING_APK_PACKAGES]
        total_mb = sum(x["size_mb"] for x in OPENING_APK_PACKAGES)
        batches = [
            (
                "adb-xm-01",
                "小米 12 Pro 批次（DEV-PH-01~04 · 全量 20 个双端官方包）",
                "xiaomi",
                json.dumps(["dev-ph-01", "dev-ph-02", "dev-ph-03", "dev-ph-04"]),
                json.dumps(all_keys),
                len(all_keys),
                4,
                total_mb * 4,
                4 * 35,
                _make_adb_script(["DEV-PH-01", "DEV-PH-02", "DEV-PH-03", "DEV-PH-04"], all_paths),
                "completed",
                "陈晓雯",
                "已完成 USB 调试+USB安装+安全设置三开关核验，离线 4 分钟装完 4 台×20 个包。",
            ),
            (
                "adb-hw-02",
                "华为 Mate 40 批次（DEV-PH-09~12 · 全量 20 个双端官方包）",
                "huawei",
                json.dumps(["dev-ph-09", "dev-ph-10", "dev-ph-11", "dev-ph-12"]),
                json.dumps(all_keys),
                len(all_keys),
                4,
                total_mb * 4,
                4 * 35,
                _make_adb_script(["DEV-PH-09", "DEV-PH-10", "DEV-PH-11", "DEV-PH-12"], all_paths),
                "queued",
                "林婷",
                "已关闭「监控ADB安装应用」与纯净模式增强防护，插线待点击开始下发。",
            ),
        ]
        conn.executemany(
            """INSERT INTO opening_adb_batches (
                id, batch_name, brand_scope, device_ids_json, apk_keys_json,
                apk_count, device_count, saved_wifi_mb, saved_minutes, adb_script,
                status, assigned_staff, notes
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            batches,
        )

    rpa_cnt = conn.execute("SELECT COUNT(*) FROM opening_rpa_runs").fetchone()[0]
    if rpa_cnt == 0:
        yesterday = conn.execute("SELECT date('now', 'localtime', '-1 days')").fetchone()[0]
        runs = [
            (
                "rpa-xm-01",
                "小米 01 机跨平台日开队列（抖店 → 快手 → 小红书 → 拼多多）",
                "dev-ph-01",
                "xiaomi",
                "lp-ljg",
                "individual",
                yesterday,
                json.dumps(["douyin", "kuaishou", "xiaohongshu", "pinduoduo"]),
                2,
                "xiaohongshu",
                "waiting_human_face",
                "抖音与快手已自动填表完成；当前停在【小红书】实名活体扫脸确认，请业务员现场点一下并刷脸。",
                86,
                "陈晓雯",
                "严格遵守 1 台手机同平台日限 1 号；前 2 家仅耗时 8 分钟。",
            ),
            (
                "rpa-hw-02",
                "华为 09 机跨平台日开队列（微信小店 → 淘宝 → 闲鱼）",
                "dev-ph-09",
                "huawei",
                "lp-wyq",
                "individual",
                yesterday,
                json.dumps(["wechat_shop", "taobao", "xianyu"]),
                3,
                "xianyu",
                "completed",
                "3 个平台全部完成：RPA 自动填表 11 分钟 + 人工集中扫脸 3 次即过。",
                70,
                "林婷",
                "全程 5G 副卡流量离线完成，0 Wi-Fi 出口污染。",
            ),
        ]
        conn.executemany(
            """INSERT INTO opening_rpa_runs (
                id, run_title, phone_device_id, brand, legal_person_id, entity_type, reg_date,
                platform_keys_json, current_idx, current_platform, status, human_prompt,
                saved_minutes, assigned_staff, notes
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            runs,
        )

    # 幂等补齐所有物理手机 × 20 款 APK 的装机统筹槽位（不改写 physical_devices.installed_apps）
    try:
        phone_rows = conn.execute(
            "SELECT id, device_kind FROM physical_devices WHERE COALESCE(device_kind, '') != 'adspower_pc_host' ORDER BY device_code ASC"
        ).fetchall()
    except sqlite3.OperationalError:
        phone_rows = []
    if phone_rows:
        slot_rows = []
        for pr in phone_rows:
            pid = pr["id"]
            dkind = pr["device_kind"] or "work_phone"
            for apk in OPENING_APK_PACKAGES:
                st, ver, src, note = _default_inventory_slot(pid, dkind, apk)
                slot_rows.append((f"{pid}__{apk['apk_key']}", pid, apk["apk_key"], st, ver, src, note))
        conn.executemany(
            """INSERT OR IGNORE INTO opening_device_apk_inventory (
                id, phone_device_id, apk_key, install_status, installed_version, install_source, notes
            ) VALUES (?,?,?,?,?,?,?)""",
            slot_rows,
        )
    conn.commit()


def sync_inventory_from_completed_batch(conn: sqlite3.Connection, batch_row: dict) -> int:
    """当 USB ADB 装机批次标记完成后，自动将对应手机的对应 APK 状态同步置为 installed"""
    ensure_opening_lifecycle_seeded(conn)
    dev_ids = batch_row.get("device_ids")
    if dev_ids is None:
        dev_ids = json.loads(batch_row.get("device_ids_json") or "[]")
    apk_keys = batch_row.get("apk_keys")
    if apk_keys is None:
        apk_keys = json.loads(batch_row.get("apk_keys_json") or "[]")
    if not dev_ids or not apk_keys:
        return 0

    ver_map = {
        r["apk_key"]: r["version_name"]
        for r in conn.execute("SELECT apk_key, version_name FROM opening_apk_packages").fetchall()
    }
    bname = (batch_row.get("batch_name") or batch_row.get("id") or "USB ADB 装机").strip()
    synced = 0
    for pid in dev_ids:
        for ak in apk_keys:
            if ak not in ver_map:
                continue
            conn.execute(
                """INSERT INTO opening_device_apk_inventory (
                    id, phone_device_id, apk_key, install_status, installed_version, install_source, last_scanned_at, notes
                ) VALUES (?,?,?,?,?,?, datetime('now', 'localtime'), ?)
                ON CONFLICT(phone_device_id, apk_key) DO UPDATE SET
                    install_status = 'installed',
                    installed_version = excluded.installed_version,
                    install_source = 'usb_adb',
                    last_scanned_at = datetime('now', 'localtime'),
                    notes = excluded.notes""",
                (f"{pid}__{ak}", pid, ak, "installed", ver_map[ak], "usb_adb", f"由批次「{bname}」USB ADB 安装完成自动同步"),
            )
            synced += 1
    return synced


def toggle_device_apk_status(
    conn: sqlite3.Connection,
    phone_device_id: str,
    apk_key: str,
    target_status: str = "",
    notes: str = "",
) -> dict:
    """点检/切换单台手机单个软件装机状态（已装 / 缺失 / 旧版待升 / 免装）"""
    ensure_opening_lifecycle_seeded(conn)
    pid = (phone_device_id or "").strip()
    ak = (apk_key or "").strip()
    dev = conn.execute("SELECT id, device_code, device_kind FROM physical_devices WHERE id = ?", (pid,)).fetchone()
    if not dev or dev["device_kind"] == "adspower_pc_host":
        raise ValueError("所选设备不存在或非手机真机")
    apk = conn.execute("SELECT * FROM opening_apk_packages WHERE apk_key = ?", (ak,)).fetchone()
    if not apk:
        raise ValueError(f"未知的双端 APK 软件键：{ak}")

    cur = conn.execute(
        "SELECT * FROM opening_device_apk_inventory WHERE phone_device_id = ? AND apk_key = ?",
        (pid, ak),
    ).fetchone()
    cur_st = cur["install_status"] if cur else "missing"

    tgt = (target_status or "").strip()
    valid_st = ("installed", "missing", "outdated", "not_required")
    if tgt:
        if tgt not in valid_st:
            raise ValueError(f"不支持的装机状态：{tgt}")
    else:
        tgt = "installed" if cur_st in ("missing", "outdated") else "missing"

    if tgt == "installed":
        ver = apk["version_name"]
    elif tgt == "outdated":
        ver = "旧版待升"
    else:
        ver = ""
    note_txt = (notes or "").strip() or (
        "人工真机点检确认已装最新版" if tgt == "installed"
        else "标记为无需安装（非此用途手机）" if tgt == "not_required"
        else "标记旧版待覆盖升级" if tgt == "outdated"
        else "点检发现缺失待补装"
    )
    conn.execute(
        """INSERT INTO opening_device_apk_inventory (
            id, phone_device_id, apk_key, install_status, installed_version, install_source, last_scanned_at, notes
        ) VALUES (?,?,?,?,?,'manual_checked', datetime('now', 'localtime'), ?)
        ON CONFLICT(phone_device_id, apk_key) DO UPDATE SET
            install_status = excluded.install_status,
            installed_version = excluded.installed_version,
            install_source = 'manual_checked',
            last_scanned_at = datetime('now', 'localtime'),
            notes = excluded.notes""",
        (f"{pid}__{ak}", pid, ak, tgt, ver, note_txt),
    )
    conn.commit()
    return {
        "phone_device_id": pid,
        "device_code": dev["device_code"],
        "apk_key": ak,
        "app_name": apk["app_name"],
        "install_status": tgt,
        "installed_version": ver,
    }


def scan_device_apk_inventory(conn: sqlite3.Connection, body: dict) -> dict:
    """通过 USB ADB 离线扫描手机已装双端包名，更新统筹台账与扫码时间"""
    ensure_opening_lifecycle_seeded(conn)
    if body.get("via_office_wifi"):
        raise ValueError("硬规拦截：盘点与同步严禁走办公室 Wi-Fi，请通过 USB 数据线本地 ADB 探测已装包名！")

    pid_arg = (body.get("phone_device_id") or "ALL").strip()
    if pid_arg == "ALL":
        phones = conn.execute(
            "SELECT id, device_code FROM physical_devices WHERE COALESCE(device_kind, '') != 'adspower_pc_host'"
        ).fetchall()
    else:
        ph = conn.execute(
            "SELECT id, device_code, device_kind FROM physical_devices WHERE id = ?",
            (pid_arg,),
        ).fetchone()
        if not ph or ph["device_kind"] == "adspower_pc_host":
            raise ValueError("待盘点的物理手机不存在")
        phones = [ph]

    installed_keys = body.get("installed_apk_keys")
    installed_pkgs = body.get("installed_package_names")
    apk_rows = conn.execute("SELECT apk_key, package_name, version_name FROM opening_apk_packages").fetchall()
    pkg_to_keys: dict[str, list[str]] = {}
    ver_map: dict[str, str] = {}
    for a in apk_rows:
        pkg_to_keys.setdefault(a["package_name"], []).append(a["apk_key"])
        ver_map[a["apk_key"]] = a["version_name"]

    reconcile_keys: set[str] | None = None
    if isinstance(installed_keys, list) or isinstance(installed_pkgs, list):
        reconcile_keys = set(k for k in (installed_keys or []) if k in ver_map)
        for pn in (installed_pkgs or []):
            for k in pkg_to_keys.get(pn, []):
                reconcile_keys.add(k)

    for ph in phones:
        pid = ph["id"]
        if reconcile_keys is not None and pid_arg != "ALL":
            existing_rows = conn.execute(
                "SELECT apk_key, install_status FROM opening_device_apk_inventory WHERE phone_device_id = ?",
                (pid,),
            ).fetchall()
            for er in existing_rows:
                ak = er["apk_key"]
                if ak in reconcile_keys:
                    conn.execute(
                        """UPDATE opening_device_apk_inventory
                           SET install_status = 'installed', installed_version = ?, install_source = 'usb_adb',
                               last_scanned_at = datetime('now', 'localtime'), notes = 'USB ADB 实机扫包命中'
                           WHERE phone_device_id = ? AND apk_key = ?""",
                        (ver_map.get(ak, ""), pid, ak),
                    )
                elif er["install_status"] != "not_required":
                    conn.execute(
                        """UPDATE opening_device_apk_inventory
                           SET install_status = 'missing', installed_version = '', install_source = 'pending',
                               last_scanned_at = datetime('now', 'localtime'), notes = 'USB ADB 实机扫包未检测到'
                           WHERE phone_device_id = ? AND apk_key = ?""",
                        (pid, ak),
                    )
        else:
            conn.execute(
                "UPDATE opening_device_apk_inventory SET last_scanned_at = datetime('now', 'localtime') WHERE phone_device_id = ?",
                (pid,),
            )

    conn.commit()
    if pid_arg == "ALL":
        total_gaps = conn.execute(
            "SELECT COUNT(*) FROM opening_device_apk_inventory WHERE install_status IN ('missing', 'outdated')"
        ).fetchone()[0]
    else:
        total_gaps = conn.execute(
            "SELECT COUNT(*) FROM opening_device_apk_inventory WHERE phone_device_id = ? AND install_status IN ('missing', 'outdated')",
            (pid_arg,),
        ).fetchone()[0]
    return {
        "phone_device_id": pid_arg,
        "scanned_phones": len(phones),
        "total_gaps": int(total_gaps or 0),
    }


def _make_gap_adb_script(dev_code_map: dict[str, str], dev_missing_paths: dict[str, list[str]]) -> str:
    lines = ["# 离线 USB ADB 缺包精准补装脚本（仅推缺失/旧版 APK · 0KB Wi-Fi 消耗）"]
    total_slots = 0
    for pid, paths in dev_missing_paths.items():
        if not paths:
            continue
        code = dev_code_map.get(pid, pid.upper())
        lines.append(f"# --- 设备 {code}（补装/升级 {len(paths)} 个包） ---")
        for p in paths[:6]:
            lines.append(f"adb -s {code} install -r -g {p}")
        if len(paths) > 6:
            lines.append(f"# ... 本机其余 {len(paths) - 6} 个缺失包同法直推")
        total_slots += len(paths)
    lines.append(f"# 合计：涉及 {len(dev_missing_paths)} 台手机，共 {total_slots} 个缺口包")
    return "\n".join(lines)


def build_gap_fill_batch(conn: sqlite3.Connection, body: dict) -> dict:
    """根据统筹台账缺口生成仅包含缺失/旧版 APK 的 USB ADB 精准补装批次"""
    ensure_opening_lifecycle_seeded(conn)
    if body.get("via_office_wifi"):
        raise ValueError("硬规拦截：严禁通过办公室 Wi-Fi 补装缺失软件！必须插 USB 数据线走本地离线仓推送。")

    scope = (body.get("scope") or "").strip()
    pid_single = (body.get("phone_device_id") or "").strip()
    dev_ids = body.get("device_ids")
    if isinstance(dev_ids, str):
        dev_ids = [x.strip() for x in dev_ids.split(",") if x.strip()]

    if pid_single:
        target_ids = [pid_single]
    elif isinstance(dev_ids, list) and dev_ids:
        target_ids = list(dict.fromkeys(dev_ids))
    elif scope == "ALL_GAPS":
        target_ids = [
            r[0]
            for r in conn.execute(
                """SELECT DISTINCT inv.phone_device_id
                   FROM opening_device_apk_inventory inv
                   JOIN physical_devices d ON d.id = inv.phone_device_id
                   WHERE inv.install_status IN ('missing', 'outdated')
                     AND COALESCE(d.device_kind, '') != 'adspower_pc_host'
                   ORDER BY d.device_code ASC"""
            ).fetchall()
        ]
    else:
        raise ValueError("请指定要补装缺失软件的手机 ID 或勾选 ALL_GAPS")

    if not target_ids:
        raise ValueError("全司所有物理手机双端软件已全部装齐且为最新版，当前无任何缺口！")

    dev_rows = conn.execute(
        "SELECT id, device_code, brand_model FROM physical_devices WHERE COALESCE(device_kind, '') != 'adspower_pc_host'"
    ).fetchall()
    dev_code_map = {r["id"]: r["device_code"] for r in dev_rows}
    dev_brand_map = {r["id"]: r["brand_model"] or "" for r in dev_rows}

    placeholders = ",".join("?" for _ in target_ids)
    gap_rows = conn.execute(
        f"""SELECT inv.phone_device_id, inv.apk_key, inv.install_status,
                   pkg.size_mb, pkg.local_cache_path, pkg.sort_order, pkg.app_name
            FROM opening_device_apk_inventory inv
            JOIN opening_apk_packages pkg ON pkg.apk_key = inv.apk_key
            WHERE inv.phone_device_id IN ({placeholders})
              AND inv.install_status IN ('missing', 'outdated')
            ORDER BY inv.phone_device_id ASC, pkg.sort_order ASC""",
        tuple(target_ids),
    ).fetchall()

    if not gap_rows:
        raise ValueError("所选手机的双端软件已全部装齐且为最新版，无需补装！")

    dev_with_gaps: list[str] = []
    dev_missing_paths: dict[str, list[str]] = {}
    union_keys: list[str] = []
    seen_keys: set[str] = set()
    saved_wifi_mb = 0
    gap_slots = 0

    for gr in gap_rows:
        pid = gr["phone_device_id"]
        ak = gr["apk_key"]
        if pid not in dev_missing_paths:
            dev_missing_paths[pid] = []
            dev_with_gaps.append(pid)
        dev_missing_paths[pid].append(gr["local_cache_path"])
        if ak not in seen_keys:
            seen_keys.add(ak)
            union_keys.append(ak)
        saved_wifi_mb += int(gr["size_mb"] or 0)
        gap_slots += 1

    brands = set("huawei" if ("华为" in dev_brand_map.get(pid, "") or "HUAWEI" in dev_brand_map.get(pid, "").upper()) else "xiaomi" for pid in dev_with_gaps)
    brand_scope = next(iter(brands)) if len(brands) == 1 else "mixed"

    if len(dev_with_gaps) == 1:
        code = dev_code_map.get(dev_with_gaps[0], dev_with_gaps[0].upper())
        bname = (body.get("batch_name") or "").strip() or f"{code} 缺口补装批次（{gap_slots} 款缺装/待升级包）"
    else:
        bname = (body.get("batch_name") or "").strip() or f"全司 {len(dev_with_gaps)} 台手机精准补齐缺口（共 {gap_slots} 包次）"

    return {
        "batch_name": bname,
        "brand_scope": brand_scope,
        "device_ids": dev_with_gaps,
        "apk_keys": union_keys,
        "apk_count": len(union_keys),
        "device_count": len(dev_with_gaps),
        "gap_slots": gap_slots,
        "saved_wifi_mb": saved_wifi_mb,
        "saved_minutes": max(6, gap_slots * 2),
        "adb_script": _make_gap_adb_script(dev_code_map, dev_missing_paths),
        "assigned_staff": (body.get("assigned_staff") or "陈晓雯").strip(),
        "notes": (body.get("notes") or f"精准缺包补装（仅推送 {gap_slots} 个缺失/旧版槽位，跳过已装）").strip(),
    }


def validate_new_adb_batch(conn: sqlite3.Connection, body: dict) -> dict:
    """校验 USB ADB 批量装机任务：严禁走办公室 Wi-Fi 应用市场下载"""
    ensure_opening_lifecycle_seeded(conn)
    if body.get("via_office_wifi"):
        raise ValueError("硬规拦截：严禁通过办公室 Wi-Fi 从应用市场逐台下载 APK（百台吃掉近 400GB 且污染出口），必须插 USB 数据线走本地 APK 仓库离线 ADB 推送！")

    bname = (body.get("batch_name") or "").strip() or "USB 离线全量装机批次"
    brand_scope = (body.get("brand_scope") or "mixed").strip()
    if brand_scope not in ("xiaomi", "huawei", "mixed", "all"):
        brand_scope = "mixed"

    device_ids = body.get("device_ids")
    if isinstance(device_ids, str):
        device_ids = [x.strip() for x in device_ids.split(",") if x.strip()]
    if not isinstance(device_ids, list) or not device_ids:
        raise ValueError("请至少勾选 1 台物理手机（小米或华为工作机）再下发 ADB 装机任务")

    apk_keys = body.get("apk_keys")
    if isinstance(apk_keys, str):
        apk_keys = [x.strip() for x in apk_keys.split(",") if x.strip()]
    rows = conn.execute("SELECT apk_key, size_mb, local_cache_path FROM opening_apk_packages").fetchall()
    apk_map = {r["apk_key"]: dict(r) for r in rows}
    if not isinstance(apk_keys, list) or not apk_keys:
        apk_keys = list(apk_map.keys())
    else:
        apk_keys = [k for k in apk_keys if k in apk_map]
        if not apk_keys:
            raise ValueError("所选 APK 包列表无效")

    single_suite_mb = sum(apk_map[k]["size_mb"] for k in apk_keys)
    saved_wifi_mb = single_suite_mb * len(device_ids)
    saved_minutes = max(10, len(device_ids) * len(apk_keys) * 2)
    paths = [apk_map[k]["local_cache_path"] for k in apk_keys]

    return {
        "batch_name": bname,
        "brand_scope": brand_scope,
        "device_ids": device_ids,
        "apk_keys": apk_keys,
        "apk_count": len(apk_keys),
        "device_count": len(device_ids),
        "saved_wifi_mb": saved_wifi_mb,
        "saved_minutes": saved_minutes,
        "adb_script": _make_adb_script(device_ids, paths),
        "assigned_staff": (body.get("assigned_staff") or "陈晓雯").strip(),
        "notes": (body.get("notes") or "本地离线仓库 USB 直推 · 0 Wi-Fi 消耗").strip(),
    }


def validate_new_rpa_run(conn: sqlite3.Connection, body: dict) -> dict:
    """校验真机 RPA 自动注册任务：禁非官方 API、禁绕过验证码、严格联动单平台每日 1 号限额"""
    ensure_opening_lifecycle_seeded(conn)
    exec_mode = (body.get("execution_mode") or "local_adb_rpa").strip()
    if exec_mode == "api" or exec_mode not in ("local_adb_rpa", "accessibility_rpa"):
        raise ValueError("硬规拦截：自动注册严禁调用第三方逆向协议 API，必须走「本机 ADB / 无障碍真机 RPA」（遇扫脸滑块交真人接管）！")
    if body.get("bypass_captcha"):
        raise ValueError("硬规拦截：严禁尝试绕过验证码或伪造人脸！本地 RPA 仅自动化填表切页，遇到活体扫脸或滑块必须暂停交人工确认。")

    phone_id = (body.get("phone_device_id") or "").strip()
    if not phone_id:
        raise ValueError("请选择执行真机 RPA 的小米或华为手机")
    brand = (body.get("brand") or "xiaomi").strip()
    if brand not in ("xiaomi", "huawei"):
        brand = "xiaomi"
    lp_id = (body.get("legal_person_id") or "").strip()
    etype = (body.get("entity_type") or "individual").strip()
    if etype not in ("personal", "individual", "llc"):
        raise ValueError("入驻主体类型非法")

    today = conn.execute("SELECT date('now', 'localtime')").fetchone()[0]
    reg_date = (body.get("reg_date") or "").strip() or today

    pkeys = body.get("platform_keys")
    if isinstance(pkeys, str):
        pkeys = [x.strip() for x in pkeys.split(",") if x.strip()]
    valid_plats = {t["platform_key"]: t for t in RPA_REGISTRATION_TEMPLATES}
    if not isinstance(pkeys, list) or not pkeys:
        raise ValueError("请至少勾选 1 个要自动填表注册的平台")
    if len(set(pkeys)) != len(pkeys):
        raise ValueError("防风控拦截：同一天同一台手机不能对同一个平台重复勾选 2 次，每平台每天限开 1 号！")
    for pk in pkeys:
        if pk not in valid_plats:
            raise ValueError(f"不支持的 RPA 注册平台：{pk}")
        if pk == "tmall" and etype != "llc":
            raise ValueError("主体硬阻断：队列中包含「天猫」，天猫强限「有限公司」，不支持个体户或个人！")
        if pk in ("wechat_shop", "douyin") and etype == "personal":
            raise ValueError(f"主体硬阻断：队列中包含【{valid_plats[pk]['platform_name']}】，不支持无执照纯个人入驻！")

    # 跨表核对「单平台每天限 1 号」：检查 platform_opening_tasks 与 opening_rpa_runs
    for pk in pkeys:
        task_hit = conn.execute(
            """SELECT store_name FROM platform_opening_tasks
               WHERE platform_key = ?
                 AND COALESCE(NULLIF(reg_date, ''), substr(created_at, 1, 10)) = ?
                 AND ((? != '' AND phone_device_id = ?) OR (? != '' AND legal_person_id = ?))
               LIMIT 1""",
            (pk, reg_date, phone_id, phone_id, lp_id, lp_id),
        ).fetchone()
        if task_hit:
            raise ValueError(
                f"防风控频率拦截：【{valid_plats[pk]['platform_name']}】在 {reg_date} 当天已发起开店任务「{task_hit['store_name']}」！"
                "单平台每天限注册 1 号，请取消勾选该平台或改约明天。"
            )
        rpa_rows = conn.execute(
            """SELECT run_title, platform_keys_json FROM opening_rpa_runs
               WHERE reg_date = ? AND (phone_device_id = ? OR (? != '' AND legal_person_id = ?))""",
            (reg_date, phone_id, lp_id, lp_id),
        ).fetchall()
        for rr in rpa_rows:
            existing_pks = json.loads(rr["platform_keys_json"] or "[]")
            if pk in existing_pks:
                raise ValueError(
                    f"防风控频率拦截：【{valid_plats[pk]['platform_name']}】在 {reg_date} 当天已排入真机 RPA 队列「{rr['run_title']}」！"
                    "同手机/同法人单平台每日限开 1 号，严禁当天同平台连发第 2 轮！"
                )

    saved_min = sum(valid_plats[pk]["manual_minutes"] - valid_plats[pk]["rpa_minutes"] for pk in pkeys)
    first_pk = pkeys[0]
    first_tpl = valid_plats[first_pk]
    title = (body.get("run_title") or "").strip() or f"{phone_id.upper()} 跨{len(pkeys)}平台真机 RPA 队列"

    return {
        "run_title": title,
        "phone_device_id": phone_id,
        "brand": brand,
        "legal_person_id": lp_id,
        "entity_type": etype,
        "reg_date": reg_date,
        "platform_keys": pkeys,
        "current_idx": 0,
        "current_platform": first_pk,
        "status": "running_autofill",
        "human_prompt": f"正在自动跑第 1/{len(pkeys)} 家【{first_tpl['platform_name']}】前序填表；{first_tpl['human_checkpoint']}",
        "saved_minutes": max(15, saved_min),
        "assigned_staff": (body.get("assigned_staff") or "赵宇").strip(),
        "notes": (body.get("notes") or "本地真机 RPA（遇扫脸自动停等人工确认）").strip(),
    }


def build_opening_lifecycle_payload(conn: sqlite3.Connection, viewer_role: str = "boss") -> dict:
    """构建开店全生命周期载荷（20款双端APK + 华为/小米USB指引 + ADB批次 + 10平台RPA脚本与队列）"""
    ensure_opening_lifecycle_seeded(conn)
    if viewer_role == "gm_office":
        return {}

    apk_rows = conn.execute(
        "SELECT * FROM opening_apk_packages ORDER BY sort_order ASC, apk_key ASC"
    ).fetchall()
    apks = [dict(r) for r in apk_rows]
    total_mb = sum(a["size_mb"] for a in apks)
    saved_100_gb = round((total_mb * 100) / 1024.0, 1)

    # 按平台配对双端（client + merchant）方便界面表格展示
    paired_map: dict[str, dict] = {}
    for a in apks:
        pk = a["platform_key"]
        slot = paired_map.setdefault(pk, {
            "platform_key": pk,
            "platform_name": a["platform_name"],
            "client": None,
            "merchant": None,
            "pair_size_mb": 0,
        })
        slot[a["app_role"]] = a
        slot["pair_size_mb"] += a["size_mb"]

    batch_rows = conn.execute(
        "SELECT * FROM opening_adb_batches ORDER BY CASE status WHEN 'installing' THEN 1 WHEN 'queued' THEN 2 ELSE 3 END, id DESC"
    ).fetchall()
    adb_batches = []
    for br in batch_rows:
        item = dict(br)
        item["device_ids"] = json.loads(item.pop("device_ids_json", "[]") or "[]")
        item["apk_keys"] = json.loads(item.pop("apk_keys_json", "[]") or "[]")
        adb_batches.append(item)

    dev_map: dict[str, str] = {}
    try:
        for dr in conn.execute("SELECT id, device_code, brand_model FROM physical_devices").fetchall():
            short_bm = str(dr["brand_model"] or "").split("(")[0].strip()
            dev_map[dr["id"]] = f"{dr['device_code']} · {short_bm}" if short_bm else dr["device_code"]
    except sqlite3.OperationalError:
        pass

    tpl_map = {t["platform_key"]: t for t in RPA_REGISTRATION_TEMPLATES}
    run_rows = conn.execute(
        "SELECT * FROM opening_rpa_runs ORDER BY CASE status WHEN 'waiting_human_face' THEN 1 WHEN 'running_autofill' THEN 2 WHEN 'paused' THEN 3 ELSE 4 END, id DESC"
    ).fetchall()
    rpa_runs = []
    for rr in run_rows:
        item = dict(rr)
        pkeys = json.loads(item.pop("platform_keys_json", "[]") or "[]")
        item["platform_keys"] = pkeys
        item["platform_names"] = [tpl_map.get(k, {}).get("platform_name", k) for k in pkeys]
        item["current_platform_name"] = tpl_map.get(item["current_platform"], {}).get("platform_name", item["current_platform"])
        item["phone_device_label"] = dev_map.get(item["phone_device_id"], item["phone_device_id"])
        rpa_runs.append(item)

    return {
        "apks": apks,
        "paired_apks": list(paired_map.values()),
        "usb_guides": USB_DEVELOPER_GUIDES,
        "adb_batches": adb_batches,
        "rpa_templates": RPA_REGISTRATION_TEMPLATES,
        "rpa_runs": rpa_runs,
        **_build_device_inventory_payload(conn, apks, paired_map, total_mb, adb_batches, rpa_runs),
    }


def _build_device_inventory_payload(
    conn: sqlite3.Connection,
    apks: list[dict],
    paired_map: dict[str, dict],
    total_mb: int,
    adb_batches: list[dict],
    rpa_runs: list[dict],
) -> dict:
    """构建单台手机 20 款双端 APK 装机统筹台账与平台维度缺口排行"""
    saved_100_gb = round((total_mb * 100) / 1024.0, 1)
    apk_by_key = {a["apk_key"]: a for a in apks}
    ordered_pks = list(paired_map.keys())

    try:
        phones = conn.execute(
            """SELECT id, device_code, device_kind, brand_model, custodian_staff, workstation_loc, device_status
               FROM physical_devices
               WHERE COALESCE(device_kind, '') != 'adspower_pc_host'
               ORDER BY device_code ASC"""
        ).fetchall()
    except sqlite3.OperationalError:
        phones = []

    inv_rows = conn.execute(
        "SELECT * FROM opening_device_apk_inventory"
    ).fetchall()
    inv_map: dict[tuple[str, str], dict] = {
        (r["phone_device_id"], r["apk_key"]): dict(r)
        for r in inv_rows
    }

    device_inventory: list[dict] = []
    ready_phones_count = 0
    gap_phones_count = 0
    total_missing_slots = 0
    total_outdated_slots = 0
    total_installed_slots = 0
    total_required_slots = 0

    for ph in phones:
        pid = ph["id"]
        bm = str(ph["brand_model"] or "")
        brand = "huawei" if ("华为" in bm or "HUAWEI" in bm.upper()) else "xiaomi"

        installed_cnt = 0
        outdated_cnt = 0
        missing_cnt = 0
        not_req_cnt = 0
        gap_mb = 0
        missing_keys: list[str] = []
        missing_names: list[str] = []
        installed_keys: list[str] = []
        missing_paths: list[str] = []
        latest_scan = ""

        plat_slots_map: dict[str, dict] = {
            pk: {
                "platform_key": pk,
                "platform_name": paired_map[pk]["platform_name"],
                "client": None,
                "merchant": None,
            }
            for pk in ordered_pks
        }

        for a in apks:
            ak = a["apk_key"]
            slot_db = inv_map.get((pid, ak), {})
            st = slot_db.get("install_status") or "missing"
            ver = slot_db.get("installed_version") or ""
            src = slot_db.get("install_source") or "pending"
            scan_ts = slot_db.get("last_scanned_at") or ""
            if scan_ts > latest_scan:
                latest_scan = scan_ts

            if st == "installed":
                installed_cnt += 1
                installed_keys.append(ak)
            elif st == "outdated":
                outdated_cnt += 1
                gap_mb += int(a["size_mb"] or 0)
                missing_keys.append(ak)
                missing_names.append(f"{a['app_name']}(待升级)")
                missing_paths.append(a["local_cache_path"])
            elif st == "not_required":
                not_req_cnt += 1
            else:
                missing_cnt += 1
                gap_mb += int(a["size_mb"] or 0)
                missing_keys.append(ak)
                missing_names.append(a["app_name"])
                missing_paths.append(a["local_cache_path"])

            plat_slots_map[a["platform_key"]][a["app_role"]] = {
                "apk_key": ak,
                "app_role": a["app_role"],
                "app_name": a["app_name"],
                "package_name": a["package_name"],
                "target_version": a["version_name"],
                "installed_version": ver,
                "size_mb": a["size_mb"],
                "install_status": st,
                "install_source": src,
                "last_scanned_at": scan_ts,
                "notes": slot_db.get("notes") or "",
            }

        req_cnt = installed_cnt + outdated_cnt + missing_cnt
        gap_cnt = outdated_cnt + missing_cnt
        comp_pct = int(round((installed_cnt * 100.0) / req_cnt)) if req_cnt > 0 else 100
        if gap_cnt == 0:
            readiness = "ready"
            ready_phones_count += 1
        elif installed_cnt == 0:
            readiness = "empty"
            gap_phones_count += 1
        else:
            readiness = "partial"
            gap_phones_count += 1

        total_missing_slots += missing_cnt
        total_outdated_slots += outdated_cnt
        total_installed_slots += installed_cnt
        total_required_slots += req_cnt

        device_inventory.append({
            "phone_device_id": pid,
            "device_code": ph["device_code"],
            "brand_model": bm,
            "brand": brand,
            "device_kind": ph["device_kind"] or "work_phone",
            "custodian_staff": ph["custodian_staff"] or "-",
            "workstation_loc": ph["workstation_loc"] or "-",
            "device_status": ph["device_status"] or "active",
            "required_count": req_cnt,
            "installed_count": installed_cnt,
            "outdated_count": outdated_cnt,
            "missing_count": missing_cnt,
            "not_required_count": not_req_cnt,
            "gap_count": gap_cnt,
            "gap_mb": gap_mb,
            "completion_pct": comp_pct,
            "readiness_status": readiness,
            "last_scanned_at": latest_scan,
            "missing_apk_keys": missing_keys,
            "missing_summary_names": missing_names,
            "installed_apk_keys": installed_keys,
            "adb_gap_script": _make_gap_adb_script({pid: ph["device_code"]}, {pid: missing_paths}) if missing_paths else "",
            "platform_matrix": [plat_slots_map[pk] for pk in ordered_pks],
        })

    # 按 10 大平台统计双端缺口分布
    plat_stats: list[dict] = []
    for pk in ordered_pks:
        pair = paired_map[pk]
        cli_a = pair.get("client") or {}
        mer_a = pair.get("merchant") or {}
        cli_inst = 0
        cli_miss = 0
        mer_inst = 0
        mer_miss = 0
        both_ready = 0
        tot_req_phones = 0

        for d_item in device_inventory:
            pm = next((x for x in d_item["platform_matrix"] if x["platform_key"] == pk), None)
            if not pm:
                continue
            cs = (pm.get("client") or {}).get("install_status", "missing")
            ms = (pm.get("merchant") or {}).get("install_status", "missing")
            if cs != "not_required":
                if cs == "installed":
                    cli_inst += 1
                else:
                    cli_miss += 1
            if ms != "not_required":
                if ms == "installed":
                    mer_inst += 1
                else:
                    mer_miss += 1
            if cs != "not_required" or ms != "not_required":
                tot_req_phones += 1
                if cs in ("installed", "not_required") and ms in ("installed", "not_required"):
                    both_ready += 1

        plat_stats.append({
            "platform_key": pk,
            "platform_name": pair["platform_name"],
            "client_app_name": cli_a.get("app_name", "-"),
            "merchant_app_name": mer_a.get("app_name", "-"),
            "client_installed": cli_inst,
            "client_missing": cli_miss,
            "merchant_installed": mer_inst,
            "merchant_missing": mer_miss,
            "both_ready_phones": both_ready,
            "total_required_phones": tot_req_phones,
        })

    return {
        "device_inventory": device_inventory,
        "platform_inventory_stats": plat_stats,
        "summary": {
            "apk_count": len(apks),
            "platform_pair_count": len(paired_map),
            "single_suite_mb": total_mb,
            "saved_wifi_100_gb": saved_100_gb,
            "adb_batch_count": len(adb_batches),
            "rpa_template_count": len(RPA_REGISTRATION_TEMPLATES),
            "rpa_run_count": len(rpa_runs),
            "rpa_waiting_human_count": sum(1 for r in rpa_runs if r["status"] == "waiting_human_face"),
            "total_phones": len(device_inventory),
            "ready_phones_count": ready_phones_count,
            "gap_phones_count": gap_phones_count,
            "total_missing_slots": total_missing_slots,
            "total_outdated_slots": total_outdated_slots,
            "total_installed_slots": total_installed_slots,
            "total_required_slots": total_required_slots,
        },
    }
