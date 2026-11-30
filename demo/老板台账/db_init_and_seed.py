#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
泛亚锚点 · 老板全量台账（桌面专属版）SQLite 数据库初始化与全闭环基准数据生成
严格落实业务规则：
1. 1签约委托客户 -> 4受托营业执照主体 -> 4税务局独立登记 + 4工商管理局独立年报（管理运营公司代管运维，客户独立纳税）
2. 每个营业执照主体下企业支付宝资金账号「3选1」设为主资金账号，同主体采购子号通过「因公支付」扣主账号余额；严禁跨营业执照串户（违反税法）
3. 严禁同一账号既买又卖（sales_only / purchase_only / master_fund / marketing_only 严格互斥）
4. 家宽代理IP（¥10/月）：同一平台必须独占1条家宽IP，不同平台允许复用同一条家宽IP；强管到期时间且禁止删除在用代理
5. 手机卡「一主4副」动态配额（5 - 办卡前个人存量卡 = 剩余可开卡数），缺口由带合约期的外部卡补齐；全量管理话费余额/月租/充值台账与 N:N 号码关联对象图谱
6. 全平台覆盖：闲鱼、淘宝采购、淘宝网店、微信、微信小店、小红书社媒营销、小红书小店、大众点评(买卡券)、抖音(买卡券)、抖省省(买卡券)、抖店、京东(采购/网店)
"""

from __future__ import annotations
import json
import os
import re
import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BASE_DIR / "master_ledger.sqlite"


SCHEMA_SQL = """
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS legal_persons (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    id_card_no TEXT NOT NULL,
    birth_year INTEGER NOT NULL DEFAULT 1985,
    personal_alipay_quota INTEGER NOT NULL DEFAULT 2 CHECK (personal_alipay_quota BETWEEN 1 AND 3),
    primary_phone TEXT NOT NULL,
    residence_city TEXT NOT NULL DEFAULT '',
    face_verify_sla TEXT NOT NULL DEFAULT '15分钟内配合刷脸',
    agency_contract_no TEXT NOT NULL DEFAULT '',
    contract_expires_at TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'warning', 'suspended')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS business_entities (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT NOT NULL REFERENCES legal_persons(id) ON DELETE RESTRICT,
    entity_code TEXT NOT NULL UNIQUE,
    entity_name TEXT NOT NULL,
    uscc TEXT NOT NULL UNIQUE,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('individual_business', 'company', 'sole_proprietorship')),
    registration_authority TEXT NOT NULL,
    established_date TEXT NOT NULL,
    registered_address TEXT NOT NULL,
    business_scope TEXT NOT NULL DEFAULT '',
    biz_major_type TEXT NOT NULL DEFAULT '',
    biz_sub_category TEXT NOT NULL DEFAULT '',
    fund_pooling_mode TEXT NOT NULL DEFAULT 'fund_manager_pool' CHECK (fund_pooling_mode IN ('api_transfer', 'fund_manager_pool', 'manual_sweep')),
    needs_procurement_split INTEGER NOT NULL DEFAULT 0 CHECK (needs_procurement_split IN (0, 1)),
    license_status TEXT NOT NULL DEFAULT 'active' CHECK (license_status IN ('active', 'abnormal', 'cancelling', 'cancelled')),
    target_store_slots INTEGER NOT NULL DEFAULT 4,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS sim_cards (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE SET NULL,
    phone_number TEXT NOT NULL UNIQUE,
    carrier TEXT NOT NULL CHECK (carrier IN ('中国移动', '中国联通', '中国电信', '中国广电')),
    region_city TEXT NOT NULL DEFAULT '浙江杭州',
    iccid TEXT NOT NULL DEFAULT '',
    card_category TEXT NOT NULL CHECK (card_category IN ('company_master', 'company_sub', 'personal_existing', 'external_contract')),
    master_sim_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    real_name_holder TEXT NOT NULL,
    holder_relation TEXT NOT NULL DEFAULT '客户法人本人',
    custodian_staff TEXT NOT NULL DEFAULT '',
    billing_mode TEXT NOT NULL DEFAULT 'independent' CHECK (billing_mode IN ('independent', 'shared_master')),
    plan_name TEXT NOT NULL DEFAULT '',
    monthly_rent_fen INTEGER NOT NULL DEFAULT 0,
    billing_day INTEGER NOT NULL DEFAULT 1 CHECK (billing_day BETWEEN 1 AND 31),
    balance_fen INTEGER NOT NULL DEFAULT 0,
    low_balance_threshold_fen INTEGER NOT NULL DEFAULT 3000,
    last_recharge_date TEXT NOT NULL DEFAULT '',
    last_recharge_fen INTEGER NOT NULL DEFAULT 0,
    next_recharge_due TEXT NOT NULL DEFAULT '',
    is_external INTEGER NOT NULL DEFAULT 0 CHECK (is_external IN (0, 1)),
    external_vendor TEXT NOT NULL DEFAULT '',
    contract_start_date TEXT NOT NULL DEFAULT '',
    contract_end_date TEXT NOT NULL DEFAULT '',
    rebind_lead_days INTEGER NOT NULL DEFAULT 30,
    sim_status TEXT NOT NULL DEFAULT 'active' CHECK (sim_status IN ('active', 'low_balance', 'contract_expiring', 'rebind_pending', 'arrears_suspended', 'retired')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS carrier_quotas (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE CASCADE,
    holder_name TEXT NOT NULL,
    holder_id_card TEXT NOT NULL,
    holder_role TEXT NOT NULL DEFAULT '客户法人本人',
    carrier TEXT NOT NULL CHECK (carrier IN ('中国移动', '中国联通', '中国电信', '中国广电')),
    statutory_limit INTEGER NOT NULL DEFAULT 5,
    existing_personal_cards INTEGER NOT NULL DEFAULT 0 CHECK (existing_personal_cards >= 0 AND existing_personal_cards <= 5),
    yztc_verified_date TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    UNIQUE (holder_name, carrier)
);

CREATE TABLE IF NOT EXISTS tax_registrations (
    id TEXT PRIMARY KEY,
    business_entity_id TEXT NOT NULL UNIQUE REFERENCES business_entities(id) ON DELETE CASCADE,
    tax_bureau_name TEXT NOT NULL,
    taxpayer_type TEXT NOT NULL CHECK (taxpayer_type IN ('小规模纳税人', '一般纳税人')),
    collection_mode TEXT NOT NULL CHECK (collection_mode IN ('查账征收', '核定征收')),
    filing_cycle TEXT NOT NULL CHECK (filing_cycle IN ('按季申报', '按月申报')),
    tax_officer_name TEXT NOT NULL,
    bound_sim_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    current_period TEXT NOT NULL DEFAULT '2026-Q4',
    quarter_sales_fen INTEGER NOT NULL DEFAULT 0,
    quarter_exempt_limit_fen INTEGER NOT NULL DEFAULT 30000000,
    filing_status TEXT NOT NULL DEFAULT 'filed' CHECK (filing_status IN ('filed', 'pending', 'warning', 'overdue')),
    next_due_date TEXT NOT NULL,
    receipt_no TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS annual_reports (
    id TEXT PRIMARY KEY,
    business_entity_id TEXT NOT NULL REFERENCES business_entities(id) ON DELETE CASCADE,
    report_year INTEGER NOT NULL,
    aic_bureau_name TEXT NOT NULL,
    window_period TEXT NOT NULL DEFAULT '2026-01-01 ~ 2026-06-30',
    liaison_name TEXT NOT NULL,
    liaison_sim_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    report_status TEXT NOT NULL CHECK (report_status IN ('publicized', 'pending', 'overdue_abnormal')),
    submitted_date TEXT NOT NULL DEFAULT '',
    publicity_receipt_no TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    UNIQUE (business_entity_id, report_year)
);

CREATE TABLE IF NOT EXISTS alipay_accounts (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT NOT NULL REFERENCES legal_persons(id) ON DELETE RESTRICT,
    business_entity_id TEXT NOT NULL REFERENCES business_entities(id) ON DELETE RESTRICT,
    account_code TEXT NOT NULL UNIQUE,
    account_name TEXT NOT NULL,
    login_email TEXT NOT NULL UNIQUE,
    alipay_uid TEXT NOT NULL DEFAULT '',
    account_ownership TEXT NOT NULL DEFAULT 'enterprise' CHECK (account_ownership IN ('enterprise', 'personal_procurement')),
    pooling_mode TEXT NOT NULL DEFAULT '',
    entity_fund_slot TEXT NOT NULL DEFAULT '主体3大资金户之一',
    trade_direction TEXT NOT NULL CHECK (trade_direction IN ('master_fund', 'purchase_only', 'sales_only')),
    is_entity_master_fund INTEGER NOT NULL DEFAULT 0 CHECK (is_entity_master_fund IN (0, 1)),
    corporate_pay_enabled INTEGER NOT NULL DEFAULT 0 CHECK (corporate_pay_enabled IN (0, 1)),
    master_alipay_id TEXT REFERENCES alipay_accounts(id) ON DELETE RESTRICT,
    daily_limit_fen INTEGER NOT NULL DEFAULT 0,
    single_tx_limit_fen INTEGER NOT NULL DEFAULT 10000000,
    bound_sim_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    settlement_bank TEXT NOT NULL DEFAULT '',
    settlement_card_no TEXT NOT NULL DEFAULT '',
    balance_fen INTEGER NOT NULL DEFAULT 0,
    frozen_reserve_fen INTEGER NOT NULL DEFAULT 0,
    month_inflow_fen INTEGER NOT NULL DEFAULT 0,
    month_outflow_fen INTEGER NOT NULL DEFAULT 0,
    cert_sign_mode TEXT NOT NULL DEFAULT '公钥证书三件套已备',
    finance_book_code TEXT NOT NULL DEFAULT '',
    bill_sync_status TEXT NOT NULL DEFAULT '已授权日账单' CHECK (bill_sync_status IN ('已授权日账单', '手工导账单', '待开通授权')),
    account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'risk_control', 'frozen')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_master_fund_per_entity
ON alipay_accounts (business_entity_id)
WHERE is_entity_master_fund = 1;

CREATE TABLE IF NOT EXISTS alipay_bills (
    id TEXT PRIMARY KEY,
    bill_date TEXT NOT NULL,
    business_entity_id TEXT NOT NULL REFERENCES business_entities(id) ON DELETE CASCADE,
    alipay_account_id TEXT NOT NULL REFERENCES alipay_accounts(id) ON DELETE CASCADE,
    deducted_master_alipay_id TEXT REFERENCES alipay_accounts(id) ON DELETE SET NULL,
    related_platform_account_id TEXT REFERENCES platform_accounts(id) ON DELETE SET NULL,
    flow_direction TEXT NOT NULL CHECK (flow_direction IN (
        'inflow_sales',
        'outflow_corporate_pay',
        'inflow_purchase_refund',
        'outflow_sales_refund',
        'outflow_deposit',
        'inflow_deposit_return',
        'inflow_topup',
        'outflow_withdraw'
    )),
    biz_scene TEXT NOT NULL,
    counterparty TEXT NOT NULL,
    platform_order_ref TEXT NOT NULL DEFAULT '',
    amount_fen INTEGER NOT NULL,
    fee_fen INTEGER NOT NULL DEFAULT 0,
    oa_finance_voucher_no TEXT NOT NULL DEFAULT '',
    reconcile_status TEXT NOT NULL DEFAULT 'matched' CHECK (reconcile_status IN ('matched', 'pending', 'variance')),
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS sim_fee_records (
    id TEXT PRIMARY KEY,
    sim_card_id TEXT NOT NULL REFERENCES sim_cards(id) ON DELETE CASCADE,
    occurred_date TEXT NOT NULL,
    change_type TEXT NOT NULL CHECK (change_type IN ('recharge', 'monthly_rent', 'extra_package')),
    amount_fen INTEGER NOT NULL,
    balance_after_fen INTEGER NOT NULL,
    operator_name TEXT NOT NULL DEFAULT '',
    payment_source TEXT NOT NULL DEFAULT '人工登记（待接OA/钉钉）',
    oa_approval_ref TEXT NOT NULL DEFAULT '待接入OA/钉钉审批',
    notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS proxy_ips (
    id TEXT PRIMARY KEY,
    proxy_code TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL DEFAULT '蛟龙家宽代理',
    plan_name TEXT NOT NULL DEFAULT '独享家宽SOCKS5-25M',
    isp_region TEXT NOT NULL DEFAULT '浙江杭州电信家宽',
    protocol TEXT NOT NULL DEFAULT 'SOCKS5' CHECK (protocol IN ('SOCKS5', 'HTTP', 'HTTPS')),
    host TEXT NOT NULL,
    port INTEGER NOT NULL,
    proxy_user TEXT NOT NULL,
    proxy_pass TEXT NOT NULL,
    exit_ip TEXT NOT NULL,
    monthly_cost_fen INTEGER NOT NULL DEFAULT 1000,
    purchased_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    connectivity_status TEXT NOT NULL DEFAULT 'online' CHECK (connectivity_status IN ('online', 'expiring', 'expired', 'offline')),
    oa_renewal_ref TEXT NOT NULL DEFAULT '待接入OA/钉钉续费',
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS proxy_renewals (
    id TEXT PRIMARY KEY,
    proxy_ip_id TEXT NOT NULL REFERENCES proxy_ips(id) ON DELETE CASCADE,
    renewed_at TEXT NOT NULL,
    months_added INTEGER NOT NULL DEFAULT 1,
    amount_fen INTEGER NOT NULL DEFAULT 1000,
    old_expires_at TEXT NOT NULL,
    new_expires_at TEXT NOT NULL,
    operator_name TEXT NOT NULL DEFAULT '',
    oa_approval_ref TEXT NOT NULL DEFAULT '待接入OA/钉钉续费'
);

CREATE TABLE IF NOT EXISTS physical_devices (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT REFERENCES legal_persons(id) ON DELETE SET NULL,
    device_code TEXT NOT NULL UNIQUE,
    device_kind TEXT NOT NULL CHECK (device_kind IN ('work_phone', 'procurement_phone', 'adspower_pc_host', 'verify_phone')),
    brand_model TEXT NOT NULL,
    serial_number TEXT NOT NULL UNIQUE,
    imei_1 TEXT NOT NULL DEFAULT '',
    imei_2 TEXT NOT NULL DEFAULT '',
    role_isolation TEXT NOT NULL CHECK (role_isolation IN ('sales_only', 'purchase_only', 'host_cluster', 'verify_shared')),
    sim_slot_1_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    sim_slot_2_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    workstation_loc TEXT NOT NULL DEFAULT '',
    custodian_staff TEXT NOT NULL DEFAULT '',
    installed_apps TEXT NOT NULL DEFAULT '',
    device_status TEXT NOT NULL DEFAULT 'active' CHECK (device_status IN ('active', 'maintenance', 'idle')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS adspower_profiles (
    id TEXT PRIMARY KEY,
    profile_code TEXT NOT NULL UNIQUE,
    ads_serial_no TEXT NOT NULL UNIQUE,
    ads_user_id TEXT NOT NULL UNIQUE,
    window_name TEXT NOT NULL,
    group_name TEXT NOT NULL,
    host_device_id TEXT NOT NULL REFERENCES physical_devices(id) ON DELETE RESTRICT,
    proxy_ip_id TEXT NOT NULL REFERENCES proxy_ips(id) ON DELETE RESTRICT,
    role_isolation TEXT NOT NULL CHECK (role_isolation IN ('sales_only', 'purchase_only', 'marketing_only')),
    fingerprint_locked INTEGER NOT NULL DEFAULT 1 CHECK (fingerprint_locked IN (0, 1)),
    cookie_backup_at TEXT NOT NULL DEFAULT '',
    profile_status TEXT NOT NULL DEFAULT 'active' CHECK (profile_status IN ('active', 'proxy_warning', 'stopped')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS platform_accounts (
    id TEXT PRIMARY KEY,
    legal_person_id TEXT NOT NULL REFERENCES legal_persons(id) ON DELETE RESTRICT,
    business_entity_id TEXT REFERENCES business_entities(id) ON DELETE SET NULL,
    platform TEXT NOT NULL CHECK (platform IN (
        'xianyu', 'taobao_buyer', 'taobao_store',
        'wechat', 'wechat_shop',
        'xiaohongshu_mkt', 'xiaohongshu_shop',
        'dianping', 'douyin', 'doushengsheng', 'doudian',
        'jd_buyer', 'jd_store'
    )),
    account_code TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    platform_login_id TEXT NOT NULL,
    account_role TEXT NOT NULL CHECK (account_role IN ('sales_only', 'purchase_only', 'marketing_only')),
    virtual_biz_usage TEXT NOT NULL DEFAULT '',
    bound_sim_id TEXT REFERENCES sim_cards(id) ON DELETE SET NULL,
    alipay_account_id TEXT REFERENCES alipay_accounts(id) ON DELETE SET NULL,
    adspower_profile_id TEXT REFERENCES adspower_profiles(id) ON DELETE SET NULL,
    proxy_ip_id TEXT REFERENCES proxy_ips(id) ON DELETE RESTRICT,
    physical_device_id TEXT REFERENCES physical_devices(id) ON DELETE SET NULL,
    lead_target_account_id TEXT REFERENCES platform_accounts(id) ON DELETE SET NULL,
    settlement_channel TEXT NOT NULL DEFAULT 'alipay_direct' CHECK (settlement_channel IN (
        'alipay_direct',
        'wechat_pay_mch',
        'douyin_pay_mch',
        'xhs_merchant',
        'jd_wallet_mch',
        'corporate_pay_deduct',
        'overseas_card_fx',
        'no_settlement'
    )),
    merchant_account_no TEXT NOT NULL DEFAULT '',
    settlement_bank_ref TEXT NOT NULL DEFAULT '',
    settlement_cycle TEXT NOT NULL DEFAULT '确认收货实时',
    commission_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (commission_rate_bps >= 0 AND commission_rate_bps <= 10000),
    deposit_fen INTEGER NOT NULL DEFAULT 0,
    deposit_source_ref TEXT NOT NULL DEFAULT '',
    frozen_balance_fen INTEGER NOT NULL DEFAULT 0,
    month_gmv_fen INTEGER NOT NULL DEFAULT 0,
    month_cost_fen INTEGER NOT NULL DEFAULT 0,
    month_refund_fen INTEGER NOT NULL DEFAULT 0,
    tax_invoice_mode TEXT NOT NULL DEFAULT '个体普票按季30万阈值合规监测',
    finance_book_code TEXT NOT NULL DEFAULT '',
    daily_quota_note TEXT NOT NULL DEFAULT '',
    operator_staff TEXT NOT NULL DEFAULT '',
    biz_major_type TEXT NOT NULL DEFAULT '',
    selling_category TEXT NOT NULL DEFAULT '',
    selling_items TEXT NOT NULL DEFAULT '',
    store_url TEXT NOT NULL DEFAULT '',
    homepage_crawl_status TEXT NOT NULL DEFAULT 'never' CHECK (homepage_crawl_status IN ('never', 'ok', 'login_required', 'failed')),
    homepage_title TEXT NOT NULL DEFAULT '',
    homepage_bio TEXT NOT NULL DEFAULT '',
    homepage_cover_url TEXT NOT NULL DEFAULT '',
    homepage_items_json TEXT NOT NULL DEFAULT '[]',
    homepage_crawled_at TEXT NOT NULL DEFAULT '',
    homepage_crawl_note TEXT NOT NULL DEFAULT '',
    account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'warming', 'restricted', 'retired')),
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS store_homepage_snapshots (
    id TEXT PRIMARY KEY,
    platform_account_id TEXT NOT NULL REFERENCES platform_accounts(id) ON DELETE CASCADE,
    store_url TEXT NOT NULL,
    crawl_status TEXT NOT NULL DEFAULT 'ok' CHECK (crawl_status IN ('ok', 'login_required', 'failed')),
    http_status INTEGER NOT NULL DEFAULT 0,
    page_title TEXT NOT NULL DEFAULT '',
    page_bio TEXT NOT NULL DEFAULT '',
    cover_url TEXT NOT NULL DEFAULT '',
    extracted_items_json TEXT NOT NULL DEFAULT '[]',
    raw_excerpt TEXT NOT NULL DEFAULT '',
    crawl_note TEXT NOT NULL DEFAULT '',
    crawled_by TEXT NOT NULL DEFAULT '',
    crawled_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_store_home_snap_pa
ON store_homepage_snapshots (platform_account_id, crawled_at DESC);

-- 核心硬约束（2026-11-28 铁律）：1 条家宽返代 IP 只给 1 个 AdsPower 浏览器窗口使用（1:1 独占）；该窗口内可挂不同平台多店，但同一个平台必须独占！
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_proxy_per_platform
ON platform_accounts (proxy_ip_id, platform)
WHERE proxy_ip_id IS NOT NULL AND account_status <> 'retired';

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_proxy_per_adspower_window
ON adspower_profiles (proxy_ip_id)
WHERE proxy_ip_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS phone_bindings (
    id TEXT PRIMARY KEY,
    sim_card_id TEXT NOT NULL REFERENCES sim_cards(id) ON DELETE CASCADE,
    target_type TEXT NOT NULL CHECK (target_type IN ('alipay', 'tax', 'annual_report', 'platform_account', 'enterprise_email')),
    target_id TEXT NOT NULL,
    target_name_snapshot TEXT NOT NULL,
    platform_or_org TEXT NOT NULL,
    binding_role TEXT NOT NULL DEFAULT '主绑定手机',
    rebind_priority TEXT NOT NULL DEFAULT 'high' CHECK (rebind_priority IN ('critical', 'high', 'normal')),
    bound_date TEXT NOT NULL DEFAULT '2026-09-10',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'rebind_todo', 'unbound')),
    notes TEXT NOT NULL DEFAULT '',
    UNIQUE (sim_card_id, target_type, target_id, binding_role)
);

-- SQLite 触发器层硬防呆（防止绕过 API 直接写库违规）
CREATE TRIGGER IF NOT EXISTS trg_alipay_validate_insert
BEFORE INSERT ON alipay_accounts
BEGIN
    SELECT CASE
        WHEN NEW.is_entity_master_fund = 1 AND NEW.trade_direction <> 'master_fund'
            THEN RAISE(ABORT, '税法与内控阻断：设为本主体主资金账号时，资金属性必须标为 master_fund（主资金池），严禁混标直接买卖！')
        WHEN NEW.corporate_pay_enabled = 1 AND NEW.trade_direction <> 'purchase_only'
            THEN RAISE(ABORT, '内控阻断：仅【采购专用账号 (purchase_only)】允许开启因公支付扣主账号余额，销售账号严禁既买又卖！')
        WHEN NEW.corporate_pay_enabled = 1 AND NEW.master_alipay_id IS NULL
            THEN RAISE(ABORT, '内控阻断：开启因公支付的采购子号必须指定同营业执照主体下的主资金账号！')
        WHEN NEW.master_alipay_id IS NOT NULL AND (
            SELECT business_entity_id FROM alipay_accounts WHERE id = NEW.master_alipay_id
        ) <> NEW.business_entity_id
            THEN RAISE(ABORT, '违反税法阻断：因公支付采购子账号与被扣款主资金账号必须属于同一个营业执照主体，严禁跨主体资金乱串！')
        WHEN NEW.master_alipay_id IS NOT NULL AND (
            SELECT is_entity_master_fund FROM alipay_accounts WHERE id = NEW.master_alipay_id
        ) <> 1
            THEN RAISE(ABORT, '内控阻断：因公支付只能挂靠本主体选定的唯一主资金账号（3选1主户）！')
    END;
END;

CREATE TRIGGER IF NOT EXISTS trg_alipay_validate_update
BEFORE UPDATE ON alipay_accounts
BEGIN
    SELECT CASE
        WHEN NEW.is_entity_master_fund = 1 AND NEW.trade_direction <> 'master_fund'
            THEN RAISE(ABORT, '税法与内控阻断：设为本主体主资金账号时，资金属性必须标为 master_fund（主资金池），严禁混标直接买卖！')
        WHEN NEW.corporate_pay_enabled = 1 AND NEW.trade_direction <> 'purchase_only'
            THEN RAISE(ABORT, '内控阻断：仅【采购专用账号 (purchase_only)】允许开启因公支付扣主账号余额，销售账号严禁既买又卖！')
        WHEN NEW.corporate_pay_enabled = 1 AND NEW.master_alipay_id IS NULL
            THEN RAISE(ABORT, '内控阻断：开启因公支付的采购子号必须指定同营业执照主体下的主资金账号！')
        WHEN NEW.master_alipay_id IS NOT NULL AND (
            SELECT business_entity_id FROM alipay_accounts WHERE id = NEW.master_alipay_id
        ) <> NEW.business_entity_id
            THEN RAISE(ABORT, '违反税法阻断：因公支付采购子账号与被扣款主资金账号必须属于同一个营业执照主体，严禁跨主体资金乱串！')
        WHEN NEW.master_alipay_id IS NOT NULL AND (
            SELECT is_entity_master_fund FROM alipay_accounts WHERE id = NEW.master_alipay_id
        ) <> 1
            THEN RAISE(ABORT, '内控阻断：因公支付只能挂靠本主体选定的唯一主资金账号（3选1主户）！')
    END;
END;

CREATE TRIGGER IF NOT EXISTS trg_platform_validate_insert
BEFORE INSERT ON platform_accounts
BEGIN
    SELECT CASE
        WHEN NEW.account_role = 'sales_only' AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT trade_direction FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> 'sales_only'
            THEN RAISE(ABORT, '买卖混用阻断：销售店铺/账号只能绑定【销售收款专用支付宝】，严禁绑定采购号或主资金池！')
        WHEN NEW.account_role = 'purchase_only' AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT trade_direction FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> 'purchase_only'
            THEN RAISE(ABORT, '买卖混用阻断：采购/买卡券账号只能绑定【采购专用支付宝（含因公支付子号）】，严禁动用销售收款账号！')
        WHEN NEW.business_entity_id IS NOT NULL AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT business_entity_id FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> NEW.business_entity_id
            THEN RAISE(ABORT, '违反税法阻断：平台店铺所属营业执照主体与结算/付款支付宝所属营业执照不一致，严禁跨主体串户！')
    END;
END;

CREATE TRIGGER IF NOT EXISTS trg_platform_validate_update
BEFORE UPDATE ON platform_accounts
BEGIN
    SELECT CASE
        WHEN NEW.account_role = 'sales_only' AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT trade_direction FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> 'sales_only'
            THEN RAISE(ABORT, '买卖混用阻断：销售店铺/账号只能绑定【销售收款专用支付宝】，严禁绑定采购号或主资金池！')
        WHEN NEW.account_role = 'purchase_only' AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT trade_direction FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> 'purchase_only'
            THEN RAISE(ABORT, '买卖混用阻断：采购/买卡券账号只能绑定【采购专用支付宝（含因公支付子号）】，严禁动用销售收款账号！')
        WHEN NEW.business_entity_id IS NOT NULL AND NEW.alipay_account_id IS NOT NULL AND (
            SELECT business_entity_id FROM alipay_accounts WHERE id = NEW.alipay_account_id
        ) <> NEW.business_entity_id
            THEN RAISE(ABORT, '违反税法阻断：平台店铺所属营业执照主体与结算/付款支付宝所属营业执照不一致，严禁跨主体串户！')
    END;
END;
"""


def seed_database(conn: sqlite3.Connection) -> None:
    cur = conn.cursor()

    # 1. 签约委托客户（1号主力委托客户：林建国 41岁(<60)个人采购配额2个；2号委托客户：王雅琴 63岁(>=60)个人采购配额3个）
    legal_persons = [
        (
            "lp-ljg", "林建国", "33010619850819421X", 1985, 2, "13857126201", "浙江杭州·拱墅区",
            "10分钟内响应人脸/税务扫码", "AGR-ANCHOR-2026-001", "2028-09-15", "active",
            "主力签约委托客户（41岁，<60岁留1个个人支付宝自用，可出2个个人支付宝挂实物因公采购）；名下4主体/14企支/全品类店群"
        ),
        (
            "lp-wyq", "王雅琴", "330212196304120846", 1963, 3, "15968180401", "浙江宁波·鄞州区",
            "30分钟内响应刷脸", "AGR-ANCHOR-2026-002", "2027-12-31", "active",
            "二号签约委托客户（63岁，60岁以上客户可提供全部3个个人支付宝用于采购因公扣款对照演示）"
        ),
    ]
    cur.executemany(
        """INSERT INTO legal_persons
           (id, name, id_card_no, birth_year, personal_alipay_quota, primary_phone, residence_city, face_verify_sla, agency_contract_no, contract_expires_at, status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
        legal_persons,
    )

    # 2. 营业执照主体：林建国名下 4 个营业执照主体（个体户无转账API用资金管家同执照归集；仅有限公司有API转账；实物类执照需拆个人采购因公付）+ 王雅琴 1 个主体
    entities = [
        (
            "ent-ljg-01", "lp-ljg", "ENT-LJG-01", "杭州市拱墅区青川数智商贸商行（个体工商户）",
            "92330105MA2K8R101X", "individual_business", "杭州市拱墅区市场监督管理局",
            "2026-05-12", "浙江省杭州市拱墅区莫干山路789号301-1室",
            "互联网销售；软件销售；日用百货销售；单用途商业预付卡代理销售；电子产品销售",
            "fund_manager_pool", 0, "active", 4,
            "林建国1号个体户执照（虚拟餐饮茶饮券）：无转账API，使用支付宝「资金管家·账户集」归集至主池并开因公付"
        ),
        (
            "ent-ljg-02", "lp-ljg", "ENT-LJG-02", "杭州市西湖区云栖严选电子商务工作室",
            "92330106MA2K9B202L", "individual_business", "杭州市西湖区市场监督管理局",
            "2026-05-18", "浙江省杭州市西湖区文三路478号502-8室",
            "互联网销售；信息技术咨询服务；数字文化创意内容应用服务；二手日用百货销售",
            "fund_manager_pool", 1, "active", 4,
            "林建国2号个体户执照（实物3C数码专营）：实物业务拆分采购/销售，资金管家汇入主池后供个人支付宝因公采购扣款"
        ),
        (
            "ent-ljg-03", "lp-ljg", "ENT-LJG-03", "杭州星澜数字权益科技有限公司",
            "91330108MA2L0C3036", "company", "杭州市高新区（滨江）市场监督管理局",
            "2026-06-03", "浙江省杭州市滨江区长河街道网商路599号2幢411室",
            "技术服务、开发；虚拟数字权益分发；计算机软硬件零售；互联网销售",
            "api_transfer", 0, "active", 3,
            "林建国3号有限公司执照（服务·CAD与AI设计）：具备支付宝开放平台转账 API 权限，支持对公及同主体 API 自动资金归集"
        ),
        (
            "ent-ljg-04", "lp-ljg", "ENT-LJG-04", "杭州市余杭区溪谷优选百货经营部",
            "92330110MA2L1D404W", "individual_business", "杭州市余杭区市场监督管理局",
            "2026-06-15", "浙江省杭州市余杭区五常街道文一西路998号605室",
            "互联网销售；办公用品销售；电子专用设备销售；商务代理代办服务",
            "fund_manager_pool", 0, "active", 3,
            "林建国4号个体户执照（虚拟影音生活券）：个体户无API转账，走资金管家账户集同主体归集"
        ),
        (
            "ent-wyq-01", "lp-wyq", "ENT-WYQ-01", "宁波市鄞州区山屿优选数码商行",
            "92330212MA2M5E5019", "individual_business", "宁波市鄞州区市场监督管理局",
            "2026-07-20", "浙江省宁波市鄞州区首南街道天童南路666号",
            "互联网销售；通讯设备销售；电子产品销售",
            "fund_manager_pool", 1, "active", 3,
            "王雅琴1号个体户执照（63岁 >=60岁示范）：资金管家汇入主池开因公付，下挂3个个人采购支付宝满配额采购"
        ),
    ]
    cur.executemany(
        """INSERT INTO business_entities
           (id, legal_person_id, entity_code, entity_name, uscc, entity_type, registration_authority,
            established_date, registered_address, business_scope, fund_pooling_mode, needs_procurement_split, license_status, target_store_slots, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        entities,
    )

    # 3. 运营商「一主4副」动态配额表（展现原有存量卡占用额度，如移动已有1张只能开4张、联通已有1张只能开4张、电信已有2张只能开3张）
    carrier_quotas = [
        ("cq-ljg-cm", "lp-ljg", "林建国", "33010619850819421X", "客户法人本人", "中国移动", 5, 1, "2026-09-02", "客户本人原自用移动卡1张，配合受托运营仅可新办4张（1主3副）"),
        ("cq-ljg-cu", "lp-ljg", "林建国", "33010619850819421X", "客户法人本人", "中国联通", 5, 1, "2026-09-02", "客户本人原自用联通卡1张，配合受托运营仅可新办4张（1主3副）"),
        ("cq-ljg-ct", "lp-ljg", "林建国", "33010619850819421X", "客户法人本人", "中国电信", 5, 2, "2026-09-02", "客户本人原家庭宽带绑电信卡2张，仅可新办3张（1主2副）；且一证通查总卡数逼近行业软上限，超额需另签第三方授权合约卡"),
        ("cq-wyq-cu", "lp-wyq", "王雅琴", "330212196304120846", "二号委托客户", "中国联通", 5, 1, "2026-09-10", "原有1张联通卡，剩余可开4张"),
    ]
    cur.executemany(
        """INSERT INTO carrier_quotas
           (id, legal_person_id, holder_name, holder_id_card, holder_role, carrier, statutory_limit, existing_personal_cards, yztc_verified_date, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?)""",
        carrier_quotas,
    )

    # 4. 手机卡池 & 话费台账（1号委托客户林建国名下可办 4+4+3=11 张客户实名卡 + 5 张第三方授权合约卡，外加2号委托客户王雅琴 2 张 = 18 张）
    # 包含：主副卡共享话费、独立话费、低余额预警、外部合约卡即将到期换绑预警！
    sims = [
        # 林建国 - 中国移动（原有1张已占坑，公司开满4张：1主+3副）
        ("sim-01", "lp-ljg", "13857126201", "中国移动", "浙江杭州", "898600D219261000001", "company_master", None, "林建国", "客户法人本人", "周安", "independent", "移动5G畅享主卡套餐(含3副卡共享池)", 5900, 1, 18650, 5000, "2026-11-01", 20000, "2027-01-01", 0, "", "", "", 30, "active", "移动主卡：统付 sim-02~04 三张副卡月租；绑税局1/2与企支主户1"),
        ("sim-02", "lp-ljg", "13857126202", "中国移动", "浙江杭州", "898600D219261000002", "company_sub", "sim-01", "林建国", "客户法人本人", "陈晓雯", "shared_master", "移动副卡1(随主卡13857126201扣10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "随sim-01主卡统付话费；插工作机DEV-PH-02"),
        ("sim-03", "lp-ljg", "13857126203", "中国移动", "浙江杭州", "898600D219261000003", "company_sub", "sim-01", "林建国", "客户法人本人", "陈晓雯", "shared_master", "移动副卡2(随主卡扣10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "随sim-01主卡统付话费；插工作机DEV-PH-03"),
        ("sim-04", "lp-ljg", "13857126204", "中国移动", "浙江杭州", "898600D219261000004", "company_sub", "sim-01", "林建国", "客户法人本人", "李航", "shared_master", "移动副卡3(随主卡扣10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "随sim-01主卡统付话费；用于采购与买券账号绑定"),

        # 林建国 - 中国联通（原有1张已占坑，公司开满4张：1主+3副，注意主卡余额偏低预警！）
        ("sim-05", "lp-ljg", "15657183101", "中国联通", "浙江杭州", "8986012680100000105", "company_master", None, "林建国", "客户法人本人", "周安", "independent", "联通冰激凌主卡(带3副卡)", 3900, 5, 2150, 5000, "2026-10-05", 10000, "2026-11-18", 0, "", "", "", 30, "low_balance", "【话费预警】主卡+3副卡合计月扣69元，当前仅剩21.50元，下期扣费前需充值！"),
        ("sim-06", "lp-ljg", "15657183102", "中国联通", "浙江杭州", "8986012680100000106", "company_sub", "sim-05", "林建国", "客户法人本人", "赵宇", "shared_master", "联通副卡1(随主卡15657183101扣10元/月)", 1000, 5, 0, 0, "2026-10-05", 0, "2026-11-18", 0, "", "", "", 30, "active", "随联通主卡扣费"),
        ("sim-07", "lp-ljg", "15657183103", "中国联通", "浙江杭州", "8986012680100000107", "company_sub", "sim-05", "林建国", "客户法人本人", "赵宇", "shared_master", "联通副卡2(随主卡扣10元/月)", 1000, 5, 0, 0, "2026-10-05", 0, "2026-11-18", 0, "", "", "", 30, "active", "随联通主卡扣费"),
        ("sim-08", "lp-ljg", "15657183104", "中国联通", "浙江杭州", "8986012680100000108", "company_sub", "sim-05", "林建国", "客户法人本人", "李航", "shared_master", "联通副卡3(随主卡扣10元/月)", 1000, 5, 0, 0, "2026-10-05", 0, "2026-11-18", 0, "", "", "", 30, "active", "采购专用联通副卡"),

        # 林建国 - 中国电信（原有2张已占坑，公司仅能开3张：1主+2副）
        ("sim-09", "lp-ljg", "18957198801", "中国电信", "浙江杭州", "8986032690100000209", "company_master", None, "林建国", "客户法人本人", "周安", "independent", "电信十全十美主卡(带2副卡)", 4900, 1, 14200, 5000, "2026-11-01", 15000, "2027-01-01", 0, "", "", "", 30, "active", "绑3号/4号税局与企支主户3/4"),
        ("sim-10", "lp-ljg", "18957198802", "中国电信", "浙江杭州", "8986032690100000210", "company_sub", "sim-09", "林建国", "客户法人本人", "林婷", "shared_master", "电信副卡1(随主卡扣10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "插DEV-PH-10"),
        ("sim-11", "lp-ljg", "18957198803", "中国电信", "浙江杭州", "8986032690100000211", "company_sub", "sim-09", "林建国", "客户法人本人", "林婷", "shared_master", "电信副卡2(随主卡扣10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "插DEV-PH-11"),

        # 第三方授权合约卡（5张：按通信授权协议配置给林建国受托店群使用，带有明确合约期、换绑预警和独立话费台账！）
        ("sim-12", "lp-ljg", "13588047712", "中国移动", "浙江嘉兴", "898600E226000000312", "external_contract", None, "沈志强(授权通信协办A)", "授权通信协办供卡", "陈晓雯", "independent", "移动8元保号自由选套餐", 800, 10, 1200, 2000, "2026-09-10", 5000, "2026-11-20", 1, "沈志强·半年期通信授权托管协议", "2026-06-01", "2026-11-30", 30, "contract_expiring", "【紧急：16天后合约到期+余额仅12元】需在11月30日前把绑定的闲鱼12店、小红书号、点评号迁移至新卡！"),
        ("sim-13", "lp-ljg", "13735892213", "中国移动", "浙江绍兴", "898600E226000000313", "external_contract", None, "沈志强(授权通信协办A)", "授权通信协办供卡", "赵宇", "independent", "移动19元青春卡", 1900, 15, 6400, 2500, "2026-10-15", 10000, "2027-01-15", 1, "沈志强·半年期通信授权托管协议", "2026-06-15", "2026-12-10", 30, "contract_expiring", "【26天后合约到期】已进入30天换绑预警期，请提前准备接替卡"),
        ("sim-14", "lp-ljg", "15558139914", "中国联通", "浙江湖州", "898601E226000000314", "external_contract", None, "韩梅(授权通信协办B)", "授权通信协办供卡", "林婷", "independent", "联通8元保号卡", 800, 1, 5600, 2000, "2026-10-01", 8000, "2027-03-01", 1, "韩梅·一年期通信授权托管协议", "2026-08-01", "2027-07-31", 30, "active", "外部合约稳定期；绑闲鱼14店+小红书小店客服+抖音买券"),
        ("sim-15", "lp-ljg", "18057165515", "中国电信", "浙江杭州", "898603E226000000315", "external_contract", None, "韩梅(授权通信协办B)", "授权通信协办供卡", "李航", "independent", "电信5元无忧卡", 500, 1, 4500, 2000, "2026-10-01", 5000, "2027-04-01", 1, "韩梅·一年期通信授权托管协议", "2026-08-01", "2027-07-31", 30, "active", "虚拟产品买卡券专用接码卡（大众点评/抖省省/抖音团购）"),
        ("sim-16", "lp-ljg", "19857106616", "中国移动", "浙江杭州", "898600E226000000316", "external_contract", None, "吴建平(授权通信协办C)", "授权通信协办供卡", "李航", "independent", "移动18元飞享卡", 1800, 20, 900, 2500, "2026-09-20", 5000, "2026-11-19", 1, "吴建平·一年期通信授权托管协议", "2026-09-01", "2027-08-31", 30, "low_balance", "【话费告警】当前仅剩9.00元，不足本月20日扣除18元月租，停机将导致绑定的买券号失联！"),

        # 王雅琴（二号委托客户受托卡）
        ("sim-17", "lp-wyq", "15968180401", "中国联通", "浙江宁波", "8986012680200000401", "company_master", None, "王雅琴", "二号委托客户", "赵宇", "independent", "联通39元主卡", 3900, 1, 11200, 4000, "2026-11-01", 15000, "2027-01-01", 0, "", "", "", 30, "active", "二号委托客户主卡"),
        ("sim-18", "lp-wyq", "15968180402", "中国联通", "浙江宁波", "8986012680200000402", "company_sub", "sim-17", "王雅琴", "二号委托客户", "李航", "shared_master", "联通副卡(随主卡10元/月)", 1000, 1, 0, 0, "2026-11-01", 0, "2027-01-01", 0, "", "", "", 30, "active", "二号委托客户采购副卡"),
    ]
    cur.executemany(
        """INSERT INTO sim_cards
           (id, legal_person_id, phone_number, carrier, region_city, iccid, card_category, master_sim_id,
            real_name_holder, holder_relation, custodian_staff, billing_mode, plan_name, monthly_rent_fen,
            billing_day, balance_fen, low_balance_threshold_fen, last_recharge_date, last_recharge_fen,
            next_recharge_due, is_external, external_vendor, contract_start_date, contract_end_date,
            rebind_lead_days, sim_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        sims,
    )

    # 话费流水台账样本
    fee_records = [
        ("sfr-01", "sim-01", "2026-11-01", "recharge", 20000, 27550, "周安", "人工登记（待接OA/钉钉）", "待接入OA/钉钉审批", "移动主卡+3副卡季度预存话费"),
        ("sfr-02", "sim-01", "2026-11-01", "monthly_rent", -8900, 18650, "系统月结账单", "运营商账单核减", "-", "扣除11月主卡59元+3张副卡30元"),
        ("sfr-03", "sim-05", "2026-11-05", "monthly_rent", -6900, 2150, "系统月结账单", "运营商账单核减", "-", "扣除联通主卡39元+3张副卡30元，余额跌破预警线"),
        ("sfr-04", "sim-09", "2026-11-01", "recharge", 15000, 21100, "周安", "人工登记（待接OA/钉钉）", "待接入OA/钉钉审批", "电信主副卡充值"),
        ("sfr-05", "sim-09", "2026-11-01", "monthly_rent", -6900, 14200, "系统月结账单", "运营商账单核减", "-", "扣除电信主卡49元+2副卡20元"),
        ("sfr-06", "sim-12", "2026-11-10", "monthly_rent", -800, 1200, "系统月结账单", "运营商账单核减", "-", "外部卡保号月租扣款，合约月底到期"),
        ("sfr-07", "sim-16", "2026-10-20", "monthly_rent", -1800, 900, "系统月结账单", "运营商账单核减", "-", "余额仅9元，11月20日扣租前急需充值"),
    ]
    cur.executemany(
        """INSERT INTO sim_fee_records
           (id, sim_card_id, occurred_date, change_type, amount_fen, balance_after_fen, operator_name, payment_source, oa_approval_ref, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?)""",
        fee_records,
    )

    # 5. 4个税务局登记信息（林建国4本营业执照 1:1 对应4个税务局独立登记 + 王雅琴1个）
    tax_regs = [
        ("tax-ljg-01", "ent-ljg-01", "国家税务总局杭州市拱墅区税务局", "小规模纳税人", "查账征收", "按季申报", "林建国 / 桐新代账", "sim-01", "2026-Q4", 24860000, 30000000, "warning", "2027-01-15", "TAX-GS-2026Q3-8821", "本季销售额24.86万，已达小规模按季30万法定阈值的82.9%，请提前提醒委托客户及代账会计做好纳税申报与税金预留！"),
        ("tax-ljg-02", "ent-ljg-02", "国家税务总局杭州市西湖区税务局", "小规模纳税人", "查账征收", "按季申报", "林建国 / 桐新代账", "sim-05", "2026-Q4", 16420000, 30000000, "filed", "2027-01-15", "TAX-XH-2026Q3-4410", "Q3已完税清卡，Q4累计16.42万，额度健康"),
        ("tax-ljg-03", "ent-ljg-03", "国家税务总局杭州市滨江区税务局", "小规模纳税人", "查账征收", "按季申报", "周安(办税员)", "sim-09", "2026-Q4", 19300000, 30000000, "filed", "2027-01-15", "TAX-BJ-2026Q3-5902", "有限公司主体，独立建账核算，严禁个体户资金串入"),
        ("tax-ljg-04", "ent-ljg-04", "国家税务总局杭州市余杭区税务局", "小规模纳税人", "查账征收", "按季申报", "周安(办税员)", "sim-09", "2026-Q4", 11850000, 30000000, "pending", "2027-01-15", "TAX-YH-2026Q3-3194", "余杭主体当季个税零申报待月度确认"),
        ("tax-wyq-01", "ent-wyq-01", "国家税务总局宁波市鄞州区税务局", "小规模纳税人", "查账征收", "按季申报", "王雅琴", "sim-17", "2026-Q4", 6200000, 30000000, "filed", "2027-01-15", "TAX-YZ-2026Q3-1028", "正常申报"),
    ]
    cur.executemany(
        """INSERT INTO tax_registrations
           (id, business_entity_id, tax_bureau_name, taxpayer_type, collection_mode, filing_cycle,
            tax_officer_name, bound_sim_id, current_period, quarter_sales_fen, quarter_exempt_limit_fen,
            filing_status, next_due_date, receipt_no, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        tax_regs,
    )

    # 6. 4个工商管理局年报信息（林建国4本营业执照各自独立年报记录 + 王雅琴1个）
    annual_reports = [
        ("ar-ljg-01", "ent-ljg-01", 2026, "杭州市拱墅区市场监督管理局", "2027-01-01 ~ 2027-06-30", "林建国", "sim-01", "publicized", "2026-06-18", "NB-330105-2025-99201", "开业当年及上年度公示核验正常，下期2027年1月开启填报"),
        ("ar-ljg-02", "ent-ljg-02", 2026, "杭州市西湖区市场监督管理局", "2027-01-01 ~ 2027-06-30", "林建国", "sim-05", "publicized", "2026-06-18", "NB-330106-2025-77412", "国家企业信用信息公示系统状态正常"),
        ("ar-ljg-03", "ent-ljg-03", 2026, "杭州市高新区（滨江）市场监督管理局", "2027-01-01 ~ 2027-06-30", "周安", "sim-09", "pending", "", "", "2026年6月新设有限公司，须在2027-01-01至06-30完成首次工商年报公示"),
        ("ar-ljg-04", "ent-ljg-04", 2026, "杭州市余杭区市场监督管理局", "2027-01-01 ~ 2027-06-30", "周安", "sim-09", "pending", "", "", "2026年6月新设个体户，须在2027上半年完成首次工商年报，谨防列异影响网店亮照"),
        ("ar-wyq-01", "ent-wyq-01", 2026, "宁波市鄞州区市场监督管理局", "2027-01-01 ~ 2027-06-30", "王雅琴", "sim-17", "pending", "", "", "2026新设待明年一季度首报"),
    ]
    cur.executemany(
        """INSERT INTO annual_reports
           (id, business_entity_id, report_year, aic_bureau_name, window_period, liaison_name,
            liaison_sim_id, report_status, submitted_date, publicity_receipt_no, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
        annual_reports,
    )

    # 7. 支付宝台账（林建国 14 个 + 王雅琴 5 个 + 1 个在建 = 20）
    # 严格遵守：
    # - 有限公司(ENT-LJG-03)支持开放平台转账 API；个体户无 API 转账，使用支付宝「资金管家 · 账户集管理」汇入同营业执照主池
    # - 主体主资金池（master_fund）开通「因公支付」供采购专用号扣款；严禁跨营业执照串户、严禁既买又卖
    # - 实物商品执照(ENT-LJG-02)拆出个人采购支付宝：未满60岁客户上限2个(留1自用)，60岁以上客户(如王雅琴63岁)上限3个
    alipays = [
        # === 主体 1（青川数智 · 个体户虚拟卡券：4个企业支付宝 = 资金管家汇入主池 + 2销售 + 1因公采购）===
        ("ali-01", "lp-ljg", "ent-ljg-01", "ALI-E1-M1", "青川数智·企支主资金号(1号)", "e1_master@qingchuan-ops.cn", "2088702611000101", "enterprise", "fund_manager_pool", "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, "sim-01", "招商银行杭州莫干山支行", "6225885710002864", 4680000, 8000000, 3320000, "已授权日账单", "active", "【主体1·个体户资金管家归集主池】个体户无API转账，通过商家中心「资金管家·账户集」将同执照收款汇入本主池后开因公付"),
        ("ali-02", "lp-ljg", "ent-ljg-01", "ALI-E1-S1", "青川数智·企支销售1号", "e1_sales01@qingchuan-ops.cn", "2088702611000102", "enterprise", "fund_manager_pool", "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, "sim-02", "招商银行杭州莫干山支行", "6225885710002864", 1924000, 6840000, 4916000, "已授权日账单", "active", "纯销售收款户：承接闲鱼1/2店及青川微信小店回款，严禁任何采购付款"),
        ("ali-03", "lp-ljg", "ent-ljg-01", "ALI-E1-S2", "青川数智·企支销售2号", "e1_sales02@qingchuan-ops.cn", "2088702611000103", "enterprise", "fund_manager_pool", "主体3大资金户③[销售]", "sales_only", 0, 0, None, 0, "sim-03", "招商银行杭州莫干山支行", "6225885710002864", 1450000, 5120000, 3670000, "已授权日账单", "active", "纯销售收款户：承接闲鱼3/4店及青川小红书小店回款"),
        ("ali-04", "lp-ljg", "ent-ljg-01", "ALI-E1-P1", "青川数智·企支采购子号(因公付)", "e1_buy01@qingchuan-ops.cn", "2088702611000104", "enterprise", "fund_manager_pool", "主体扩展子号[因公采购]", "purchase_only", 0, 1, "ali-01", 2000000, "sim-04", "", "", 0, 0, 3320000, "已授权日账单", "active", "虚拟卡券纯采购号：因公付直扣同执照主池 ALI-E1-M1"),

        # === 主体 2（云栖严选 · 个体户实物3C数码：资金管家归集主池 + 2销售 + 1个人采购支付宝[因公付]）===
        ("ali-05", "lp-ljg", "ent-ljg-02", "ALI-E2-M1", "云栖严选·企支主资金号(1号)", "e2_master@qingchuan-ops.cn", "2088702611000201", "enterprise", "fund_manager_pool", "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, "sim-05", "工商银行杭州文三路支行", "6222021202009031", 3850000, 6000000, 2150000, "已授权日账单", "active", "【主体2·实物资金管家归集主池】个体户无API转账，通过「资金管家」把销售回款汇入本主池并开通因公付，供个人采购支付宝扣款"),
        ("ali-06", "lp-ljg", "ent-ljg-02", "ALI-E2-S1", "云栖严选·企支销售1号", "e2_sales01@qingchuan-ops.cn", "2088702611000202", "enterprise", "fund_manager_pool", "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, "sim-06", "工商银行杭州文三路支行", "6222021202009031", 2280000, 7230000, 4950000, "已授权日账单", "active", "实物销售收款户：承接闲鱼5/6店及云栖淘宝网店货款，经资金管家归集进 ALI-E2-M1"),
        ("ali-07", "lp-ljg", "ent-ljg-02", "ALI-E2-S2", "云栖严选·企支销售2号", "e2_sales02@qingchuan-ops.cn", "2088702611000203", "enterprise", "fund_manager_pool", "主体3大资金户③[销售]", "sales_only", 0, 0, None, 0, "sim-07", "工商银行杭州文三路支行", "6222021202009031", 1630000, 4890000, 3260000, "已授权日账单", "active", "实物销售收款户：承接闲鱼7/8店及云栖抖店结算"),
        ("ali-08", "lp-ljg", "ent-ljg-02", "ALI-E2-P1", "林建国·个人采购支付宝1号(实物因公付)", "ljg_buy01@qingchuan-ops.cn", "2088702611000204", "personal_procurement", "fund_manager_pool", "实物个人采购户(1/2)", "purchase_only", 0, 1, "ali-05", 1500000, "sim-08", "", "", 0, 0, 2150000, "已授权日账单", "active", "实物个人采购支付宝（林建国41岁配额1/2，留1个个人户自用）：签约同主体因公支付直扣主池 ALI-E2-M1"),

        # === 主体 3（星澜数字有限公司 · 服务类：唯一支持开放平台转账 API！）===
        ("ali-09", "lp-ljg", "ent-ljg-03", "ALI-E3-M1", "星澜数字·企支主资金号(对公)", "e3_master@qingchuan-ops.cn", "2088702611000301", "enterprise", "api_transfer", "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, "sim-09", "建设银行杭州滨江支行(对公户)", "33050161822700001852", 6420000, 9000000, 2580000, "已授权日账单", "active", "【主体3·有限公司转账API主池】支持支付宝开放平台单笔/批量转账API自动归集，供同主体 ALI-E3-P1 因公扣款"),
        ("ali-10", "lp-ljg", "ent-ljg-03", "ALI-E3-S1", "星澜数字·企支销售号", "e3_sales01@qingchuan-ops.cn", "2088702611000302", "enterprise", "api_transfer", "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, "sim-10", "建设银行杭州滨江支行(对公户)", "33050161822700001852", 3190000, 8150000, 4960000, "已授权日账单", "active", "纯销售收款户：支持有限公司转账API定时归集至 ALI-E3-M1"),
        ("ali-11", "lp-ljg", "ent-ljg-03", "ALI-E3-P1", "星澜数字·企支采购子号(因公付)", "e3_buy01@qingchuan-ops.cn", "2088702611000303", "enterprise", "api_transfer", "主体3大资金户③[因公采购]", "purchase_only", 0, 1, "ali-09", 3000000, "sim-15", "", "", 0, 0, 2580000, "已授权日账单", "active", "纯采购账号：签约因公付扣同主体主池 ALI-E3-M1"),

        # === 主体 4（溪谷优选 · 个体户虚拟生活券）===
        ("ali-12", "lp-ljg", "ent-ljg-04", "ALI-E4-M1", "溪谷优选·企支主资金号", "e4_master@qingchuan-ops.cn", "2088702611000401", "enterprise", "fund_manager_pool", "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, "sim-09", "农业银行杭州未来科技城支行", "6228480328765519", 2740000, 4500000, 1760000, "手工导账单", "active", "【主体4·个体户资金管家归集主池】同执照收款经资金管家归集入池"),
        ("ali-13", "lp-ljg", "ent-ljg-04", "ALI-E4-S1", "溪谷优选·企支销售号", "e4_sales01@qingchuan-ops.cn", "2088702611000402", "enterprise", "fund_manager_pool", "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, "sim-11", "农业银行杭州未来科技城支行", "6228480328765519", 1580000, 4290000, 2710000, "手工导账单", "active", "纯销售收款户：承接闲鱼12/13/14店及溪谷小红书小店结算"),
        ("ali-14", "lp-ljg", "ent-ljg-04", "ALI-E4-P1", "溪谷优选·企支采购子号(因公付)", "e4_buy01@qingchuan-ops.cn", "2088702611000403", "enterprise", "fund_manager_pool", "主体3大资金户③[因公采购]", "purchase_only", 0, 1, "ali-12", 1500000, "sim-16", "", "", 0, 0, 1760000, "手工导账单", "active", "纯采购账号：因公付扣同主体主池 ALI-E4-M1"),

        # === 王雅琴主体（63岁 >=60岁客户示范：资金管家主池 + 销售户 + 满配3个个人采购支付宝因公付）===
        ("ali-15", "lp-wyq", "ent-wyq-01", "ALI-WYQ-M1", "山屿优选·企支主资金号", "wyq_master@qingchuan-ops.cn", "2088702611000501", "enterprise", "fund_manager_pool", "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, "sim-17", "宁波银行鄞州支行", "6227183302006618", 2100000, 3000000, 900000, "已授权日账单", "active", "王雅琴主体资金管家归集主池（开通因公付，支撑3个个人支付宝采购扣款）"),
        ("ali-16", "lp-wyq", "ent-wyq-01", "ALI-WYQ-S1", "山屿优选·企支销售号", "wyq_sales01@qingchuan-ops.cn", "2088702611000502", "enterprise", "fund_manager_pool", "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, "sim-17", "宁波银行鄞州支行", "6227183302006618", 1340000, 2980000, 1640000, "已授权日账单", "active", "王雅琴纯销售收款户（资金管家汇入主池）"),
        ("ali-17", "lp-wyq", "ent-wyq-01", "ALI-WYQ-P1", "王雅琴·个人采购支付宝1号(60+因公付)", "wyq_buy01@qingchuan-ops.cn", "2088702611000503", "personal_procurement", "fund_manager_pool", "个人采购户(1/3)", "purchase_only", 0, 1, "ali-15", 1000000, "sim-18", "", "", 0, 0, 900000, "已授权日账单", "active", "王雅琴63岁(>=60岁)个人采购支付宝 1/3：因公支付直扣 ALI-WYQ-M1"),
        ("ali-19", "lp-wyq", "ent-wyq-01", "ALI-WYQ-P2", "王雅琴·个人采购支付宝2号(60+因公付)", "wyq_buy02@qingchuan-ops.cn", "2088702611000504", "personal_procurement", "fund_manager_pool", "个人采购户(2/3)", "purchase_only", 0, 1, "ali-15", 1000000, "sim-18", "", "", 0, 0, 420000, "已授权日账单", "active", "王雅琴63岁(>=60岁)个人采购支付宝 2/3：因公支付直扣 ALI-WYQ-M1"),
        ("ali-20", "lp-wyq", "ent-wyq-01", "ALI-WYQ-P3", "王雅琴·个人采购支付宝3号(60+因公付)", "wyq_buy03@qingchuan-ops.cn", "2088702611000505", "personal_procurement", "fund_manager_pool", "个人采购户(3/3)", "purchase_only", 0, 1, "ali-15", 1000000, "sim-18", "", "", 0, 0, 260000, "已授权日账单", "active", "王雅琴63岁(>=60岁)个人采购支付宝 3/3：60岁以上满配第3个个人采购号"),
    ]
    cur.executemany(
        """INSERT INTO alipay_accounts
           (id, legal_person_id, business_entity_id, account_code, account_name, login_email, alipay_uid,
            account_ownership, pooling_mode, entity_fund_slot, trade_direction, is_entity_master_fund, corporate_pay_enabled, master_alipay_id,
            daily_limit_fen, bound_sim_id, settlement_bank, settlement_card_no, balance_fen,
            month_inflow_fen, month_outflow_fen, bill_sync_status, account_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        alipays,
    )

    # 8. 家宽代理 IP 台账（¥10/月 SOCKS5 住宅家宽代理，严格遵循：1条家宽=只绑1个AdsPower浏览器窗口；该窗口内可开多个不同平台店铺，严禁同平台多店！）
    proxies = [
        ("px-01", "IP-HZ-01", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz01.jl-resi.net", 21001, "anch_hz01", "Jk9#mP2x01", "115.236.48.101", 1000, "2026-10-18", "2026-11-17", "expiring", "待接入OA/钉钉续费", "【3天后到期！】1:1 独占绑给 ADS-001 窗口（窗内多平台：闲鱼1店 + 微信小店1 + 小红书小店1）"),
        ("px-02", "IP-HZ-02", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz02.jl-resi.net", 21002, "anch_hz02", "Jk9#mP2x02", "115.236.48.118", 1000, "2026-10-20", "2026-11-19", "expiring", "待接入OA/钉钉续费", "【5天后到期！】1:1 独占绑给 ADS-002 窗口（闲鱼2店）"),
        ("px-03", "IP-HZ-03", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·联通家宽", "SOCKS5", "hz03.jl-resi.net", 21003, "anch_hz03", "Jk9#mP2x03", "124.160.72.43", 1000, "2026-11-01", "2026-12-01", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-003 窗口（闲鱼3店）"),
        ("px-04", "IP-HZ-04", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·联通家宽", "SOCKS5", "hz04.jl-resi.net", 21004, "anch_hz04", "Jk9#mP2x04", "124.160.72.89", 1000, "2026-11-01", "2026-12-01", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-004 窗口（闲鱼4店）"),
        ("px-05", "IP-JX-05", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江嘉兴·电信家宽", "SOCKS5", "jx05.jl-resi.net", 21005, "anch_jx05", "Jk9#mP2x05", "183.159.22.15", 1000, "2026-11-02", "2026-12-02", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-005 窗口（窗内多平台：闲鱼5店 + 云栖淘宝网店）"),
        ("px-06", "IP-JX-06", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江嘉兴·电信家宽", "SOCKS5", "jx06.jl-resi.net", 21006, "anch_jx06", "Jk9#mP2x06", "183.159.22.67", 1000, "2026-11-02", "2026-12-02", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-006 窗口（窗内多平台：闲鱼6店 + 云栖抖店）"),
        ("px-07", "IP-JX-07", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江嘉兴·移动家宽", "SOCKS5", "jx07.jl-resi.net", 21007, "anch_jx07", "Jk9#mP2x07", "112.17.104.31", 1000, "2026-11-05", "2026-12-05", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-007 窗口（闲鱼7店）"),
        ("px-08", "IP-JX-08", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江嘉兴·移动家宽", "SOCKS5", "jx08.jl-resi.net", 21008, "anch_jx08", "Jk9#mP2x08", "112.17.104.92", 1000, "2026-11-05", "2026-12-05", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-008 窗口（闲鱼8店，同窗可再挂非闲鱼平台店铺）"),
        ("px-09", "IP-HZ-09", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz09.jl-resi.net", 21009, "anch_hz09", "Jk9#mP2x09", "115.236.51.14", 1000, "2026-11-06", "2026-12-06", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-009 窗口（窗内多平台：闲鱼9店 + 星澜京东网店 + 星澜微信小店）"),
        ("px-10", "IP-HZ-10", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz10.jl-resi.net", 21010, "anch_hz10", "Jk9#mP2x10", "115.236.51.78", 1000, "2026-11-06", "2026-12-06", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-010 窗口（闲鱼10店）"),
        ("px-11", "IP-HZ-11", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·联通家宽", "SOCKS5", "hz11.jl-resi.net", 21011, "anch_hz11", "Jk9#mP2x11", "124.160.75.19", 1000, "2026-11-08", "2026-12-08", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-011 窗口（闲鱼11店）"),
        ("px-12", "IP-SX-12", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江绍兴·电信家宽", "SOCKS5", "sx12.jl-resi.net", 21012, "anch_sx12", "Jk9#mP2x12", "60.190.118.44", 1000, "2026-10-13", "2026-11-13", "expired", "待接入OA/钉钉续费", "【高危：昨日已过期！】1:1 绑给 ADS-012 窗口，严禁删除该代理记录（防AdsPower回退本机直连），请立即续费恢复！"),
        ("px-13", "IP-SX-13", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江绍兴·电信家宽", "SOCKS5", "sx13.jl-resi.net", 21013, "anch_sx13", "Jk9#mP2x13", "60.190.118.85", 1000, "2026-11-10", "2026-12-10", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-013 窗口（窗内多平台：闲鱼13店 + 溪谷小红书小店）"),
        ("px-14", "IP-HU-14", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江湖州·联通家宽", "SOCKS5", "hu14.jl-resi.net", 21014, "anch_hu14", "Jk9#mP2x14", "101.68.92.53", 1000, "2026-11-10", "2026-12-10", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-014 窗口（闲鱼14店）"),
        ("px-15", "IP-NB-15", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江宁波·电信家宽", "SOCKS5", "nb15.jl-resi.net", 21015, "anch_nb15", "Jk9#mP2x15", "183.134.60.27", 1000, "2026-11-10", "2026-12-10", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-019 窗口（二号委托客户山屿闲鱼1店）"),
        ("px-16", "IP-HZ-16", "星速静态家宽", "浙江独享住宅SOCKS5", "浙江杭州·移动家宽", "SOCKS5", "hz16.xingsu-ip.cn", 30016, "anch_hz16", "Xs8@kL1q16", "39.170.41.109", 1000, "2026-11-12", "2026-12-12", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-018 采购窗B（京东采购1 + 闲鱼采购1，严禁跨窗共用）"),
        ("px-23", "IP-HZ-23", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz23.jl-resi.net", 21023, "anch_hz23", "Jk9#mP2x23", "115.236.58.23", 1000, "2026-11-14", "2026-12-14", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-015 窗口（小红书种草营销1号窗，不与销售窗共IP）"),
        ("px-24", "IP-JX-24", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江嘉兴·电信家宽", "SOCKS5", "jx24.jl-resi.net", 21024, "anch_jx24", "Jk9#mP2x24", "183.159.28.24", 1000, "2026-11-14", "2026-12-14", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-016 窗口（小红书种草营销2号窗，不与销售窗共IP）"),
        ("px-25", "IP-HZ-25", "星速静态家宽", "套餐⑤独享家宽-25M", "浙江杭州·联通家宽", "SOCKS5", "hz25.xingsu-ip.cn", 30025, "anch_hz25", "Xs8@kL1q25", "115.236.58.25", 1000, "2026-11-14", "2026-12-14", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-017 采购买券窗A（大众点评1 + 抖省省1 + 淘采1，不同平台同窗合法多开）"),
    ]
    cur.executemany(
        """INSERT INTO proxy_ips
           (id, proxy_code, provider, plan_name, isp_region, protocol, host, port, proxy_user, proxy_pass,
            exit_ip, monthly_cost_fen, purchased_at, expires_at, connectivity_status, oa_renewal_ref, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        proxies,
    )

    # 9. 托管运维专用设备池（本公司受托运维 15 部物理隔离手机终端 + 10 台 DDR3 64GB 宿主机集群）
    devices = [
        ("dev-pc-01", "lp-ljg", "DEV-PC-01", "adspower_pc_host", "Apple Mac Pro (2013 · 12核 Xeon E5 / 64GB DDR3 ECC)", "F5KMP2013001", "", "", "host_cluster", None, None, "A区中控机柜-01", "陈晓雯", "AdsPower Enterprise, 群控桌面端", "active", "销售组主力AdsPower宿主机（承载窗口ADS-01~14及各平台小店窗口）"),
        ("dev-pc-02", "lp-ljg", "DEV-PC-02", "adspower_pc_host", "Dell Precision T7610 工作站 (双路 E5 · 64GB DDR3 ECC)", "DLT7610D3002", "", "", "host_cluster", None, None, "B区采购工位-01", "李航", "AdsPower Enterprise, 采购比价插件", "active", "采购/买卡券与社媒独立AdsPower宿主机（与销售端物理分机操作）"),

        # 15 部实体手机（业务员使用手机：小米 12 Pro；群控与采购专机：华为 Mate 40，并插好对应手机卡）
        ("dev-ph-01", "lp-ljg", "DEV-PH-01", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0001", "866017061001421", "866017061001439", "sales_only", "sim-01", None, "销售一组-工位01", "陈晓雯", "闲鱼, 微信, 企业支付宝, 电子税务局", "active", "1号客户托管主力手机（插客户实名主卡sim-01，配合税局核验与1店客服）"),
        ("dev-ph-02", "lp-ljg", "DEV-PH-02", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0002", "866017061002421", "866017061002439", "sales_only", "sim-02", None, "销售一组-工位02", "陈晓雯", "闲鱼, 微信小店助手, 小红书千帆", "active", "主体1销售2机（业务员日常运营）"),
        ("dev-ph-03", "lp-ljg", "DEV-PH-03", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0003", "866017061003421", "866017061003439", "sales_only", "sim-03", None, "销售一组-工位03", "陈晓雯", "闲鱼, 小红书(社媒营销1号)", "active", "主体1销售3机+小红书种草发帖"),
        ("dev-ph-04", "lp-ljg", "DEV-PH-04", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0004", "866017061004421", "866017061004439", "sales_only", None, None, "销售一组-工位04", "陈晓雯", "闲鱼(WiFi直连对应家宽代理热点)", "active", "闲鱼4店业务员终端"),
        ("dev-ph-05", "lp-ljg", "DEV-PH-05", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0005", "860912052005216", "860912052005224", "sales_only", "sim-05", None, "销售二组-工位01", "赵宇", "闲鱼, 千牛(淘宝网店), 电子税务局", "active", "主体2主卡业务员工作机"),
        ("dev-ph-06", "lp-ljg", "DEV-PH-06", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0006", "860912052006216", "860912052006224", "sales_only", "sim-06", None, "销售二组-工位02", "赵宇", "闲鱼, 抖店百应, 小红书(社媒营销2号)", "active", "主体2销售2业务员机"),
        ("dev-ph-07", "lp-ljg", "DEV-PH-07", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0007", "860912052007216", "860912052007224", "sales_only", "sim-07", None, "销售二组-工位03", "赵宇", "闲鱼", "active", "主体2销售3业务员机"),
        ("dev-ph-08", "lp-ljg", "DEV-PH-08", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0008", "864211073008110", "864211073008128", "sales_only", "sim-13", None, "销售二组-工位04", "赵宇", "闲鱼", "active", "业务员工作机，插外部合约卡sim-13（12月10日到期需换卡）"),
        ("dev-ph-09", "lp-ljg", "DEV-PH-09", "work_phone", "华为 Mate 40 (8G/256G · 群控手机)", "HWM400009", "865501084009311", "865501084009329", "sales_only", "sim-09", None, "群控架A-机位01", "林婷", "闲鱼群控节点, 京麦, 微信小店助手", "active", "主体3有限公司群控工作机（USB Hub 集中控屏）"),
        ("dev-ph-10", "lp-ljg", "DEV-PH-10", "work_phone", "华为 Mate 40 (8G/256G · 群控手机)", "HWM400010", "865501084010311", "865501084010329", "sales_only", "sim-10", None, "群控架A-机位02", "林婷", "闲鱼群控节点, 微信(私域2号)", "active", "主体3群控2号机（ADB稳定不杀后台）"),
        ("dev-ph-11", "lp-ljg", "DEV-PH-11", "work_phone", "华为 Mate 40 (8G/256G · 群控手机)", "HWM400011", "865501084011311", "865501084011329", "sales_only", "sim-11", None, "群控架A-机位03", "林婷", "闲鱼群控节点, 小红书千帆", "active", "主体4群控手机"),
        ("dev-ph-12", "lp-ljg", "DEV-PH-12", "work_phone", "华为 Mate 40 (8G/256G · 群控手机)", "HWM400012", "867109095012501", "867109095012519", "sales_only", "sim-12", "sim-14", "群控架A-机位04", "林婷", "闲鱼群控节点", "active", "双卡群控手机：卡槽1插sim-12(11/30合约到期)，卡槽2插sim-14"),
        # 2 部专门划给虚拟产品买卡券/采购组的采购群控专用手机（严格遵循《采购手机管理规范》物理隔离！）
        ("dev-ph-13", "lp-ljg", "DEV-PH-13", "procurement_phone", "华为 Mate 40 (8G/256G · 采购群控机)", "HWM400013", "356918120013801", "356918120013819", "purchase_only", "sim-04", "sim-08", "采购群控架-01", "李航", "大众点评, 抖音, 抖省省, 淘宝买家, 企业支付宝(因公付)", "active", "【采购买券群控1号专机】双卡插sim-04与sim-08，严禁登录任何销售卖货店铺！"),
        ("dev-ph-14", "lp-ljg", "DEV-PH-14", "procurement_phone", "华为 Mate 40 (8G/256G · 采购群控机)", "HWM400014", "869102030014901", "869102030014919", "purchase_only", "sim-15", "sim-16", "采购群控架-02", "李航", "大众点评, 抖音, 抖省省, 京东买家, 闲鱼采购号, 企业支付宝(因公付)", "active", "【采购买券群控2号专机】双卡插外部卡sim-15与sim-16，专买地方餐饮券与特惠卡券"),

        # 二号委托客户受托终端
        ("dev-ph-15", "lp-wyq", "DEV-PH-15", "work_phone", "小米 12 Pro (12G/256G · 业务员机)", "XM12P0015", "866099010015101", "", "sales_only", "sim-17", "sim-18", "宁波协同组-01", "赵宇", "闲鱼", "active", "王雅琴账号业务员测试机"),
    ]
    cur.executemany(
        """INSERT INTO physical_devices
           (id, legal_person_id, device_code, device_kind, brand_model, serial_number, imei_1, imei_2,
            role_isolation, sim_slot_1_id, sim_slot_2_id, workstation_loc, custodian_staff, installed_apps, device_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        devices,
    )

    # 10. AdsPower 浏览器窗口台账（关联宿主机 + 绑定家宽代理IP + 承载单窗口或多平台窗口）
    ads_profiles = [
        ("ads-01", "ADS-001", "101", "k9x2m01", "主体1-青川1组全域销售窗", "销售一组-主体1", "dev-pc-01", "px-01", "sales_only", 1, "2026-11-13 22:00", "proxy_warning", "绑定IP-HZ-01(3天后到期)；内挂闲鱼1店+微信小店1+小红书小店1(不同平台合法复用)"),
        ("ads-02", "ADS-002", "102", "k9x2m02", "主体1-闲鱼2店专属窗", "销售一组-主体1", "dev-pc-01", "px-02", "sales_only", 1, "2026-11-13 22:00", "proxy_warning", "绑定IP-HZ-02(5天后到期)"),
        ("ads-03", "ADS-003", "103", "k9x2m03", "主体1-闲鱼3店专属窗", "销售一组-主体1", "dev-pc-01", "px-03", "sales_only", 1, "2026-11-13 22:00", "active", "绑定IP-HZ-03"),
        ("ads-04", "ADS-004", "104", "k9x2m04", "主体1-闲鱼4店专属窗", "销售一组-主体1", "dev-pc-01", "px-04", "sales_only", 1, "2026-11-13 22:00", "active", "绑定IP-HZ-04"),
        ("ads-05", "ADS-005", "105", "k9x2m05", "主体2-闲鱼5店+淘宝网店窗", "销售二组-主体2", "dev-pc-01", "px-05", "sales_only", 1, "2026-11-13 22:15", "active", "同主体跨平台复用IP-JX-05（闲鱼5店 + 云栖淘宝网店）"),
        ("ads-06", "ADS-006", "106", "k9x2m06", "主体2-闲鱼6店+抖店窗", "销售二组-主体2", "dev-pc-01", "px-06", "sales_only", 1, "2026-11-13 22:15", "active", "同主体跨平台复用IP-JX-06（闲鱼6店 + 云栖抖店）"),
        ("ads-07", "ADS-007", "107", "k9x2m07", "主体2-闲鱼7店专属窗", "销售二组-主体2", "dev-pc-01", "px-07", "sales_only", 1, "2026-11-13 22:15", "active", "绑定IP-JX-07"),
        ("ads-08", "ADS-008", "108", "k9x2m08", "主体2-闲鱼8店专属窗", "销售二组-主体2", "dev-pc-01", "px-08", "sales_only", 1, "2026-11-13 22:15", "active", "绑定IP-JX-08"),
        ("ads-09", "ADS-009", "109", "k9x2m09", "主体3-星澜全店旗舰窗", "销售三组-主体3", "dev-pc-01", "px-09", "sales_only", 1, "2026-11-14 09:00", "active", "同主体跨平台复用IP-HZ-09（闲鱼9店 + 星澜京东网店 + 星澜微信小店）"),
        ("ads-10", "ADS-010", "110", "k9x2m10", "主体3-闲鱼10店专属窗", "销售三组-主体3", "dev-pc-01", "px-10", "sales_only", 1, "2026-11-14 09:00", "active", "绑定IP-HZ-10"),
        ("ads-11", "ADS-011", "111", "k9x2m11", "主体3-闲鱼11店专属窗", "销售三组-主体3", "dev-pc-01", "px-11", "sales_only", 1, "2026-11-14 09:00", "active", "绑定IP-HZ-11"),
        ("ads-12", "ADS-012", "112", "k9x2m12", "主体4-闲鱼12店窗[代理过期暂停]", "销售三组-主体4", "dev-pc-01", "px-12", "sales_only", 1, "2026-11-12 23:00", "proxy_warning", "【警告】所绑IP-SX-12已过期，窗口已锁止防直连打开！"),
        ("ads-13", "ADS-013", "113", "k9x2m13", "主体4-闲鱼13店+小红书小店窗", "销售三组-主体4", "dev-pc-01", "px-13", "sales_only", 1, "2026-11-14 09:00", "active", "同主体跨平台复用IP-SX-13"),
        ("ads-14", "ADS-014", "114", "k9x2m14", "主体4-闲鱼14店专属窗", "销售三组-主体4", "dev-pc-01", "px-14", "sales_only", 1, "2026-11-14 09:00", "active", "绑定IP-HU-14"),
        # 社媒营销独立窗口 & 采购买卡券独立宿主机窗口（严格遵循：1条家宽返代IP = 只给1个浏览器窗口用，窗口内可跨平台多号但严禁跨窗口共用！）
        ("ads-15", "ADS-015", "201", "m8p3c01", "小红书种草营销1号窗", "社媒引流组", "dev-pc-02", "px-23", "marketing_only", 1, "2026-11-14 10:00", "active", "1:1 独占绑定 IP-HZ-23（1家宽只给1个浏览器窗口），专发星巴克/数字权益省钱攻略导流至小红书小店1"),
        ("ads-16", "ADS-016", "202", "m8p3c02", "小红书种草营销2号窗", "社媒引流组", "dev-pc-02", "px-24", "marketing_only", 1, "2026-11-14 10:00", "active", "1:1 独占绑定 IP-JX-24，导流至溪谷小红书小店与私域微信"),
        ("ads-17", "ADS-017", "301", "b7q1p01", "采购买券窗A(点评1+抖省省1+淘采1)", "虚拟卡券采购组", "dev-pc-02", "px-25", "purchase_only", 1, "2026-11-14 11:00", "active", "在采购宿主机DEV-PC-02运行；1:1 独占绑定 IP-HZ-25，窗内放点评1+抖省省1+淘采1（不同平台各1号，零冲突）"),
        ("ads-18", "ADS-018", "302", "b7q1p02", "采购买券窗B(京东采1+闲鱼采1)", "虚拟卡券采购组", "dev-pc-02", "px-16", "purchase_only", 1, "2026-11-14 11:00", "active", "1:1 独占绑定独立采购家宽 IP-HZ-16（窗内放京东采1 + 闲鱼采1）"),
        ("ads-19", "ADS-019", "401", "w2n5y01", "山屿优选-闲鱼1店窗", "宁波二号委托客户组", "dev-pc-01", "px-15", "sales_only", 1, "2026-11-14 09:30", "active", "王雅琴闲鱼窗口，1:1 独占绑定 IP-NB-15"),
    ]
    cur.executemany(
        """INSERT INTO adspower_profiles
           (id, profile_code, ads_serial_no, ads_user_id, window_name, group_name, host_device_id,
            proxy_ip_id, role_isolation, fingerprint_locked, cookie_backup_at, profile_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ads_profiles,
    )

    # 11. 全平台商业账号与小店矩阵（33 个账号：14闲鱼销售店 + 1闲鱼采购号 + 微信2 + 微信小店2 + 小红书社媒营销2 + 小红书小店2 + 大众点评买券3 + 抖音买券2 + 抖省省买券2 + 抖店1 + 淘宝采购1 + 淘宝网店1 + 京东采购1 + 京东网店1 + 王雅琴闲鱼1）
    # 注意验证：
    # - 任意 (proxy_ip_id, platform) 100% 唯一！同平台绝无共用同一家宽，跨平台高效复用！
    # - 任意 sales_only 仅绑 sales_only 支付宝且同营业执照主体！
    # - 任意 purchase_only 仅绑 purchase_only 因公支付采购支付宝且同营业执照主体！
    platform_accounts = [
        # --- 主体1（ent-ljg-01：虚拟 · 综合餐饮卡券混卖）---
        ("pa-xy-01", "lp-ljg", "ent-ljg-01", "xianyu", "XY-S01", "青川综合卡券1店", "tb_qc880101", "sales_only", "星巴克、瑞幸咖啡、霸王茶姬、库迪咖啡、喜茶、蜜雪冰城综合电子券混卖", "sim-01", "ali-02", "ads-01", "px-01", "dev-ph-01", None, 100000, "日均45单", "陈晓雯", "active", "主体1第1店（虚拟·综合餐饮卡券混卖）"),
        ("pa-xy-02", "lp-ljg", "ent-ljg-01", "xianyu", "XY-S02", "青川综合茶饮卡券2店", "tb_qc880102", "sales_only", "喜茶、霸王茶姬、蜜雪冰城、库迪咖啡、星巴克、瑞幸全平台综合卡券", "sim-02", "ali-02", "ads-02", "px-02", "dev-ph-02", None, 100000, "日均38单", "陈晓雯", "active", "主体1第2店（虚拟·综合餐饮卡券混卖）"),
        ("pa-xy-03", "lp-ljg", "ent-ljg-01", "xianyu", "XY-S03", "青川快餐综合卡券3店", "tb_qc880103", "sales_only", "肯德基KFC、麦当劳、必胜客、汉堡王、达美乐、美团大众点评综合券包", "sim-03", "ali-03", "ads-03", "px-03", "dev-ph-03", None, 100000, "日均26单", "陈晓雯", "active", "主体1第3店（虚拟·综合餐饮卡券混卖）"),
        ("pa-xy-04", "lp-ljg", "ent-ljg-01", "xianyu", "XY-S04", "青川美食综合券4店", "tb_qc880104", "sales_only", "海底捞代金券、必胜客、肯德基、麦当劳、瑞幸、美团大众点评混卖券", "sim-03", "ali-03", "ads-04", "px-04", "dev-ph-04", None, 100000, "日均31单", "陈晓雯", "active", "主体1第4店（虚拟·综合餐饮卡券混卖）"),

        # --- 主体2（ent-ljg-02：实物 · 3C数码与配件）---
        ("pa-xy-05", "lp-ljg", "ent-ljg-02", "xianyu", "XY-S05", "云栖数码实物5店", "tb_yq880205", "sales_only", "蓝牙降噪耳机、氮化镓65W快充头、Type-C快充线", "sim-05", "ali-06", "ads-05", "px-05", "dev-ph-05", None, 100000, "日均42单", "赵宇", "active", "主体2第1店（实物·3C数码与配件）"),
        ("pa-xy-06", "lp-ljg", "ent-ljg-02", "xianyu", "XY-S06", "云栖外设实物6店", "tb_yq880206", "sales_only", "客制化机械键盘、无线静音鼠标、铝合金笔记本支架", "sim-06", "ali-06", "ads-06", "px-06", "dev-ph-06", None, 100000, "日均35单", "赵宇", "active", "主体2第2店（实物·3C数码与配件）"),
        ("pa-xy-07", "lp-ljg", "ent-ljg-02", "xianyu", "XY-S07", "云栖手机配件7店", "tb_yq880207", "sales_only", "磁吸充电宝、钢化防窥膜、液态硅胶手机壳", "sim-07", "ali-07", "ads-07", "px-07", "dev-ph-07", None, 100000, "日均22单", "赵宇", "active", "主体2第3店（实物·3C数码与配件）"),
        ("pa-xy-08", "lp-ljg", "ent-ljg-02", "xianyu", "XY-S08", "云栖严选数码8店", "tb_yq880208", "sales_only", "便携固态硬盘、Type-C拓展坞、头戴式耳机", "sim-13", "ali-07", "ads-08", "px-08", "dev-ph-08", None, 100000, "日均29单", "赵宇", "active", "主体2第4店（实物·3C数码与配件；外部卡sim-13将于12/10到期）"),

        # --- 主体3（ent-ljg-03：服务 · CAD描图与AI设计）---
        ("pa-xy-09", "lp-ljg", "ent-ljg-03", "xianyu", "XY-S09", "星澜CAD描图9店", "tb_xl880309", "sales_only", "CAD建筑施工图描图、PDF转DWG图纸、户型图重绘", "sim-09", "ali-10", "ads-09", "px-09", "dev-ph-09", None, 200000, "鱼小铺·日均55单", "林婷", "active", "主体3有限公司第1店（服务·CAD描图与AI设计）"),
        ("pa-xy-10", "lp-ljg", "ent-ljg-03", "xianyu", "XY-S10", "星澜AI生图设计10店", "tb_xl880310", "sales_only", "AI商品主图精修、电商场景图生成、白底图批量处理", "sim-10", "ali-10", "ads-10", "px-10", "dev-ph-10", None, 100000, "日均27单", "林婷", "active", "主体3第2店（服务·CAD描图与AI设计）"),
        ("pa-xy-11", "lp-ljg", "ent-ljg-03", "xianyu", "XY-S11", "星澜图纸排版11店", "tb_xl880311", "sales_only", "机械零件CAD制图、工程蓝图转电子版、CAD排版出图", "sim-10", "ali-10", "ads-11", "px-11", "dev-ph-10", None, 100000, "日均30单", "林婷", "active", "主体3第3店（服务·CAD描图与AI设计）"),

        # --- 主体4（ent-ljg-04：虚拟 · 影音会员与生活票券）---
        ("pa-xy-12", "lp-ljg", "ent-ljg-04", "xianyu", "XY-S12", "溪谷影视会员12店", "tb_xg880412", "sales_only", "腾讯视频月卡、爱奇艺黄金会员、优酷/芒果TV直充", "sim-12", "ali-13", "ads-12", "px-12", "dev-ph-12", None, 100000, "暂停待续代理IP", "林婷", "restricted", "【双重预警】家宽IP-SX-12已过期 + 外部卡sim-12月底到期（虚拟·影音会员与生活票券）"),
        ("pa-xy-13", "lp-ljg", "ent-ljg-04", "xianyu", "XY-S13", "溪谷全国电影票代订13店", "tb_xg880413", "sales_only", "万达影城、银泰影城、CGV影城、金逸影城、横店电影城、猫眼/淘票票实时选座", "sim-11", "ali-13", "ads-13", "px-13", "dev-ph-11", None, 100000, "日均33单", "林婷", "active", "主体4第2店（虚拟·电影票与演出票）"),
        ("pa-xy-14", "lp-ljg", "ent-ljg-04", "xianyu", "XY-S14", "溪谷网盘会员14店", "tb_xg880414", "sales_only", "百度网盘SVIP、夸克网盘会员、QQ音乐绿钻直充", "sim-14", "ali-13", "ads-14", "px-14", "dev-ph-12", None, 100000, "日均28单", "林婷", "active", "主体4第3店（虚拟·影音会员与生活票券）"),

        # --- 闲鱼独立采购号（必须用独立家宽 px-16，绝不与上面14家闲鱼销售店共IP，且绑因公采购支付宝！）---
        ("pa-xy-buy1", "lp-ljg", "ent-ljg-01", "xianyu", "XY-BUY01", "青川闲鱼收货采购专号", "tb_qcbuy_01", "purchase_only", "闲鱼低价餐饮卡券收货采购", "sim-04", "ali-04", "ads-18", "px-16", "dev-ph-14", None, 0, "日限采3万元(因公付扣ALI-E1-M1)", "李航", "active", "独立采购家宽px-16+采购专机DEV-PH-14，绝不挂售任何商品"),

        # --- 微信 & 微信小店 ---
        ("pa-wx-01", "lp-ljg", "ent-ljg-01", "wechat", "WX-MKT01", "青川福利官-小雯(微信号)", "wxid_qc_wen01", "marketing_only", "私域老客茶饮卡券复购与售后接待", "sim-02", None, None, None, "dev-ph-02", None, 0, "好友3820人", "陈晓雯", "active", "手机端独立SIM卡运行，不占桌面家宽浏览器窗口；导流至青川微信小店成交"),
        ("pa-wx-02", "lp-ljg", "ent-ljg-03", "wechat", "WX-MKT02", "星澜设计顾问(企微/个微)", "wxid_xl_vip02", "marketing_only", "CAD/AI设计复购与图纸需求对接", "sim-10", None, None, None, "dev-ph-10", None, 0, "好友2150人", "林婷", "active", "手机端独立SIM卡运行，不占桌面家宽浏览器窗口；导流至星澜微信小店"),
        ("pa-wxs-01", "lp-ljg", "ent-ljg-01", "wechat_shop", "WXS-S01", "青川茶饮卡券馆（微信小店）", "wxshop_33010501", "sales_only", "星巴克微信礼品卡、霸王茶姬电子券、连锁餐饮券", "sim-01", "ali-02", "ads-01", "px-01", "dev-ph-02", None, 500000, "保证金5000元·已亮照", "陈晓雯", "active", "主体1虚拟餐饮茶饮券同系铺货（微信小店）"),
        ("pa-wxs-02", "lp-ljg", "ent-ljg-03", "wechat_shop", "WXS-S02", "星澜设计服务旗舰店（微信小店）", "wxshop_33010802", "sales_only", "企业VI视觉精修、AI商品详情页设计、海报排版", "sim-09", "ali-10", "ads-09", "px-09", "dev-ph-09", None, 500000, "有限公司认证小店", "林婷", "active", "主体3服务CAD/AI设计同系铺货（微信小店）"),
    ]
    cur.executemany(
        """INSERT INTO platform_accounts
           (id, legal_person_id, business_entity_id, platform, account_code, display_name, platform_login_id,
            account_role, virtual_biz_usage, bound_sim_id, alipay_account_id, adspower_profile_id, proxy_ip_id,
            physical_device_id, lead_target_account_id, deposit_fen, daily_quota_note, operator_staff, account_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        platform_accounts,
    )

    # 先插入小红书小店（以便小红书社媒营销号外键指向导流目标小店！）
    xhs_shops_and_rest = [
        # --- 小红书小店（销售专用 sales_only）---
        ("pa-xhss-01", "lp-ljg", "ent-ljg-01", "xiaohongshu_shop", "XHSS-S01", "青川餐饮卡券铺（小红书小店）", "xhs_shop_90112", "sales_only", "星巴克咖啡券、喜茶饮品券、火锅双人餐券", "sim-02", "ali-03", "ads-01", "px-01", "dev-ph-02", None, 100000, "保证金1000元·个体店", "陈晓雯", "active", "主体1营业执照入驻小红书小店（虚拟·餐饮茶饮券）"),
        ("pa-xhss-02", "lp-ljg", "ent-ljg-04", "xiaohongshu_shop", "XHSS-S02", "溪谷生活票券铺（小红书小店）", "xhs_shop_90418", "sales_only", "特惠电影票代订、景区电子门票、影音会员卡", "sim-11", "ali-13", "ads-13", "px-13", "dev-ph-11", None, 100000, "保证金1000元·个体店", "林婷", "active", "主体4营业执照入驻小红书小店（虚拟·影音会员与生活票券）"),

        # --- 小红书社媒营销号（社媒种草引流 marketing_only，与小店账号联动导流）---
        ("pa-xhsm-01", "lp-ljg", "ent-ljg-01", "xiaohongshu_mkt", "XHSM-M01", "杭城省钱课代表（小红书社媒号）", "xhs_media_66101", "marketing_only", "发布咖啡/火锅半价攻略笔记，主页挂店&私信导流", "sim-03", None, "ads-15", "px-23", "dev-ph-03", "pa-xhss-01", 0, "粉丝1.4万·日发3篇笔记", "陈晓雯", "active", "小红书社媒营销1号：1:1 独占 ADS-015 窗 / IP-HZ-23，定向导流至【青川餐饮卡券铺】"),
        ("pa-xhsm-02", "lp-ljg", "ent-ljg-04", "xiaohongshu_mkt", "XHSM-M02", "江浙沪薅券情报局（小红书社媒号）", "xhs_media_66208", "marketing_only", "发布周末探店电影票省钱合集，导流至溪谷小红书小店", "sim-12", None, "ads-16", "px-24", "dev-ph-06", "pa-xhss-02", 0, "粉丝6800·注意sim-12月底换绑", "赵宇", "active", "小红书社媒营销2号：1:1 独占 ADS-016 窗 / IP-JX-24；注意绑定手机sim-12月底到期"),

        # --- 大众点评（虚拟产品买卡券专用 purchase_only！）---
        ("pa-dp-01", "lp-ljg", "ent-ljg-01", "dianping", "DP-BUY01", "点评买券1号(V6吃货号)", "dp_user_77101", "purchase_only", "虚拟产品采购：买星巴克/喜茶/地方餐饮团购券码", "sim-04", "ali-04", "ads-17", "px-25", "dev-ph-13", None, 0, "日限购15单·走ALI-E1-P1因公支付", "李航", "active", "只买不卖！运行于采购窗 ADS-017 (IP-HZ-25)，与抖省省1/淘采1同窗跨平台运行"),
        ("pa-dp-02", "lp-ljg", "ent-ljg-03", "dianping", "DP-BUY02", "点评买券2号(黑珍珠会员)", "dp_user_77205", "purchase_only", "虚拟产品采购：高客单餐饮代金券采购", "sim-15", "ali-11", None, None, "dev-ph-14", None, 0, "日限购12单·走ALI-E3-P1因公支付", "李航", "active", "插外部卡sim-15在采购2机 App 独立蜂窝运行，不占桌面家宽窗"),
        ("pa-dp-03", "lp-ljg", "ent-ljg-04", "dianping", "DP-BUY03", "点评买券3号(杭州本地号)", "dp_user_77312", "purchase_only", "虚拟产品采购：电影演出与影音周边券采购", "sim-12", "ali-14", None, None, "dev-ph-14", None, 0, "日限购10单·注意sim-12月底换卡", "李航", "active", "走主体4采购子号ALI-E4-P1因公支付；采购2机 App 独立运行，不占桌面家宽窗"),

        # --- 抖音 & 抖省省（虚拟产品买卡券专用 purchase_only！）& 抖店（销售专用 sales_only）---
        ("pa-dy-01", "lp-ljg", "ent-ljg-02", "douyin", "DY-BUY01", "抖音团购买券1号", "dy_buy_55104", "purchase_only", "供应链比价：抖音数码配件与补贴货源采买", "sim-08", "ali-08", None, None, "dev-ph-13", None, 0, "日采20单·走ALI-E2-P1因公支付", "李航", "active", "纯买家采购号，在采购1机 App 独立SIM运行，与云栖抖店彻底隔离"),
        ("pa-dy-02", "lp-ljg", "ent-ljg-04", "douyin", "DY-BUY02", "抖音团购买券2号", "dy_buy_55210", "purchase_only", "虚拟产品采购：抖音电影票与会员券秒杀采购", "sim-14", "ali-14", None, None, "dev-ph-14", None, 0, "日采15单·走ALI-E4-P1因公支付", "李航", "active", "在采购2机 App 独立SIM运行，不占桌面家宽窗"),
        ("pa-dss-01", "lp-ljg", "ent-ljg-01", "doushengsheng", "DSS-BUY01", "抖省省特惠买券1号", "dss_vip_301", "purchase_only", "虚拟产品采购：抖省省补贴神券/茶饮爆品券采买", "sim-04", "ali-04", "ads-17", "px-25", "dev-ph-13", None, 0, "补贴额度高·走ALI-E1-P1因公支付", "李航", "active", "运行于采购窗 ADS-017 (IP-HZ-25) 及采购1机，同窗跨平台运行"),
        ("pa-dss-02", "lp-ljg", "ent-ljg-04", "doushengsheng", "DSS-BUY02", "抖省省特惠买券2号", "dss_vip_302", "purchase_only", "虚拟产品采购：抖省省影视/美食特惠券采买", "sim-16", "ali-14", None, None, "dev-ph-14", None, 0, "【注意】所绑sim-16话费仅剩9元需充话费", "李航", "active", "走ALI-E4-P1因公支付；在采购2机 App 独立SIM运行，不占桌面家宽窗"),
        ("pa-dd-01", "lp-ljg", "ent-ljg-02", "doudian", "DD-S01", "云栖数码严选店（抖店）", "doudian_33010688", "sales_only", "氮化镓快充套装、蓝牙耳机、桌面补光灯", "sim-06", "ali-07", "ads-06", "px-06", "dev-ph-06", None, 200000, "保证金2000元·主体2亮照", "赵宇", "active", "主体2实物3C数码同系铺货（抖店，与闲鱼6店同在 ADS-006/IP-JX-06）"),

        # --- 淘宝采购号 vs 淘宝网店 ---
        ("pa-tb-buy1", "lp-ljg", "ent-ljg-02", "taobao_buyer", "TB-BUY01", "云栖淘宝88VIP采购号", "tb_vipbuyer_02", "purchase_only", "淘宝百亿补贴3C数码配件与官方货源采买", "sim-08", "ali-08", "ads-17", "px-25", "dev-ph-13", None, 0, "88VIP·走ALI-E2-P1因公支付", "李航", "active", "纯淘宝买家采购号，运行于采购窗 ADS-017 (IP-HZ-25)；绝不开店卖货"),
        ("pa-tbs-01", "lp-ljg", "ent-ljg-02", "taobao_store", "TBS-S01", "云栖3C实物专营店（淘宝网店）", "tb_shop_yunqi01", "sales_only", "机械键盘、磁吸充电宝、Type-C拓展坞", "sim-05", "ali-06", "ads-05", "px-05", "dev-ph-05", None, 100000, "消保保证金1000元·企业店铺", "赵宇", "active", "主体2实物3C数码同系铺货（淘宝企业店铺，与闲鱼5店同在 ADS-005/IP-JX-05）"),

        # --- 京东采购号 vs 京东网店 ---
        ("pa-jd-buy1", "lp-ljg", "ent-ljg-03", "jd_buyer", "JD-BUY01", "星澜京东PLUS权益采购号", "jd_plus_xl01", "purchase_only", "京东软件/设计素材工具会员与权益采购", "sim-15", "ali-11", "ads-18", "px-16", "dev-ph-14", None, 0, "PLUS年卡·走ALI-E3-P1因公付", "李航", "active", "运行于采购窗 ADS-018 (IP-HZ-16)；与京东网店彻底隔离"),
        ("pa-jds-01", "lp-ljg", "ent-ljg-03", "jd_store", "JDS-S01", "星澜AI设计专营店（京东网店）", "jd_pop_xinglan", "sales_only", "CAD图纸代画、电商主图视觉优化、AI设计包月", "sim-09", "ali-10", "ads-09", "px-09", "dev-ph-09", None, 1000000, "保证金10000元·有限公司POP店", "林婷", "active", "主体3服务CAD/AI设计同系铺货（京东网店）"),

        # --- 二号委托客户托管店铺（ent-wyq-01：服务 · 远程刷机与游戏排障）---
        ("pa-wyq-xy01", "lp-wyq", "ent-wyq-01", "xianyu", "WYQ-XY01", "山屿安卓刷机1店", "tb_wyq9001", "sales_only", "安卓手机救砖刷机、BL解锁与Root、系统降级恢复", "sim-17", "ali-16", "ads-19", "px-15", "dev-ph-15", None, 100000, "日均19单", "赵宇", "active", "王雅琴主体第1店（服务·远程刷机与游戏排障）"),
    ]
    cur.executemany(
        """INSERT INTO platform_accounts
           (id, legal_person_id, business_entity_id, platform, account_code, display_name, platform_login_id,
            account_role, virtual_biz_usage, bound_sim_id, alipay_account_id, adspower_profile_id, proxy_ip_id,
            physical_device_id, lead_target_account_id, deposit_fen, daily_quota_note, operator_staff, account_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        xhs_shops_and_rest,
    )

    # 11B. 全量补齐每个账号的专属财务结算、佣金费率、保证金原路退回、月度损益与 ERP/OA 科目预留槽位
    seed_account_finance_profiles(conn)

    # 11C. 支付宝/商户收支、因公支付代扣、退券冲回与保证金流水台账样本（穿透关联具体业务账号）
    bills = [
        ("bill-01", "2026-11-14", "ent-ljg-01", "ali-04", "ali-01", "pa-dp-01", "outflow_corporate_pay", "大众点评买卡券(因公支付扣主户)", "美团点评·星巴克/霸王茶姬电子券包×30", "DP-20261114-00921", 84600, 0, "OA-PAY-20261114-01", "matched", "子号ALI-E1-P1下单，同主体主号ALI-E1-M1实扣846.00元"),
        ("bill-02", "2026-11-14", "ent-ljg-01", "ali-02", None, "pa-xy-01", "inflow_sales", "闲鱼1店虚拟券包销售结算", "闲鱼买家匿名担保结算(38单汇总)", "XY-20261114-batch1", 119200, 715, "ERP-AR-20261114-01", "matched", "纯销售入账(已计提0.6%基础软件服务费7.15元)，与采购链路物理隔离"),
        ("bill-03", "2026-11-14", "ent-ljg-02", "ali-08", "ali-05", "pa-dy-01", "outflow_corporate_pay", "抖音团购券采购(因公支付扣主户)", "抖音生活服务·海底捞代金券×15", "DY-20261114-33812", 127500, 0, "OA-PAY-20261114-02", "matched", "子号ALI-E2-P1下单，同主体主号ALI-E2-M1实扣1275.00元"),
        ("bill-04", "2026-11-14", "ent-ljg-03", "ali-11", "ali-09", "pa-jd-buy1", "outflow_corporate_pay", "AI数字权益与E卡集中采购(因公支付)", "星澜供应商直充与京东自营接口", "DIG-20261114-7710", 240000, 0, "OA-PAY-20261114-03", "matched", "有限公司主体内部因公支付扣主户ALI-E3-M1，已登记待收6%进项专票"),
        ("bill-05", "2026-11-13", "ent-ljg-04", "ali-14", "ali-12", "pa-dss-02", "outflow_corporate_pay", "抖省省特惠买卡券(因公支付)", "抖省省·肯德基/瑞幸团购券×50", "DSS-20261113-5190", 69500, 0, "待关联OA单", "pending", "主体4手工账单待今日傍晚与主户流水核销"),
        ("bill-06", "2026-11-13", "ent-ljg-03", "ali-10", None, "pa-wxs-02", "inflow_sales", "微信小店T+1提现归集入账", "财付通商户号mch_168830302结算结转", "WXSHOP-20261113-08", 358000, 7160, "ERP-AR-20261113-09", "matched", "微信小店扣除2.0%类目技术服务费后T+1结算归集"),
        ("bill-07", "2026-11-13", "ent-ljg-01", "ali-04", "ali-01", "pa-dp-01", "inflow_purchase_refund", "采购卡券超时未核销原路退券冲回", "美团点评·过期自动退券原路回充主户", "DP-REF-20261113-108", 28200, 0, "ERP-RFD-20261113-01", "matched", "因公支付退单原路冲回同主体主资金号ALI-E1-M1，冲减当月采购成本282.00元"),
        ("bill-08", "2026-11-02", "ent-ljg-01", "ali-01", None, "pa-wxs-01", "outflow_deposit", "缴纳微信小店类目店铺保证金", "腾讯微信小店商户保证金专户", "WXS-DEP-20261102-01", 500000, 0, "ERP-DEP-20261102-01", "matched", "计入其他应收款-平台保证金科目，关店时原路退回主体1主户/招行卡*2864"),
    ]
    cur.executemany(
        """INSERT INTO alipay_bills
           (id, bill_date, business_entity_id, alipay_account_id, deducted_master_alipay_id, related_platform_account_id,
            flow_direction, biz_scene, counterparty, platform_order_ref, amount_fen, fee_fen,
            oa_finance_voucher_no, reconcile_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        bills,
    )

    # 12. 自动同步构建全网手机号 -> 关联对象穿透图谱（涵盖税局、工商年报、企业支付宝、全部平台账号与企业邮箱密保）
    sync_phone_bindings(conn)
    conn.commit()


def seed_account_finance_profiles(conn: sqlite3.Connection) -> None:
    """为每一个企业支付宝与每一个平台商业账号初始化精细化财务逻辑与 ERP/OA 科目预留槽位"""
    cur = conn.cursor()

    # 1) 企业支付宝财务内控槽位（单笔限额、公钥证书状态、风险备付冻结金、财务账套科目号）
    for r in cur.execute(
        "SELECT id, account_code, business_entity_id, trade_direction, is_entity_master_fund, bill_sync_status FROM alipay_accounts"
    ).fetchall():
        aid, acode, ent_id, tdir, is_master, sync_st = r
        single_limit = 10000000 if is_master else (3000000 if tdir == "purchase_only" else 5000000)
        frozen_res = 200000 if is_master else 0
        cert_mode = "手工导账单(待配公钥证书)" if sync_st == "手工导账单" else "公钥证书三件套已备(支持无密对账)"
        subj_suffix = "主资金池" if is_master else ("因公采购专户" if tdir == "purchase_only" else "销售收款专户")
        fin_code = f"1012.{acode}-{subj_suffix}"
        cur.execute(
            """UPDATE alipay_accounts
               SET single_tx_limit_fen = ?, frozen_reserve_fen = ?, cert_sign_mode = ?, finance_book_code = ?
               WHERE id = ?""",
            (single_limit, frozen_res, cert_mode, fin_code, aid),
        )

    # 主体对应结算银行卡参考映射
    ent_bank_map = {
        "ent-ljg-01": ("招行杭州莫干山支行经营者一类卡 *2864", "个体普票按季30万法定阈值监测"),
        "ent-ljg-02": ("工行杭州文三路支行经营者一类卡 *9031", "个体普票按季30万法定阈值监测"),
        "ent-ljg-03": ("建行杭州滨江支行对公基本户 *1852", "有限公司6%增值税查账核算"),
        "ent-ljg-04": ("农行杭州未来科技城支行经营者卡 *5519", "个体普票按季30万法定阈值监测"),
        "ent-wyq-01": ("宁波银行鄞州支行经营者一类卡 *6618", "个体普票按季30万法定阈值监测"),
    }
    ent_master_code = {
        "ent-ljg-01": "ALI-E1-M1",
        "ent-ljg-02": "ALI-E2-M1",
        "ent-ljg-03": "ALI-E3-M1",
        "ent-ljg-04": "ALI-E4-M1",
        "ent-wyq-01": "ALI-WYQ-M1",
    }

    # 2) 33个全平台商业账号逐号财务规则与月度损益槽位初始化
    rows = cur.execute(
        """SELECT id, business_entity_id, platform, account_code, account_role, alipay_account_id, deposit_fen, daily_quota_note
           FROM platform_accounts"""
    ).fetchall()

    for idx, r in enumerate(rows, start=1):
        pid, ent_id, plat, acode, role, ali_id, dep_fen, quota_note = r
        bank_ref, default_tax_mode = ent_bank_map.get(ent_id or "", ("待绑主体结算卡", "个人/非执照号不涉销项票"))
        master_code = ent_master_code.get(ent_id or "", "同主体主资金号")

        if role == "marketing_only":
            channel = "no_settlement"
            mch_no = "纯引流号禁开收款商户"
            s_bank = "禁止私下收转账(导流至小店)"
            cycle = "禁收付纯引流"
            rate_bps = 0
            dep_src = "-"
            frozen_fen = 0
            gmv_fen, cost_fen, refund_fen = 0, 0, 0
            tax_mode = "纯内容引流不涉税"
            book_code = f"ERP-MKT-{acode} | 营销获客中心"
        elif role == "purchase_only":
            channel = "corporate_pay_deduct"
            mch_no = f"因公签约->{master_code}"
            s_bank = f"直扣 {master_code} 备付金池"
            cycle = "下单实时扣同主体主户"
            rate_bps = 0
            dep_src = "-"
            frozen_fen = 0
            gmv_fen = 0
            cost_fen = (480000 + (idx % 6) * 165000)
            refund_fen = 28200 if pid == "pa-dp-01" else ((idx % 3) * 12000)
            tax_mode = "采购索取合规普票/6%进项专票" if ent_id == "ent-ljg-03" else "采购索取合规电子普票入成本"
            book_code = f"ERP-BUY-{acode} | 采购成本归集槽(待接OA)"
        else:
            # 销售店铺：按不同平台真实底层清算通道分别落位！
            is_yuxiaopu = ("鱼小铺" in (quota_note or "")) or pid == "pa-xy-09"
            if plat == "xianyu":
                channel = "alipay_direct"
                mch_no = f"闲鱼担保->{acode}"
                s_bank = bank_ref
                cycle = "买家确认收货实时到企支"
                rate_bps = 160 if is_yuxiaopu else 60  # 鱼小铺1.60% vs 标准闲鱼0.60%
                gmv_fen = 4260000 if is_yuxiaopu else (1680000 + (idx % 7) * 290000)
                cost_fen = int(gmv_fen * 0.78)
                refund_fen = int(gmv_fen * 0.025)
                frozen_fen = 68000 if pid == "pa-xy-12" else 35000
            elif plat == "wechat_shop":
                channel = "wechat_pay_mch"
                mch_no = "mch_168830101" if pid == "pa-wxs-01" else "mch_168830302"
                s_bank = bank_ref
                cycle = "确认收货T+1自动提现"
                rate_bps = 200  # 微信小店虚拟/生活卡券类目约2.00%
                gmv_fen = 3850000 if pid == "pa-wxs-02" else 2920000
                cost_fen = int(gmv_fen * 0.76)
                refund_fen = 86000
                frozen_fen = 145000
            elif plat == "xiaohongshu_shop":
                channel = "xhs_merchant"
                mch_no = "xhs_mch_90112" if pid == "pa-xhss-01" else "xhs_mch_90418"
                s_bank = bank_ref
                cycle = "确认收货T+7千帆结算"
                rate_bps = 200
                gmv_fen = 1940000 if pid == "pa-xhss-01" else 1520000
                cost_fen = int(gmv_fen * 0.75)
                refund_fen = 42000
                frozen_fen = 92000
            elif plat == "doudian":
                channel = "douyin_pay_mch"
                mch_no = "dy_mch_33010688"
                s_bank = bank_ref
                cycle = "核销后T+3合众易宝结算"
                rate_bps = 200
                gmv_fen = 2680000
                cost_fen = int(gmv_fen * 0.77)
                refund_fen = 64000
                frozen_fen = 118000
            elif plat == "taobao_store":
                channel = "alipay_direct"
                mch_no = "淘宝企店担保->ALI-E2-S1"
                s_bank = bank_ref
                cycle = "确认收货实时入企支"
                rate_bps = 60
                gmv_fen = 2350000
                cost_fen = int(gmv_fen * 0.74)
                refund_fen = 51000
                frozen_fen = 45000
            elif plat == "jd_store":
                channel = "jd_wallet_mch"
                mch_no = "jd_mch_8830301"
                s_bank = bank_ref
                cycle = "T+7京东企业钱包结转对公"
                rate_bps = 300
                gmv_fen = 4620000
                cost_fen = int(gmv_fen * 0.79)
                refund_fen = 95000
                frozen_fen = 210000
            else:
                channel = "alipay_direct"
                mch_no = f"默认商户->{acode}"
                s_bank = bank_ref
                cycle = "确认收货实时"
                rate_bps = 60
                gmv_fen, cost_fen, refund_fen, frozen_fen = 1200000, 900000, 20000, 0

            dep_src = f"{master_code} / {bank_ref.split(' ')[0]} 原路缴退" if dep_fen > 0 else "免保证金"
            tax_mode = default_tax_mode
            book_code = f"ERP-SHOP-{acode} | 10%净毛利提成核算槽"

        cur.execute(
            """UPDATE platform_accounts
               SET settlement_channel = ?, merchant_account_no = ?, settlement_bank_ref = ?,
                   settlement_cycle = ?, commission_rate_bps = ?, deposit_source_ref = ?,
                   frozen_balance_fen = ?, month_gmv_fen = ?, month_cost_fen = ?, month_refund_fen = ?,
                   tax_invoice_mode = ?, finance_book_code = ?
               WHERE id = ?""",
            (
                channel, mch_no, s_bank, cycle, rate_bps, dep_src,
                frozen_fen, gmv_fen, cost_fen, refund_fen, tax_mode, book_code, pid
            ),
        )


SETTLEMENT_CHANNEL_LABELS = {
    "alipay_direct": "企业支付宝直连",
    "wechat_pay_mch": "微信支付商户号(mch)",
    "douyin_pay_mch": "抖音支付/合众商户",
    "xhs_merchant": "小红书千帆钱包",
    "jd_wallet_mch": "京东企业钱包",
    "corporate_pay_deduct": "因公支付直扣主户",
    "overseas_card_fx": "外币卡/跨境结算(预留)",
    "no_settlement": "纯引流零收付",
}

FLOW_DIRECTION_LABELS = {
    "inflow_sales": "销售结算入账",
    "outflow_corporate_pay": "因公支付采购代扣",
    "inflow_purchase_refund": "采购退券冲回主户",
    "outflow_sales_refund": "销售售后退款支出",
    "outflow_deposit": "缴纳店铺保证金",
    "inflow_deposit_return": "退回店铺保证金",
    "inflow_topup": "主资金池注资充值",
    "outflow_withdraw": "提现结转至银行卡",
}


PLATFORM_LABELS = {
    "xianyu": "闲鱼",
    "taobao_buyer": "淘宝(采购号)",
    "taobao_store": "淘宝网店",
    "wechat": "微信",
    "wechat_shop": "微信小店",
    "xiaohongshu_mkt": "小红书(社媒营销)",
    "xiaohongshu_shop": "小红书小店",
    "dianping": "大众点评(买卡券)",
    "douyin": "抖音(买卡券)",
    "doushengsheng": "抖省省(买卡券)",
    "doudian": "抖店",
    "jd_buyer": "京东(采购号)",
    "jd_store": "京东网店",
}


def sync_phone_bindings(conn: sqlite3.Connection) -> None:
    """根据各主表中的 bound_sim_id / liaison_sim_id 自动同步生成 phone_bindings 全量穿透索引（保留手工额外登记的 enterprise_email 绑定）"""
    cur = conn.cursor()
    cur.execute("DELETE FROM phone_bindings WHERE target_type IN ('alipay', 'tax', 'annual_report', 'platform_account')")

    # 税务登记绑定
    for r in cur.execute("""
        SELECT t.id, t.bound_sim_id, t.tax_bureau_name, e.entity_name
        FROM tax_registrations t JOIN business_entities e ON e.id = t.business_entity_id
        WHERE t.bound_sim_id IS NOT NULL
    """).fetchall():
        cur.execute(
            """INSERT OR IGNORE INTO phone_bindings
               (id, sim_card_id, target_type, target_id, target_name_snapshot, platform_or_org, binding_role, rebind_priority, notes)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (f"pb-tax-{r[0]}", r[1], "tax", r[0], f"{r[3]}", r[2], "实名办税/登录收码手机", "critical", "换卡前必须先在电子税务局变更办税手机"),
        )

    # 工商年报联络员绑定
    for r in cur.execute("""
        SELECT a.id, a.liaison_sim_id, a.aic_bureau_name, e.entity_name, a.report_year
        FROM annual_reports a JOIN business_entities e ON e.id = a.business_entity_id
        WHERE a.liaison_sim_id IS NOT NULL
    """).fetchall():
        cur.execute(
            """INSERT OR IGNORE INTO phone_bindings
               (id, sim_card_id, target_type, target_id, target_name_snapshot, platform_or_org, binding_role, rebind_priority, notes)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (f"pb-ar-{r[0]}", r[1], "annual_report", r[0], f"{r[3]} ({r[4]}年报)", r[2], "工商联络员备案手机", "high", "用于国家企业信用信息公示系统短信登录"),
        )

    # 企业支付宝绑定
    for r in cur.execute("""
        SELECT id, bound_sim_id, account_name, login_email, trade_direction
        FROM alipay_accounts WHERE bound_sim_id IS NOT NULL
    """).fetchall():
        role_txt = "主资金池安全手机" if r[4] == "master_fund" else ("因公采购子号安全手机" if r[4] == "purchase_only" else "销售收款支付宝安全手机")
        cur.execute(
            """INSERT OR IGNORE INTO phone_bindings
               (id, sim_card_id, target_type, target_id, target_name_snapshot, platform_or_org, binding_role, rebind_priority, notes)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (f"pb-ali-{r[0]}", r[1], "alipay", r[0], f"{r[2]} ({r[3]})", "企业支付宝", role_txt, "critical", "涉及资金盾/提现/因公支付签约验证"),
        )

    # 多平台账号绑定
    for r in cur.execute("""
        SELECT id, bound_sim_id, display_name, platform, account_role
        FROM platform_accounts WHERE bound_sim_id IS NOT NULL AND account_status <> 'retired'
    """).fetchall():
        plat_cn = PLATFORM_LABELS.get(r[3], r[3])
        role_cn = "店铺主管理员/注册号" if r[4] == "sales_only" else ("买卡券登录/核销收码号" if r[4] == "purchase_only" else "社媒登录/安全验证号")
        cur.execute(
            """INSERT OR IGNORE INTO phone_bindings
               (id, sim_card_id, target_type, target_id, target_name_snapshot, platform_or_org, binding_role, rebind_priority, notes)
               VALUES (?,?,?,?,?,?,?,?,?)""",
            (f"pb-pa-{r[0]}", r[1], "platform_account", r[0], r[2], plat_cn, role_cn, "high", "外部合约卡到期前需逐平台换绑"),
        )

    # 企业邮箱主密保绑定示例
    cur.execute(
        """INSERT OR IGNORE INTO phone_bindings
           (id, sim_card_id, target_type, target_id, target_name_snapshot, platform_or_org, binding_role, rebind_priority, notes)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        ("pb-mail-root", "sim-01", "enterprise_email", "mail-qingchuan-admin", "阿里企业邮箱总控域 @qingchuan-ops.cn (含14子邮)", "阿里云企业邮箱", "超级管理员密保手机", "critical", "统管全部企业支付宝登录子邮箱，去139/189运营商邮箱化"),
    )


ENTITY_SPECIALTY_DEFAULTS: dict[str, tuple[str, str]] = {
    "ent-ljg-01": ("virtual", "综合餐饮卡券"),
    "ent-ljg-02": ("physical", "3C外设与快充配件"),
    "ent-ljg-03": ("service", "CAD描图与工程制图"),
    "ent-ljg-04": ("virtual", "影音与数字会员"),
    "ent-wyq-01": ("service", "远程刷机与游戏排障"),
    "ent-zcw-01": ("physical", "扫地机器人与智能清洁"),
    "ent-zcw-02": ("physical", "电脑显示器"),
    "ent-zcw-03": ("physical", "音箱与桌面喇叭"),
    "ent-lhm-01": ("physical", "耳机与穿戴音频"),
    "ent-lhm-02": ("physical", "3C外设与快充配件"),
    "ent-wjx-01": ("virtual", "电影票与演出票"),
    "ent-wjx-02": ("virtual", "景区与乐园门票"),
    "ent-wjx-03": ("virtual", "连锁餐饮单店代付"),
    "ent-csy-01": ("virtual", "影音与数字会员"),
    "ent-csy-02": ("service", "AI商业生图与视觉设计"),
}


def _infer_store_catalog_defaults(
    row: sqlite3.Row, ent_specialty_map: dict[str, tuple[str, str]] | None = None
) -> tuple[str, str, str, str]:
    """Infer major type (virtual/physical/service), selling_category, selling_items, and store_url."""
    plat = row["platform"]
    role = row["account_role"]
    be_id = row["business_entity_id"] or ""
    login_id = (row["platform_login_id"] or row["id"] or "").strip()
    usage = (row["virtual_biz_usage"] or "").strip()
    clean_items = re.sub(r"^(售卖|虚拟产品采购：|发布|私域)", "", usage).strip(" ：:")

    ent_spec = (ent_specialty_map or ENTITY_SPECIALTY_DEFAULTS).get(be_id)
    if role == "purchase_only":
        major = "procurement"
        cat = "买券采购"
    elif role == "marketing_only":
        major = "marketing"
        cat = "社媒引流"
    elif ent_spec:
        major, cat = ent_spec
    elif any(k in clean_items for k in ("CAD", "设计", "排版")):
        major, cat = "service", "CAD描图与AI设计"
    elif any(k in clean_items for k in ("刷机", "技术", "排障", "装机", "虚拟化")):
        major, cat = "service", "远程刷机与游戏排障"
    elif any(k in clean_items for k in ("键盘", "鼠标", "快充", "充电宝", "数码", "3C", "硬盘", "手机壳")):
        major, cat = "physical", "3C数码与配件"
    elif any(k in clean_items for k in ("电影", "会员", "网盘", "视频")):
        major, cat = "virtual", "影音会员与生活票券"
    else:
        major, cat = "virtual", "餐饮茶饮券"

    if not clean_items:
        clean_items = "待登记在卖商品"

    if role == "purchase_only":
        url = ""
    elif plat == "xianyu":
        url = f"https://www.goofish.com/personal?userId={login_id}"
    elif plat in ("xiaohongshu_shop", "xiaohongshu_mkt"):
        url = f"https://www.xiaohongshu.com/user/profile/{login_id}"
    elif plat == "taobao_store":
        url = f"https://shop.taobao.com/{login_id}"
    elif plat == "jd_store":
        url = f"https://shop.jd.com/{login_id}"
    elif plat == "doudian":
        url = f"https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop={login_id}"
    elif plat == "wechat_shop":
        url = f"https://channels.weixin.qq.com/shop/{login_id}"
    elif plat == "wechat":
        url = f"https://work.weixin.qq.com/u/{login_id}"
    else:
        url = ""

    return major, cat, clean_items, url


def ensure_store_catalog_schema_and_seed(conn: sqlite3.Connection) -> None:
    """Idempotently migrate business_entities, platform_accounts and store_homepage_snapshots."""
    cur = conn.cursor()
    lp_cols = {r[1] for r in cur.execute("PRAGMA table_info(legal_persons)").fetchall()}
    for col, col_def in (
        ("birth_year", "INTEGER NOT NULL DEFAULT 1985"),
        ("personal_alipay_quota", "INTEGER NOT NULL DEFAULT 2"),
    ):
        if col not in lp_cols:
            cur.execute(f"ALTER TABLE legal_persons ADD COLUMN {col} {col_def}")
    cur.execute(
        "UPDATE legal_persons SET birth_year = 1963, personal_alipay_quota = 3, id_card_no = '330212196304120846' WHERE id = 'lp-wyq' AND birth_year >= 1985"
    )

    ent_cols = {r[1] for r in cur.execute("PRAGMA table_info(business_entities)").fetchall()}
    for col, col_def in (
        ("biz_major_type", "TEXT NOT NULL DEFAULT ''"),
        ("biz_sub_category", "TEXT NOT NULL DEFAULT ''"),
        ("fund_pooling_mode", "TEXT NOT NULL DEFAULT 'fund_manager_pool'"),
        ("needs_procurement_split", "INTEGER NOT NULL DEFAULT 0"),
    ):
        if col not in ent_cols:
            cur.execute(f"ALTER TABLE business_entities ADD COLUMN {col} {col_def}")

    cur.execute("UPDATE business_entities SET fund_pooling_mode = 'api_transfer' WHERE entity_type = 'company' AND (fund_pooling_mode = '' OR fund_pooling_mode = 'fund_manager_pool')")
    cur.execute("UPDATE business_entities SET needs_procurement_split = 1 WHERE biz_major_type = 'physical' AND needs_procurement_split = 0")

    ali_cols = {r[1] for r in cur.execute("PRAGMA table_info(alipay_accounts)").fetchall()}
    for col, col_def in (
        ("account_ownership", "TEXT NOT NULL DEFAULT 'enterprise'"),
        ("pooling_mode", "TEXT NOT NULL DEFAULT ''"),
    ):
        if col not in ali_cols:
            cur.execute(f"ALTER TABLE alipay_accounts ADD COLUMN {col} {col_def}")
    cur.execute(
        """UPDATE alipay_accounts
           SET pooling_mode = COALESCE(
               NULLIF((SELECT CASE WHEN e.entity_type = 'company' THEN 'api_transfer' ELSE e.fund_pooling_mode END
                       FROM business_entities e WHERE e.id = alipay_accounts.business_entity_id), ''),
               'fund_manager_pool'
           )
           WHERE pooling_mode = ''"""
    )

    for ent_id, (maj, sub) in ENTITY_SPECIALTY_DEFAULTS.items():
        cur.execute(
            """UPDATE business_entities
               SET biz_major_type = CASE WHEN biz_major_type = '' THEN ? ELSE biz_major_type END,
                   biz_sub_category = CASE WHEN biz_sub_category = '' THEN ? ELSE biz_sub_category END
               WHERE id = ?""",
            (maj, sub, ent_id),
        )

    ent_spec_rows = cur.execute(
        "SELECT id, biz_major_type, biz_sub_category FROM business_entities"
    ).fetchall()
    ent_specialty_map = {
        r["id"]: (r["biz_major_type"] or "virtual", r["biz_sub_category"] or "餐饮茶饮券")
        for r in ent_spec_rows
        if r["biz_major_type"]
    }

    existing_cols = {r[1] for r in cur.execute("PRAGMA table_info(platform_accounts)").fetchall()}
    migrations = [
        ("biz_major_type", "TEXT NOT NULL DEFAULT ''"),
        ("selling_category", "TEXT NOT NULL DEFAULT ''"),
        ("selling_items", "TEXT NOT NULL DEFAULT ''"),
        ("store_url", "TEXT NOT NULL DEFAULT ''"),
        ("homepage_crawl_status", "TEXT NOT NULL DEFAULT 'never'"),
        ("homepage_title", "TEXT NOT NULL DEFAULT ''"),
        ("homepage_bio", "TEXT NOT NULL DEFAULT ''"),
        ("homepage_cover_url", "TEXT NOT NULL DEFAULT ''"),
        ("homepage_items_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("homepage_crawled_at", "TEXT NOT NULL DEFAULT ''"),
        ("homepage_crawl_note", "TEXT NOT NULL DEFAULT ''"),
    ]
    for col, col_def in migrations:
        if col not in existing_cols:
            cur.execute(f"ALTER TABLE platform_accounts ADD COLUMN {col} {col_def}")

    cur.execute(
        """CREATE TABLE IF NOT EXISTS store_homepage_snapshots (
            id TEXT PRIMARY KEY,
            platform_account_id TEXT NOT NULL REFERENCES platform_accounts(id) ON DELETE CASCADE,
            store_url TEXT NOT NULL,
            crawl_status TEXT NOT NULL DEFAULT 'ok' CHECK (crawl_status IN ('ok', 'login_required', 'failed')),
            http_status INTEGER NOT NULL DEFAULT 0,
            page_title TEXT NOT NULL DEFAULT '',
            page_bio TEXT NOT NULL DEFAULT '',
            cover_url TEXT NOT NULL DEFAULT '',
            extracted_items_json TEXT NOT NULL DEFAULT '[]',
            raw_excerpt TEXT NOT NULL DEFAULT '',
            crawl_note TEXT NOT NULL DEFAULT '',
            crawled_by TEXT NOT NULL DEFAULT '',
            crawled_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        )"""
    )
    cur.execute(
        "CREATE INDEX IF NOT EXISTS idx_store_home_snap_pa ON store_homepage_snapshots (platform_account_id, crawled_at DESC)"
    )

    rows = cur.execute(
        """SELECT id, business_entity_id, platform, account_role, platform_login_id, virtual_biz_usage,
                  biz_major_type, selling_category, selling_items, store_url
           FROM platform_accounts"""
    ).fetchall()
    for r in rows:
        def_maj, def_cat, def_items, def_url = _infer_store_catalog_defaults(r, ent_specialty_map)
        new_maj = r["biz_major_type"] or def_maj
        new_cat = r["selling_category"] or def_cat
        new_items = r["selling_items"] or def_items
        new_url = r["store_url"] or def_url
        if new_maj != r["biz_major_type"] or new_cat != r["selling_category"] or new_items != r["selling_items"] or new_url != r["store_url"]:
            cur.execute(
                """UPDATE platform_accounts
                   SET biz_major_type = ?, selling_category = ?, selling_items = ?, store_url = ?
                   WHERE id = ?""",
                (new_maj, new_cat, new_items, new_url, r["id"]),
            )

    snap_count = cur.execute("SELECT COUNT(*) FROM store_homepage_snapshots").fetchone()[0]
    if snap_count == 0:
        sample_snaps = [
            (
                "snap-seed-01",
                "pa-xy-01",
                "https://www.goofish.com/personal?userId=tb_qc880101",
                "ok",
                200,
                "青川茶饮券1店 · 闲鱼主页",
                "主营星巴克/瑞幸/霸王茶姬等电子饮品卡券，拍下秒发兑换码",
                [
                    {"title": "星巴克大杯券", "price": "¥23.5"},
                    {"title": "瑞幸咖啡券", "price": "¥9.9"},
                    {"title": "霸王茶姬电子券", "price": "¥13.8"},
                ],
                "已同步店铺主页在售清单，可直接一键填入在卖商品",
                "系统示例同步",
                "2026-11-26 10:15:00",
            ),
            (
                "snap-seed-02",
                "pa-xy-05",
                "https://www.goofish.com/personal?userId=tb_yq880205",
                "ok",
                200,
                "云栖数码实物5店 · 闲鱼主页",
                "专营3C数码配件实物发货，蓝牙降噪耳机与氮化镓65W快充头顺丰直发",
                [
                    {"title": "蓝牙降噪耳机", "price": "¥169"},
                    {"title": "氮化镓65W快充头", "price": "¥68"},
                    {"title": "Type-C快充线", "price": "¥19.9"},
                ],
                "已抓到主力在售3C实物清单",
                "系统示例同步",
                "2026-11-26 10:20:00",
            ),
            (
                "snap-seed-03",
                "pa-xy-09",
                "https://www.goofish.com/personal?userId=tb_xl880309",
                "ok",
                200,
                "星澜CAD描图9店 · 闲鱼主页",
                "专业CAD建筑施工图描图、PDF高清转DWG图纸、户型图重绘交付",
                [
                    {"title": "CAD建筑施工图描图", "price": "¥35"},
                    {"title": "PDF转DWG图纸", "price": "¥48"},
                    {"title": "户型图重绘", "price": "¥28"},
                ],
                "已抓到服务类主力接单项目",
                "系统示例同步",
                "2026-11-26 10:25:00",
            ),
            (
                "snap-seed-04",
                "pa-tbs-01",
                "https://shop.taobao.com/tb_shop_yunqi01",
                "ok",
                200,
                "云栖3C实物专营店 · 淘宝店铺",
                "机械键盘、磁吸充电宝、Type-C拓展坞实物专营",
                [
                    {"title": "机械键盘", "price": "¥199"},
                    {"title": "磁吸充电宝", "price": "¥118"},
                ],
                "已同步淘宝企业店主页展示",
                "系统示例同步",
                "2026-11-26 10:30:00",
            ),
        ]
        for sid, pa_id, surl, st, code, title, bio, items, note, by, at in sample_snaps:
            exists_pa = cur.execute("SELECT 1 FROM platform_accounts WHERE id = ?", (pa_id,)).fetchone()
            if not exists_pa:
                continue
            items_json = json.dumps(items, ensure_ascii=False)
            cur.execute(
                """INSERT OR IGNORE INTO store_homepage_snapshots
                   (id, platform_account_id, store_url, crawl_status, http_status, page_title, page_bio,
                    cover_url, extracted_items_json, raw_excerpt, crawl_note, crawled_by, crawled_at)
                   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                (sid, pa_id, surl, st, code, title, bio, "", items_json, bio, note, by, at),
            )
            cur.execute(
                """UPDATE platform_accounts
                   SET homepage_crawl_status = ?, homepage_title = ?, homepage_bio = ?,
                       homepage_items_json = ?, homepage_crawled_at = ?, homepage_crawl_note = ?
                   WHERE id = ?""",
                (st, title, bio, items_json, at, note, pa_id),
            )

    # 统一将老物理/服务/影音存量店同步到 12 子品类规范名称
    legacy_subcat_upgrades = {
        "pa-xy-05": "3C外设与快充配件",
        "pa-xy-06": "3C外设与快充配件",
        "pa-xy-07": "3C外设与快充配件",
        "pa-xy-08": "3C外设与快充配件",
        "pa-dd-01": "3C外设与快充配件",
        "pa-tbs-01": "3C外设与快充配件",
        "pa-xy-09": "CAD描图与工程制图",
        "pa-xy-10": "AI商业生图与视觉设计",
        "pa-xy-11": "CAD描图与工程制图",
        "pa-wxs-02": "AI商业生图与视觉设计",
        "pa-jds-01": "CAD描图与工程制图",
        "pa-xy-12": "影音与数字会员",
        "pa-xy-13": "电影票与演出票",
        "pa-xy-14": "影音与数字会员",
        "pa-xhss-02": "影音与数字会员",
    }
    for pid, new_sub in legacy_subcat_upgrades.items():
        cur.execute(
            "UPDATE platform_accounts SET selling_category = ? WHERE id = ? AND selling_category IN ('', '3C数码与配件', 'CAD描图与AI设计', '影音会员与生活票券')",
            (new_sub, pid),
        )
    cur.execute(
        "UPDATE business_entities SET biz_sub_category = '3C外设与快充配件' WHERE id = 'ent-ljg-02' AND biz_sub_category IN ('', '3C数码与配件')"
    )
    cur.execute(
        "UPDATE business_entities SET biz_sub_category = 'CAD描图与工程制图' WHERE id = 'ent-ljg-03' AND biz_sub_category IN ('', 'CAD描图与AI设计')"
    )
    cur.execute(
        "UPDATE business_entities SET biz_sub_category = '影音与数字会员' WHERE id = 'ent-ljg-04' AND biz_sub_category IN ('', '影音会员与生活票券')"
    )

    ensure_expanded_catalog_demo_seeded(conn)


def ensure_expanded_catalog_demo_seeded(conn: sqlite3.Connection) -> None:
    """Idempotently seed expanded legal persons, entities, tax/AR/Alipay closed loops & 42 brand stores."""
    cur = conn.cursor()
    # Skip if core baseline hasn't been seeded yet (e.g., fresh file before seed_database)
    if cur.execute("SELECT COUNT(*) FROM legal_persons").fetchone()[0] == 0:
        return
    if cur.execute("SELECT 1 FROM platform_accounts WHERE id = 'pa-exp-57'").fetchone():
        return

    # 统一将主体1现有综合卡券类目归一化为「综合餐饮卡券」，凸显点评/抖音/美团/各品牌混卖模式
    cur.execute("UPDATE business_entities SET biz_sub_category = '综合餐饮卡券' WHERE id = 'ent-ljg-01'")
    cur.execute("UPDATE platform_accounts SET selling_category = '综合餐饮卡券' WHERE business_entity_id = 'ent-ljg-01' AND account_role = 'sales_only'")
    cur.execute("UPDATE platform_accounts SET selling_category = '电影票与演出票', selling_items = '万达影城、银泰影城、CGV影城、金逸影城、横店电影城、猫眼/淘票票实时选座' WHERE id = 'pa-xy-13'")

    new_lps = [
        ("lp-zcw", "周成文", "330102198803152118", 1988, 2, "13958110421", "浙江杭州·上城区", "15分钟内响应刷脸", "AGR-ANCHOR-2026-003", "2028-10-01", "active", "家电与显示设备类委托客户（38岁，<60岁个人采购配额2个），专营扫地机器人、电脑显示器与桌面音箱"),
        ("lp-lhm", "刘慧敏", "330103196409221427", 1964, 3, "13757140982", "浙江杭州·下城区", "20分钟内响应刷脸", "AGR-ANCHOR-2026-004", "2028-10-15", "active", "音频穿戴与3C外设类委托客户（62岁，>=60岁个人采购配额3个），专营旗舰耳机与快充外设"),
        ("lp-wjx", "吴嘉兴", "330602199205113314", 1992, 2, "15868194420", "浙江绍兴·越城区", "10分钟内响应刷脸", "AGR-ANCHOR-2026-005", "2028-11-01", "active", "文娱票务与餐饮代付类委托客户，专营全国电影票、乐园门票与连锁餐厅单店代付"),
        ("lp-csy", "陈思远", "330302198111040915", 1981, 2, "13656628831", "浙江温州·鹿城区", "15分钟内响应刷脸", "AGR-ANCHOR-2026-006", "2028-11-12", "active", "数字会员与AI视觉设计类委托客户"),
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO legal_persons
           (id, name, id_card_no, birth_year, personal_alipay_quota, primary_phone, residence_city, face_verify_sla, agency_contract_no, contract_expires_at, status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
        new_lps,
    )

    new_entities = [
        ("ent-zcw-01", "lp-zcw", "ENT-ZCW-01", "杭州市上城区净界智能家居商行（个体工商户）", "92330102MA2N1A101K", "individual_business", "杭州市上城区市场监督管理局", "2026-08-05", "浙江省杭州市上城区解放路88号401室", "智能家庭消费设备销售；家用电器销售；电子产品销售", "physical", "扫地机器人与智能清洁", "fund_manager_pool", 1, "active", 6, "周成文1号个体户（扫地机器人：云鲸/石头/科沃斯/追觅）"),
        ("ent-zcw-02", "lp-zcw", "ENT-ZCW-02", "杭州视界高清科技有限公司", "91330102MA2N1B202M", "company", "杭州市上城区市场监督管理局", "2026-08-12", "浙江省杭州市上城区钱江新城迪凯银座1203室", "显示器件销售；计算机软硬件及辅助设备零售", "physical", "电脑显示器", "api_transfer", 1, "active", 6, "周成文2号有限公司（电脑显示器：LG/HKC/AOC/Dell/三星），支持转账API"),
        ("ent-zcw-03", "lp-zcw", "ENT-ZCW-03", "杭州市上城区声浪影音工作室", "92330102MA2N1C303P", "individual_business", "杭州市上城区市场监督管理局", "2026-08-19", "浙江省杭州市上城区清泰街201号305室", "音响设备销售；电子元器件与机电组件设备销售", "physical", "音箱与桌面喇叭", "fund_manager_pool", 1, "active", 5, "周成文3号个体户（音箱与桌面喇叭：哈曼卡顿/JBL/Marshall/Bose）"),
        ("ent-lhm-01", "lp-lhm", "ENT-LHM-01", "杭州市拱墅区聆音数码经营部", "92330105MA2N2D401X", "individual_business", "杭州市拱墅区市场监督管理局", "2026-08-22", "浙江省杭州市拱墅区延安路388号602室", "移动终端设备销售；可穿戴智能设备销售；音响设备销售", "physical", "耳机与穿戴音频", "fund_manager_pool", 1, "active", 5, "刘慧敏1号个体户（耳机与穿戴音频：Apple/Sony/Bose/森海塞尔/Beats）"),
        ("ent-lhm-02", "lp-lhm", "ENT-LHM-02", "杭州市拱墅区极速外设电子商行", "92330105MA2N2E502Y", "individual_business", "杭州市拱墅区市场监督管理局", "2026-08-28", "浙江省杭州市拱墅区体育场路199号801室", "计算机软硬件及辅助设备零售；电力电子元器件销售", "physical", "3C外设与快充配件", "fund_manager_pool", 1, "active", 4, "刘慧敏2号个体户（3C外设与快充配件：Anker/绿联/罗技/小米）"),
        ("ent-wjx-01", "lp-wjx", "ENT-WJX-01", "绍兴市越城区星幕票务代理工作室", "92330602MA2N3F601Z", "individual_business", "绍兴市越城区市场监督管理局", "2026-09-02", "浙江省绍兴市越城区解放北路120号204室", "票务代理服务；文艺创作；文化娱乐经纪人服务", "virtual", "电影票与演出票", "fund_manager_pool", 0, "active", 8, "吴嘉兴1号个体户（全国电影院线票：万达/银泰/CGV/金逸/横店/博纳/中影/卢米埃/猫眼/淘票票）"),
        ("ent-wjx-02", "lp-wjx", "ENT-WJX-02", "绍兴漫游景区票务有限公司", "91330602MA2N3G702B", "company", "绍兴市越城区市场监督管理局", "2026-09-09", "浙江省绍兴市越城区迪荡新城梅龙湖路55号901室", "旅客票务代理；游览景区管理；旅游开发项目策划咨询", "virtual", "景区与乐园门票", "api_transfer", 0, "active", 5, "吴嘉兴2号有限公司（景区乐园门票：上海迪士尼/东京迪士尼东迪/环球影城/长隆）"),
        ("ent-wjx-03", "lp-wjx", "ENT-WJX-03", "绍兴市越城区味享餐饮代付工作室", "92330602MA2N3H808E", "individual_business", "绍兴市越城区市场监督管理局", "2026-09-12", "浙江省绍兴市越城区鲁迅中路180号302室", "餐饮代订服务；生活服务电子权益销售", "virtual", "连锁餐饮单店代付", "fund_manager_pool", 0, "active", 8, "吴嘉兴3号个体户（餐饮/快餐单店代付：点都德、绿茶餐厅、海底捞、KFC、麦当劳、必胜客、汉堡王、达美乐）"),
        ("ent-csy-01", "lp-csy", "ENT-CSY-01", "温州市鹿城区光影数字权益商行", "92330302MA2N4H801C", "individual_business", "温州市鹿城区市场监督管理局", "2026-09-14", "浙江省温州市鹿城区锦绣路321号503室", "数字内容制作服务；互联网销售；软件销售", "virtual", "影音与数字会员", "fund_manager_pool", 0, "active", 3, "陈思远1号个体户（影音会员：腾讯视频/爱奇艺/哔哩哔哩/网易云音乐/百度网盘）"),
        ("ent-csy-02", "lp-csy", "ENT-CSY-02", "温州画境人工智能视觉有限公司", "91330302MA2N4J902D", "company", "温州市鹿城区市场监督管理局", "2026-09-18", "浙江省温州市鹿城区市府路412号1102室", "数字文化创意软件开发；平面设计；专业设计服务", "service", "AI商业生图与视觉设计", "api_transfer", 0, "active", 3, "陈思远2号有限公司（AI商业生图与视觉设计：Midjourney/Photoshop/Figma）"),
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO business_entities
           (id, legal_person_id, entity_code, entity_name, uscc, entity_type, registration_authority,
            established_date, registered_address, business_scope, biz_major_type, biz_sub_category,
            fund_pooling_mode, needs_procurement_split, license_status, target_store_slots, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        new_entities,
    )

    tax_rows = [
        (f"tax-{eid}", eid, f"国家税务总局{reg_auth[:6]}税务局", "小规模纳税人", "查账征收", "按季申报", lp_name, None, "2026-Q4", 8400000 + idx * 950000, 30000000, "filed", "2027-01-15", f"TAX-EXP-2026Q3-{100+idx}", "扩容专营主体按季健康申报")
        for idx, ((eid, _, _, _, _, _, reg_auth, *_rest), lp_name) in enumerate(
            zip(new_entities, ["周成文", "周成文", "周成文", "刘慧敏", "刘慧敏", "吴嘉兴", "吴嘉兴", "吴嘉兴", "陈思远", "陈思远"]), start=1
        )
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO tax_registrations
           (id, business_entity_id, tax_bureau_name, taxpayer_type, collection_mode, filing_cycle,
            tax_officer_name, bound_sim_id, current_period, quarter_sales_fen, quarter_exempt_limit_fen,
            filing_status, next_due_date, receipt_no, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        tax_rows,
    )

    ar_rows = [
        (f"ar-{eid}", eid, 2026, reg_auth, "2026-01-01 ~ 2026-06-30", lp_name, None, "publicized", "2026-06-20", f"NB-EXP-2026-{200+idx}", "扩容专营主体已公示")
        for idx, ((eid, _, _, _, _, _, reg_auth, *_rest), lp_name) in enumerate(
            zip(new_entities, ["周成文", "周成文", "周成文", "刘慧敏", "刘慧敏", "吴嘉兴", "吴嘉兴", "吴嘉兴", "陈思远", "陈思远"]), start=1
        )
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO annual_reports
           (id, business_entity_id, report_year, aic_bureau_name, window_period, liaison_name,
            liaison_sim_id, report_status, submitted_date, publicity_receipt_no, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
        ar_rows,
    )

    ali_rows = []
    sales_ali_by_ent: dict[str, str] = {"ent-ljg-01": "ali-02"}
    for idx, ent in enumerate(new_entities, start=1):
        eid, lid, ecode, ename, _, etype, *_rest, pool_mode, _split, _st, _slots, _note = ent
        short = eid.replace("ent-", "").upper()
        m_id = f"ali-exp-m-{idx:02d}"
        s_id = f"ali-exp-s-{idx:02d}"
        sales_ali_by_ent[eid] = s_id
        bank = "招商银行杭州延安路支行" if lid in ("lp-zcw", "lp-lhm") else "中国银行杭州城西支行"
        ali_rows.append((
            m_id, lid, eid, f"ALI-{short}-M1", f"{ecode}·企支主资金号",
            f"exp_{short.lower()}_m@qingchuan-ops.cn", f"2088702699{idx:04d}01", "enterprise", pool_mode,
            "主体3大资金户①[主户]", "master_fund", 1, 0, None, 0, None, bank, f"6225885799{idx:04d}",
            1850000 + idx * 180000, 3200000, 1100000, "已授权日账单", "active", f"{ename} 唯一主资金归集池"
        ))
        ali_rows.append((
            s_id, lid, eid, f"ALI-{short}-S1", f"{ecode}·企支销售专户",
            f"exp_{short.lower()}_s@qingchuan-ops.cn", f"2088702699{idx:04d}02", "enterprise", pool_mode,
            "主体3大资金户②[销售]", "sales_only", 0, 0, None, 0, None, bank, f"6225885799{idx:04d}",
            920000 + idx * 140000, 2600000, 1450000, "已授权日账单", "active", f"{ename} 销售回款专用账户"
        ))
    cur.executemany(
        """INSERT OR IGNORE INTO alipay_accounts
           (id, legal_person_id, business_entity_id, account_code, account_name, login_email, alipay_uid,
            account_ownership, pooling_mode, entity_fund_slot, trade_direction, is_entity_master_fund,
            corporate_pay_enabled, master_alipay_id, daily_limit_fen, bound_sim_id, settlement_bank,
            settlement_card_no, balance_fen, month_inflow_fen, month_outflow_fen, bill_sync_status, account_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ali_rows,
    )

    # 新增 5 条独立业务展示家宽（1条家宽=只绑1个AdsPower窗口，供主营封面画廊直观示意）
    extra_proxies = [
        ("px-18", "IP-HZ-18", "星速静态家宽", "套餐⑤独享家宽-25M", "浙江杭州·电信家宽", "SOCKS5", "hz18.xingsu-ip.cn", 30018, "anch_hz18", "Xs8@kL1q18", "115.236.58.18", 1000, "2026-11-12", "2026-12-28", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-021 窗口（点都德代付闲鱼 + 银泰/CGV电影票淘宝）"),
        ("px-19", "IP-SX-19", "星速静态家宽", "套餐⑤独享家宽-25M", "浙江绍兴·电信家宽", "SOCKS5", "sx19.xingsu-ip.cn", 30019, "anch_sx19", "Xs8@kL1q19", "60.190.122.19", 1000, "2026-11-12", "2026-12-29", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-022 窗口（绿茶餐厅代付闲鱼 + 金逸/横店/博纳影城抖店）"),
        ("px-20", "IP-HZ-20", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江杭州·联通家宽", "SOCKS5", "hz20.jl-resi.net", 21020, "anch_hz20", "Jk9#mP2x20", "124.160.88.20", 1000, "2026-11-14", "2026-12-30", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-023 窗口（净界云鲸扫地机闲鱼 + 视界 LG 电竞屏京东）"),
        ("px-21", "IP-NB-21", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江宁波·电信家宽", "SOCKS5", "nb21.jl-resi.net", 21021, "anch_nb21", "Jk9#mP2x21", "183.134.77.21", 1000, "2026-11-14", "2026-12-30", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-024 窗口（青川综合餐饮卡券淘宝旗舰店）"),
        ("px-22", "IP-WZ-22", "蛟龙家宽代理", "套餐⑤独享家宽-25M", "浙江温州·电信家宽", "SOCKS5", "wz22.jl-resi.net", 21022, "anch_wz22", "Jk9#mP2x22", "115.238.91.22", 1000, "2026-11-14", "2026-12-30", "online", "待接入OA/钉钉续费", "1:1 独占绑给 ADS-025 窗口（中影/卢米埃影票京东 + 哈曼卡顿音响闲鱼）"),
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO proxy_ips
           (id, proxy_code, provider, plan_name, isp_region, protocol, host, port, proxy_user, proxy_pass,
            exit_ip, monthly_cost_fen, purchased_at, expires_at, connectivity_status, oa_renewal_ref, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        extra_proxies,
    )
    extra_ads = [
        ("ads-21", "ADS-021", "501", "exp_win21", "星幕味享多平台1号窗(淘+闲)", "多平台综合销售组", "dev-pc-01", "px-18", "sales_only", 1, "2026-11-15 10:00", "active", "1:1 独占 IP-HZ-18，窗内跨平台：点都德闲鱼店 + 银泰CGV淘宝店"),
        ("ads-22", "ADS-022", "502", "exp_win22", "星幕味享多平台2号窗(抖+闲)", "多平台综合销售组", "dev-pc-01", "px-19", "sales_only", 1, "2026-11-15 10:00", "active", "1:1 独占 IP-SX-19，窗内跨平台：绿茶闲鱼店 + 金逸横店抖店"),
        ("ads-23", "ADS-023", "503", "exp_win23", "净界视界多平台3号窗(京+闲)", "多平台综合销售组", "dev-pc-01", "px-20", "sales_only", 1, "2026-11-15 10:00", "active", "1:1 独占 IP-HZ-20，窗内跨平台：云鲸扫地机闲鱼 + LG电竞屏京东"),
        ("ads-24", "ADS-024", "504", "exp_win24", "青川茶饮综合4号窗(淘宝)", "多平台综合销售组", "dev-pc-01", "px-21", "sales_only", 1, "2026-11-15 10:00", "active", "1:1 独占 IP-NB-21，青川全品类茶饮淘宝店"),
        ("ads-25", "ADS-025", "505", "exp_win25", "星幕声浪多平台5号窗(京+闲)", "多平台综合销售组", "dev-pc-01", "px-22", "sales_only", 1, "2026-11-15 10:00", "active", "1:1 独占 IP-WZ-22，窗内跨平台：中影卢米埃京东 + 哈曼卡顿闲鱼"),
    ]
    cur.executemany(
        """INSERT OR IGNORE INTO adspower_profiles
           (id, profile_code, ads_serial_no, ads_user_id, window_name, group_name, host_device_id,
            proxy_ip_id, role_isolation, fingerprint_locked, cookie_backup_at, profile_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        extra_ads,
    )

    # 42 家细分品类 + 品牌专营销售店铺（完整覆盖扫地机器人、显示器、音箱喇叭、耳机、3C外设、电影票、迪士尼/乐园门票、影音会员、AI设计）
    expanded_stores = [
        # --- 扫地机器人与智能清洁 (ent-zcw-01, lp-zcw, physical) ---
        ("pa-exp-01", "lp-zcw", "ent-zcw-01", "xianyu", "EXP-S01", "净界云鲸扫地机1店", "tb_zcw_narwal01", "扫地机器人与智能清洁", "云鲸 J5、云鲸 逍遥001、云鲸 银离子除菌模块", "周成文", "赵宇", "https://www.goofish.com/personal?userId=tb_zcw_narwal01"),
        ("pa-exp-02", "lp-zcw", "ent-zcw-01", "taobao_store", "EXP-S02", "净界云鲸官方特卖店（淘宝）", "tb_shop_narwal02", "扫地机器人与智能清洁", "云鲸 J4、云鲸 J5、云鲸 专用清洁液与尘袋", "周成文", "赵宇", "https://shop.taobao.com/tb_shop_narwal02"),
        ("pa-exp-03", "lp-zcw", "ent-zcw-01", "jd_store", "EXP-S03", "净界石头清洁旗舰店（京东）", "jd_pop_roborock03", "扫地机器人与智能清洁", "石头 P20 Pro、石头 G20S Ultra、石头自清洁基站配件", "周成文", "林婷", "https://shop.jd.com/jd_pop_roborock03"),
        ("pa-exp-04", "lp-zcw", "ent-zcw-01", "doudian", "EXP-S04", "净界科沃斯严选店（抖店）", "dd_ecovacs04", "扫地机器人与智能清洁", "科沃斯 X8 Pro Plus、科沃斯 T30 Pro、科沃斯擦窗机", "周成文", "林婷", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_ecovacs04"),
        ("pa-exp-05", "lp-zcw", "ent-zcw-01", "xianyu", "EXP-S05", "净界追觅清洁直营店", "tb_zcw_dreame05", "扫地机器人与智能清洁", "追觅 X40 Pro、追觅 S30 Pro Ultra、追觅洗地机 H20", "周成文", "赵宇", "https://www.goofish.com/personal?userId=tb_zcw_dreame05"),
        ("pa-exp-06", "lp-zcw", "ent-zcw-01", "xiaohongshu_shop", "EXP-S06", "净界扫拖机器人选品铺（小红书）", "xhs_clean06", "扫地机器人与智能清洁", "云鲸 逍遥001、石头 P20 Pro、追觅 X40 Pro 官翻质保款", "周成文", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_clean06"),

        # --- 电脑显示器 (ent-zcw-02, lp-zcw, physical) ---
        ("pa-exp-07", "lp-zcw", "ent-zcw-02", "jd_store", "EXP-S07", "视界 LG 电竞屏专营（京东）", "jd_pop_lg07", "电脑显示器", "LG 27GP850 2K高刷、LG 32GQ950 4K电竞屏、LG 27GR95QE OLED", "周成文", "赵宇", "https://shop.jd.com/jd_pop_lg07"),
        ("pa-exp-08", "lp-zcw", "ent-zcw-02", "taobao_store", "EXP-S08", "视界 HKC 惠科严选店（淘宝）", "tb_shop_hkc08", "电脑显示器", "HKC 猎鹰二代 G27H2、HKC VG273Q 2K180Hz、HKC T2755U 4K办公屏", "周成文", "赵宇", "https://shop.taobao.com/tb_shop_hkc08"),
        ("pa-exp-09", "lp-zcw", "ent-zcw-02", "xianyu", "EXP-S09", "视界 AOC 高刷显示器店", "tb_zcw_aoc09", "电脑显示器", "AOC Q27G3XMN MiniLED、AOC 爱攻 AG275QXR、AOC 24G4 电竞屏", "周成文", "陈晓雯", "https://www.goofish.com/personal?userId=tb_zcw_aoc09"),
        ("pa-exp-10", "lp-zcw", "ent-zcw-02", "doudian", "EXP-S10", "视界 Dell 戴尔设计屏店（抖店）", "dd_dell10", "电脑显示器", "Dell U2723QE 4K设计屏、Dell U2724DE 120Hz、Dell P2425H 办公屏", "周成文", "林婷", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_dell10"),
        ("pa-exp-11", "lp-zcw", "ent-zcw-02", "xianyu", "EXP-S11", "视界 三星玄龙显示器店", "tb_zcw_sam11", "电脑显示器", "三星 玄龙骑士 G6 OLED、三星 S27D800 4K、LG UltraFine 5K", "周成文", "赵宇", "https://www.goofish.com/personal?userId=tb_zcw_sam11"),
        ("pa-exp-12", "lp-zcw", "ent-zcw-02", "wechat_shop", "EXP-S12", "视界 HKC & LG 联保小店（微信）", "wxs_mon12", "电脑显示器", "HKC G27H2 Pro、LG 27UP850 Type-C 96W一线连显示器", "周成文", "陈晓雯", "https://channels.weixin.qq.com/shop/wxs_mon12"),

        # --- 音箱与桌面喇叭 (ent-zcw-03, lp-zcw, physical) ---
        ("pa-exp-13", "lp-zcw", "ent-zcw-03", "xianyu", "EXP-S13", "声浪哈曼卡顿琉璃专卖店", "tb_zcw_hk13", "音箱与桌面喇叭", "哈曼卡顿 琉璃4代 (Aura Studio 4)、哈曼卡顿 水晶4代、哈曼卡顿 音乐卫星", "周成文", "赵宇", "https://www.goofish.com/personal?userId=tb_zcw_hk13"),
        ("pa-exp-14", "lp-zcw", "ent-zcw-03", "taobao_store", "EXP-S14", "声浪 JBL 蓝牙音响店（淘宝）", "tb_shop_jbl14", "音箱与桌面喇叭", "JBL Pulse 5 炫彩音箱、JBL Charge 5、JBL Flip 6 便携小音箱", "周成文", "林婷", "https://shop.taobao.com/tb_shop_jbl14"),
        ("pa-exp-15", "lp-zcw", "ent-zcw-03", "jd_store", "EXP-S15", "声浪 Marshall 摇滚音箱店（京东）", "jd_pop_mar15", "音箱与桌面喇叭", "Marshall Acton III 桌面音箱、Marshall Stanmore III、Emberton II", "周成文", "赵宇", "https://shop.jd.com/jd_pop_mar15"),
        ("pa-exp-16", "lp-zcw", "ent-zcw-03", "doudian", "EXP-S16", "声浪 Bose 桌面声学馆（抖店）", "dd_bose16", "音箱与桌面喇叭", "Bose SoundLink Max、Bose SoundLink Mini II SE、Bose 智能回音壁", "周成文", "陈晓雯", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_bose16"),
        ("pa-exp-17", "lp-zcw", "ent-zcw-03", "xiaohongshu_shop", "EXP-S17", "声浪哈曼与 JBL 桌面馆（小红书）", "xhs_spk17", "音箱与桌面喇叭", "哈曼卡顿 琉璃4代、JBL 音乐冲击波、Marshall Acton III", "周成文", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_spk17"),

        # --- 耳机与穿戴音频 (ent-lhm-01, lp-lhm, physical) ---
        ("pa-exp-18", "lp-lhm", "ent-lhm-01", "xianyu", "EXP-S18", "聆音 Apple AirPods 国行专营", "tb_lhm_app18", "耳机与穿戴音频", "Apple AirPods Pro 2 (USB-C)、Apple AirPods 4 降噪版、AirPods Max", "刘慧敏", "赵宇", "https://www.goofish.com/personal?userId=tb_lhm_app18"),
        ("pa-exp-19", "lp-lhm", "ent-lhm-01", "jd_store", "EXP-S19", "聆音 Sony 降噪耳机专营（京东）", "jd_pop_sony19", "耳机与穿戴音频", "Sony WH-1000XM5 头戴降噪、Sony WF-1000XM5、Sony LinkBuds S", "刘慧敏", "林婷", "https://shop.jd.com/jd_pop_sony19"),
        ("pa-exp-20", "lp-lhm", "ent-lhm-01", "taobao_store", "EXP-S20", "聆音 Bose 消噪耳机店（淘宝）", "tb_shop_bose20", "耳机与穿戴音频", "Bose QC Ultra 头戴消噪、Bose 大鲨3代入耳、Bose QC45", "刘慧敏", "赵宇", "https://shop.taobao.com/tb_shop_bose20"),
        ("pa-exp-21", "lp-lhm", "ent-lhm-01", "xianyu", "EXP-S21", "聆音森海塞尔 HiFi 耳机店", "tb_lhm_sen21", "耳机与穿戴音频", "森海塞尔 MOMENTUM 4 大馒头、森海塞尔 IE200 监听耳塞、Beats Studio Pro", "刘慧敏", "陈晓雯", "https://www.goofish.com/personal?userId=tb_lhm_sen21"),
        ("pa-exp-22", "lp-lhm", "ent-lhm-01", "doudian", "EXP-S22", "聆音 Beats 潮流耳机店（抖店）", "dd_beats22", "耳机与穿戴音频", "Beats Studio Pro、Beats Fit Pro、Apple AirPods Pro 2", "刘慧敏", "林婷", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_beats22"),

        # --- 3C外设与快充配件 (ent-lhm-02, lp-lhm, physical) ---
        ("pa-exp-23", "lp-lhm", "ent-lhm-02", "taobao_store", "EXP-S23", "极速 Anker 安克快充店（淘宝）", "tb_shop_ank23", "3C外设与快充配件", "Anker 140W 氮化镓快充头、Anker Prime 磁吸充电宝、Anker C240 数据线", "刘慧敏", "赵宇", "https://shop.taobao.com/tb_shop_ank23"),
        ("pa-exp-24", "lp-lhm", "ent-lhm-02", "jd_store", "EXP-S24", "极速绿联数码外设店（京东）", "jd_pop_ugr24", "3C外设与快充配件", "绿联 DXP4800 私有云 NAS、绿联十合一 Type-C 拓展坞、绿联 65W 氮化镓", "刘慧敏", "林婷", "https://shop.jd.com/jd_pop_ugr24"),
        ("pa-exp-25", "lp-lhm", "ent-lhm-02", "xianyu", "EXP-S25", "极速罗技电竞外设严选", "tb_lhm_log25", "3C外设与快充配件", "罗技 GPW 3代 狗屁王鼠标、罗技 MX Master 3S、罗技 K380s 键盘", "刘慧敏", "赵宇", "https://www.goofish.com/personal?userId=tb_lhm_log25"),
        ("pa-exp-26", "lp-lhm", "ent-lhm-02", "doudian", "EXP-S26", "极速小米智能配件店（抖店）", "dd_mi26", "3C外设与快充配件", "小米 120W 氮化镓充电器、小米 20000mAh 自带线充电宝、米家插线板", "刘慧敏", "陈晓雯", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_mi26"),

        # --- 电影票与演出票 (ent-wjx-01, lp-wjx, virtual) ---
        ("pa-exp-27", "lp-wjx", "ent-wjx-01", "xianyu", "EXP-S27", "星幕全国影票综合代出1店", "tb_wjx_my27", "电影票与演出票", "万达影城、银泰影城、CGV影城、猫眼电影、淘票票全国选座特惠", "吴嘉兴", "林婷", "https://www.goofish.com/personal?userId=tb_wjx_my27"),
        ("pa-exp-28", "lp-wjx", "ent-wjx-01", "taobao_store", "EXP-S28", "星幕金逸横店影票店（淘宝）", "tb_shop_tpp28", "电影票与演出票", "金逸影城、横店电影城、博纳影城、淘票票 88VIP 杜比全景声影票", "吴嘉兴", "陈晓雯", "https://shop.taobao.com/tb_shop_tpp28"),
        ("pa-exp-29", "lp-wjx", "ent-wjx-01", "xianyu", "EXP-S29", "星幕万达银泰 IMAX 专营", "tb_wjx_wd29", "电影票与演出票", "万达影城、银泰影城、中影国际影城、卢米埃影城 IMAX 通兑票", "吴嘉兴", "林婷", "https://www.goofish.com/personal?userId=tb_wjx_wd29"),
        ("pa-exp-30", "lp-wjx", "ent-wjx-01", "xiaohongshu_shop", "EXP-S30", "星幕演出与影院通兑（小红书）", "xhs_damai30", "电影票与演出票", "大麦演出话剧票、CGV影城、万达影城、猫眼全国通兑特惠", "吴嘉兴", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_damai30"),
        ("pa-exp-31", "lp-wjx", "ent-wjx-01", "wechat_shop", "EXP-S31", "星幕全国影城选座馆（微信）", "wxs_mov31", "电影票与演出票", "万达影城、银泰影城、横店电影城、金逸影城、猫眼淘票票即时出码", "吴嘉兴", "林婷", "https://channels.weixin.qq.com/shop/wxs_mov31"),
        ("pa-exp-43", "lp-wjx", "ent-wjx-01", "taobao_store", "EXP-S43", "星幕银泰 & CGV 联映店（淘宝）", "tb_shop_yt43", "电影票与演出票", "银泰影城、CGV影城 IMAX 激光厅、万达影城双人爆米花套票", "吴嘉兴", "陈晓雯", "https://shop.taobao.com/tb_shop_yt43"),
        ("pa-exp-44", "lp-wjx", "ent-wjx-01", "doudian", "EXP-S44", "星幕金逸横店博纳通兑（抖店）", "dd_cin44", "电影票与演出票", "金逸影城、横店电影城、博纳影城全国门店电子兑换券", "吴嘉兴", "林婷", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_cin44"),
        ("pa-exp-45", "lp-wjx", "ent-wjx-01", "jd_store", "EXP-S45", "星幕中影 & 卢米埃影票店（京东）", "jd_pop_cin45", "电影票与演出票", "中影国际影城、卢米埃影城、CGV影城、大麦演出通兑券", "吴嘉兴", "陈晓雯", "https://shop.jd.com/jd_pop_cin45"),

        # --- 综合餐饮卡券混卖（点评/抖音/美团全品牌券包混卖，ent-ljg-01） ---
        ("pa-exp-46", "lp-ljg", "ent-ljg-01", "taobao_store", "EXP-S46", "青川全品类茶饮综合券店（淘宝）", "tb_shop_mix46", "综合餐饮卡券", "星巴克、瑞幸咖啡、霸王茶姬、喜茶、库迪咖啡、蜜雪冰城综合卡券包", "林建国", "陈晓雯", "https://shop.taobao.com/tb_shop_mix46"),
        ("pa-exp-47", "lp-ljg", "ent-ljg-01", "doudian", "EXP-S47", "青川快餐综合代金券店（抖店）", "dd_mix47", "综合餐饮卡券", "肯德基KFC、麦当劳、必胜客、汉堡王、达美乐全平台综合兑换券", "林建国", "陈晓雯", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_mix47"),
        ("pa-exp-48", "lp-ljg", "ent-ljg-01", "jd_store", "EXP-S48", "青川咖啡餐饮通用券店（京东）", "jd_pop_mix48", "综合餐饮卡券", "美团大众点评核销券、星巴克、瑞幸、库迪、肯德基、麦当劳混卖", "林建国", "林婷", "https://shop.jd.com/jd_pop_mix48"),
        ("pa-exp-49", "lp-ljg", "ent-ljg-01", "xiaohongshu_shop", "EXP-S49", "青川团购福利综合券铺（小红书）", "xhs_mix49", "综合餐饮卡券", "喜茶、霸王茶姬、蜜雪冰城、海底捞、必胜客综合权益券包", "林建国", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_mix49"),

        # --- 连锁餐饮与快餐单店代付（按具体餐厅品牌单独开店，ent-wjx-03） ---
        ("pa-exp-50", "lp-wjx", "ent-wjx-03", "xianyu", "EXP-S50", "味享点都德全国堂食代付专营", "tb_wjx_ddd50", "连锁餐饮单店代付", "点都德全国门店扫码桌边代付、点都德双人早茶茶位代金买单", "吴嘉兴", "陈晓雯", "https://www.goofish.com/personal?userId=tb_wjx_ddd50"),
        ("pa-exp-51", "lp-wjx", "ent-wjx-03", "xianyu", "EXP-S51", "味享绿茶餐厅全国买单代付店", "tb_wjx_lc51", "连锁餐饮单店代付", "绿茶餐厅全国商场店扫码代付、绿茶烤鸡面包诱惑堂食买单折扣", "吴嘉兴", "陈晓雯", "https://www.goofish.com/personal?userId=tb_wjx_lc51"),
        ("pa-exp-52", "lp-wjx", "ent-wjx-03", "taobao_store", "EXP-S52", "味享海底捞全国火锅代付专店", "tb_shop_hdl52", "连锁餐饮单店代付", "海底捞全时段大学生/黑海代付买单、海底捞夜宵锅底代下单", "吴嘉兴", "林婷", "https://shop.taobao.com/tb_shop_hdl52"),
        ("pa-exp-53", "lp-wjx", "ent-wjx-03", "xianyu", "EXP-S53", "味享肯德基 KFC 极速代下单店", "tb_wjx_kfc53", "连锁餐饮单店代付", "肯德基 KFC 疯狂星期四代下、宅急送外送与堂食扫码极速代付", "吴嘉兴", "陈晓雯", "https://www.goofish.com/personal?userId=tb_wjx_kfc53"),
        ("pa-exp-54", "lp-wjx", "ent-wjx-03", "xiaohongshu_shop", "EXP-S54", "味享麦当劳麦乐送代付店（小红书）", "xhs_mcd54", "连锁餐饮单店代付", "麦当劳麦乐送极速代下单、随心配 1+1 与板烧套餐堂食扫码代付", "吴嘉兴", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_mcd54"),
        ("pa-exp-55", "lp-wjx", "ent-wjx-03", "wechat_shop", "EXP-S55", "味享必胜客全国买单代付店（微信）", "wxs_ph55", "连锁餐饮单店代付", "必胜客比萨牛排堂食买单代付、必胜客尖叫星期三外送代下单", "吴嘉兴", "林婷", "https://channels.weixin.qq.com/shop/wxs_ph55"),
        ("pa-exp-56", "lp-wjx", "ent-wjx-03", "doudian", "EXP-S56", "味享汉堡王全国点餐代付店（抖店）", "dd_bk56", "连锁餐饮单店代付", "汉堡王皇堡套餐到店自提代下单、全国直营门店扫码代付", "吴嘉兴", "赵宇", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_bk56"),
        ("pa-exp-57", "lp-wjx", "ent-wjx-03", "taobao_store", "EXP-S57", "味享达美乐比萨30分钟代付店", "tb_shop_dom57", "连锁餐饮单店代付", "达美乐比萨周二周三七折代下单、金沙咸蛋黄卷边比萨极速代付", "吴嘉兴", "林婷", "https://shop.taobao.com/tb_shop_dom57"),

        # --- 景区与乐园门票 (ent-wjx-02, lp-wjx, virtual) ---
        ("pa-exp-32", "lp-wjx", "ent-wjx-02", "xianyu", "EXP-S32", "漫游上海迪士尼门票专营", "tb_wjx_shdl32", "景区与乐园门票", "上海迪士尼一日成人票、上海迪士尼早享卡、迪士尼尊享卡八项套装", "吴嘉兴", "陈晓雯", "https://www.goofish.com/personal?userId=tb_wjx_shdl32"),
        ("pa-exp-33", "lp-wjx", "ent-wjx-02", "taobao_store", "EXP-S33", "漫游东京迪士尼(东迪)电子票（淘宝）", "tb_shop_tkdl33", "景区与乐园门票", "东京迪士尼(东迪)陆地园区票、东迪海洋园区电子票、东京迪士尼DPA快速通行指导", "吴嘉兴", "陈晓雯", "https://shop.taobao.com/tb_shop_tkdl33"),
        ("pa-exp-34", "lp-wjx", "ent-wjx-02", "jd_store", "EXP-S34", "漫游北京环球影城票务馆（京东）", "jd_pop_ubr34", "景区与乐园门票", "北京环球影城全天指定日门票、环球优速通5项/全项、冬日假日季套票", "吴嘉兴", "林婷", "https://shop.jd.com/jd_pop_ubr34"),
        ("pa-exp-35", "lp-wjx", "ent-wjx-02", "doudian", "EXP-S35", "漫游珠海/广州长隆度假门票（抖店）", "dd_cl35", "景区与乐园门票", "珠海长隆海洋王国门票、广州长隆野生动物世界门票、长隆大马戏VIP票", "吴嘉兴", "赵宇", "https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?shop=dd_cl35"),
        ("pa-exp-36", "lp-wjx", "ent-wjx-02", "xiaohongshu_shop", "EXP-S36", "漫游全球乐园门票精选铺（小红书）", "xhs_park36", "景区与乐园门票", "上海迪士尼早享卡、东京迪士尼(东迪)电子票、北京环球影城门票", "吴嘉兴", "陈晓雯", "https://www.xiaohongshu.com/user/profile/xhs_park36"),

        # --- 影音与数字会员 (ent-csy-01, lp-csy, virtual) ---
        ("pa-exp-37", "lp-csy", "ent-csy-01", "xianyu", "EXP-S37", "光影腾讯爱奇艺会员直充店", "tb_csy_vip37", "影音与数字会员", "腾讯视频 SVIP 电视端季卡/年卡、爱奇艺白金会员、爱奇艺黄金月卡", "陈思远", "林婷", "https://www.goofish.com/personal?userId=tb_csy_vip37"),
        ("pa-exp-38", "lp-csy", "ent-csy-01", "taobao_store", "EXP-S38", "光影哔哩哔哩音乐会员店（淘宝）", "tb_shop_bili38", "影音与数字会员", "哔哩哔哩大会员年卡、网易云音乐黑胶 VIP、QQ音乐豪华绿钻直充", "陈思远", "陈晓雯", "https://shop.taobao.com/tb_shop_bili38"),
        ("pa-exp-39", "lp-csy", "ent-csy-01", "xianyu", "EXP-S39", "光影百度网盘 SVIP 会员铺", "tb_csy_bd39", "影音与数字会员", "百度网盘 SVIP 年卡激活码、百度网盘单日极速下载券、阿里云盘 SVIP", "陈思远", "林婷", "https://www.goofish.com/personal?userId=tb_csy_bd39"),

        # --- AI商业生图与视觉设计 (ent-csy-02, lp-csy, service) ---
        ("pa-exp-40", "lp-csy", "ent-csy-02", "taobao_store", "EXP-S40", "画境 Midjourney 商业生图工坊", "tb_shop_mj40", "AI商业生图与视觉设计", "Midjourney 电商白底图换背景、AI模特换装商业图、产品场景精绘", "陈思远", "林婷", "https://shop.taobao.com/tb_shop_mj40"),
        ("pa-exp-41", "lp-csy", "ent-csy-02", "xianyu", "EXP-S41", "画境 Photoshop 商业精修店", "tb_csy_ps41", "AI商业生图与视觉设计", "Photoshop 电商主图详情页排版、PS人像商业精修、商品去水印修瑕", "陈思远", "林婷", "https://www.goofish.com/personal?userId=tb_csy_ps41"),
        ("pa-exp-42", "lp-csy", "ent-csy-02", "wechat_shop", "EXP-S42", "画境 Figma UI 设计服务店（微信）", "wxs_fig42", "AI商业生图与视觉设计", "Figma 小程序与桌面工作台 UI 规范稿、SaaS 界面设计、图标视觉规范", "陈思远", "陈晓雯", "https://channels.weixin.qq.com/shop/wxs_fig42"),
    ]

    proxy_bind_map = {
        "pa-exp-50": "px-18",
        "pa-exp-43": "px-18",
        "pa-exp-51": "px-19",
        "pa-exp-44": "px-19",
        "pa-exp-01": "px-20",
        "pa-exp-07": "px-20",
        "pa-exp-46": "px-21",
        "pa-exp-45": "px-22",
        "pa-exp-13": "px-22",
    }
    ads_bind_map = {
        "pa-exp-50": "ads-21",
        "pa-exp-43": "ads-21",
        "pa-exp-51": "ads-22",
        "pa-exp-44": "ads-22",
        "pa-exp-01": "ads-23",
        "pa-exp-07": "ads-23",
        "pa-exp-46": "ads-24",
        "pa-exp-45": "ads-25",
        "pa-exp-13": "ads-25",
    }

    pa_inserts = []
    for idx, (pid, lid, eid, plat, acode, dname, login_id, s_cat, s_items, _lp_name, op_staff, surl) in enumerate(expanded_stores, start=1):
        maj = ENTITY_SPECIALTY_DEFAULTS[eid][0]
        ali_s = sales_ali_by_ent[eid]
        px_id = proxy_bind_map.get(pid)
        ads_id = ads_bind_map.get(pid)
        if plat == "xianyu":
            ch, bps, mch, cyc = "alipay_direct", 60, f"闲鱼担保->{acode}", "买家确认收货实时"
        elif plat == "wechat_shop":
            ch, bps, mch, cyc = "wechat_pay_mch", 200, f"mch_exp_{idx:03d}", "确认收货T+1提现"
        elif plat == "xiaohongshu_shop":
            ch, bps, mch, cyc = "xhs_merchant", 200, f"xhs_mch_{idx:03d}", "T+7千帆结算"
        elif plat == "doudian":
            ch, bps, mch, cyc = "douyin_pay_mch", 200, f"dy_mch_{idx:03d}", "T+3巨量聚合结算"
        elif plat == "jd_store":
            ch, bps, mch, cyc = "jd_wallet_mch", 200, f"jd_mch_{idx:03d}", "T+3京东钱包结算"
        else:
            ch, bps, mch, cyc = "alipay_direct", 150, f"tb_alipay_{idx:03d}", "确认收货实时"
        gmv = 1850000 + (idx % 9) * 380000
        cost = int(gmv * 0.72)
        dep = 100000 if plat in ("xianyu", "taobao_store", "xiaohongshu_shop") else 200000
        pa_inserts.append((
            pid, lid, eid, plat, acode, dname, login_id, "sales_only",
            s_items, None, ali_s, ads_id, px_id, None, None,
            ch, mch, "经营者结算专卡", cyc, bps, dep, "主账户备付", 25000, gmv, cost, int(gmv * 0.02),
            "同营业执照独立申报" if maj != "service" else "服务类独立核算", f"ERP-SAL-{acode}",
            f"日均{18 + (idx % 25)}单", op_staff, maj, s_cat, s_items, surl, "active",
            f"扩容品牌专营店（{s_cat}）"
        ))

    cur.executemany(
        """INSERT OR IGNORE INTO platform_accounts
           (id, legal_person_id, business_entity_id, platform, account_code, display_name, platform_login_id,
            account_role, virtual_biz_usage, bound_sim_id, alipay_account_id, adspower_profile_id, proxy_ip_id,
            physical_device_id, lead_target_account_id, settlement_channel, merchant_account_no, settlement_bank_ref,
            settlement_cycle, commission_rate_bps, deposit_fen, deposit_source_ref, frozen_balance_fen,
            month_gmv_fen, month_cost_fen, month_refund_fen, tax_invoice_mode, finance_book_code, daily_quota_note,
            operator_staff, biz_major_type, selling_category, selling_items, store_url, account_status, notes)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        pa_inserts,
    )
    # 同步刷新已有店铺的主营分类与家宽映射（兼容旧库热升）
    for pid, px_id in proxy_bind_map.items():
        cur.execute("UPDATE platform_accounts SET proxy_ip_id = ? WHERE id = ? AND (proxy_ip_id IS NULL OR proxy_ip_id = '')", (px_id, pid))


def init_db(db_path: Path = DEFAULT_DB_PATH, force_reset: bool = False) -> sqlite3.Connection:
    from device_adspower_health_seed import ensure_cluster_and_health_seeded
    from tutorial_and_gap_seed import ensure_tutorials_and_gaps_seeded
    from vault_security import ensure_vault_tables_and_seed
    from workbench_governance_seed import ensure_governance_seeded
    from tutorial_ledger_seed import ensure_tutorial_ledger_seeded

    if force_reset and db_path.exists():
        db_path.unlink()
    first_create = not db_path.exists()
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA_SQL)
    ensure_store_catalog_schema_and_seed(conn)
    cur = conn.cursor()
    count = cur.execute("SELECT COUNT(*) FROM legal_persons").fetchone()[0]
    if first_create or count == 0:
        seed_database(conn)
        ensure_store_catalog_schema_and_seed(conn)
    ensure_tutorials_and_gaps_seeded(conn)
    ensure_cluster_and_health_seeded(conn)
    ensure_governance_seeded(conn)
    ensure_tutorial_ledger_seeded(conn)
    sync_phone_bindings(conn)
    conn.commit()
    ensure_vault_tables_and_seed(conn)
    return conn


if __name__ == "__main__":
    c = init_db(force_reset=True)
    print(f"Database initialized at {DEFAULT_DB_PATH}")
    for tbl in [
        "legal_persons", "business_entities", "tax_registrations", "annual_reports",
        "alipay_accounts", "alipay_bills", "carrier_quotas", "sim_cards", "sim_fee_records",
        "proxy_ips", "physical_devices", "adspower_profiles", "platform_accounts", "phone_bindings"
    ]:
        n = c.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        print(f"  {tbl:20s}: {n} rows")
    c.close()
