#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
自动化全量验证脚本：验证全量台账数据结构、API CRUD、导出、续期/话费/换绑动作及五大税法与风控硬拦截规则
"""

from __future__ import annotations
import datetime
import json
import os
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from vault_security import compute_totp


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def req_json(base: str, path: str, method: str = "GET", body: dict | None = None, extra_headers: dict | None = None) -> tuple[int, dict]:
    data = None if body is None else json.dumps(body).encode("utf-8")
    hdrs = {"Content-Type": "application/json"} if data else {}
    if extra_headers:
        hdrs.update(extra_headers)
    r = urllib.request.Request(
        base + path,
        data=data,
        method=method,
        headers=hdrs,
    )
    try:
        with urllib.request.urlopen(r, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


def main() -> None:
    tmp_dir = Path(tempfile.mkdtemp(prefix="ledger_test_"))
    test_db = tmp_dir / "test_ledger.sqlite"
    port = find_free_port()
    base = f"http://127.0.0.1:{port}"

    env = os.environ.copy()
    env["LEDGER_PORT"] = str(port)
    env["LEDGER_DB_PATH"] = str(test_db)
    env["LEDGER_ALLOW_LOCAL_CRAWL"] = "1"

    from tutorial_media_catalog import TUTORIAL_VIDEO_CATALOG, find_tutorial_media_dir

    if find_tutorial_media_dir() is None:
        tmp_media = tmp_dir / "shop_tutorial"
        tmp_media.mkdir(parents=True, exist_ok=True)
        stub_mp4 = b"\x00\x00\x00\x18ftypisom\x00\x00\x02\x00isomiso2" + (b"\x00" * 4072)
        for slug in TUTORIAL_VIDEO_CATALOG:
            (tmp_media / slug).write_bytes(stub_mp4)
        env["LEDGER_TUTORIAL_MEDIA_DIR"] = str(tmp_media)

    proc = subprocess.Popen(
        [sys.executable, str(ROOT / "ledger_server.py")],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    try:
        # Wait server ready
        for _ in range(30):
            try:
                code, h = req_json(base, "/api/health")
                if code == 200 and h.get("ok"):
                    break
            except Exception:
                time.sleep(0.15)
        else:
            raise RuntimeError("Server failed to start")

        # Case 1: Bootstrap structure & 1号签约委托客户林建国 1客户->4受托主体->4税->4年报->14企支->14闲鱼店+全平台
        code, boot_res = req_json(base, "/api/bootstrap?today=2026-11-14")
        assert code == 200 and boot_res["ok"], "bootstrap failed"
        d = boot_res["data"]
        ljg_ents = [e for e in d["business_entities"] if e["legal_person_id"] == "lp-ljg"]
        ljg_alis = [a for a in d["alipay_accounts"] if a["legal_person_id"] == "lp-ljg"]
        ljg_tax = [t for t in d["tax_registrations"] if t["legal_person_id"] == "lp-ljg"]
        ljg_ar = [a for a in d["annual_reports"] if a["legal_person_id"] == "lp-ljg"]
        ljg_xy_sales = [p for p in d["platform_accounts"] if p["legal_person_id"] == "lp-ljg" and p["platform"] == "xianyu" and p["account_role"] == "sales_only"]
        assert len(ljg_ents) == 4, f"Expected 4 licenses for LJG, got {len(ljg_ents)}"
        assert len(ljg_tax) == 4, f"Expected 4 tax registrations for LJG, got {len(ljg_tax)}"
        assert len(ljg_ar) == 4, f"Expected 4 annual reports for LJG, got {len(ljg_ar)}"
        assert len(ljg_alis) == 14, f"Expected 14 enterprise Alipays for LJG, got {len(ljg_alis)}"
        assert len(ljg_xy_sales) == 14, f"Expected 14 Xianyu stores for LJG, got {len(ljg_xy_sales)}"
        assert all(g["passed"] for g in d["guardrails"]), f"Initial guardrails should all pass: {d['guardrails']}"
        print("[PASS] Case 1: 1委托客户 -> 4受托主体 / 4税务 / 4工商年报 / 14企支 / 14闲鱼店+全矩阵基准核验通过")

        # Case 2: 税法红线阻断 - 跨营业执照主体因公支付串户
        code, res = req_json(base, "/api/records/alipay_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-02",
            "account_code": "ALI-BAD-CROSS",
            "account_name": "跨主体测试采购号",
            "login_email": "bad_cross@qingchuan-ops.cn",
            "trade_direction": "purchase_only",
            "is_entity_master_fund": 0,
            "corporate_pay_enabled": 1,
            "master_alipay_id": "ali-01",  # ali-01 belongs to ent-ljg-01!
        })
        assert code == 400 and res.get("rule_blocked"), f"Cross-entity corporate pay must fail: {res}"
        print(f"[PASS] Case 2: 跨营业执照因公支付串户成功阻断 -> {res['error']}")

        # Case 3: 主体 3选1 唯一主户阻断
        code, res = req_json(base, "/api/records/alipay_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-01",
            "account_code": "ALI-BAD-MASTER2",
            "account_name": "重复主资金池",
            "login_email": "bad_master2@qingchuan-ops.cn",
            "trade_direction": "master_fund",
            "is_entity_master_fund": 1,
        })
        assert code == 400 and res.get("rule_blocked"), f"2nd master fund in same entity must fail: {res}"
        print(f"[PASS] Case 3: 同主体重复设第2个主资金号成功阻断 -> {res['error']}")

        # Case 4: 买卖隔离阻断 - 销售支付宝绑给大众点评买卡券号
        code, res = req_json(base, "/api/records/platform_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-01",
            "platform": "dianping",
            "account_code": "DP-BAD-SELL",
            "display_name": "违规买券号",
            "platform_login_id": "dp_bad",
            "account_role": "purchase_only",
            "alipay_account_id": "ali-02",  # sales_only!
            "proxy_ip_id": "px-16",
        })
        assert code == 400 and res.get("rule_blocked"), f"Sales Alipay bound to purchase account must fail: {res}"
        print(f"[PASS] Case 4: 买卖混用（销售支付宝绑买券号）成功阻断 -> {res['error']}")

        # Case 5: 家宽规则 - 同一平台共用同一家宽必须阻断，不同平台复用同一家宽必须放行！
        code, res = req_json(base, "/api/records/platform_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-01",
            "platform": "xianyu",
            "account_code": "XY-DUP-PROXY",
            "display_name": "撞IP闲鱼店",
            "platform_login_id": "tb_dup_px",
            "account_role": "sales_only",
            "alipay_account_id": "ali-02",
            "proxy_ip_id": "px-01",  # px-01 already has pa-xy-01 (xianyu)!
        })
        assert code == 400 and res.get("rule_blocked"), f"Same-platform proxy reuse must fail: {res}"
        print(f"[PASS] Case 5a: 同一平台共用家宽IP成功阻断 -> {res['error']}")

        # Positive cross-platform reuse on px-08 (px-08 currently has xianyu only -> add dianping purchase account!)
        code, res = req_json(base, "/api/records/platform_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-02",
            "platform": "dianping",
            "account_code": "DP-OK-REUSE08",
            "display_name": "合法跨平台复用点评买券号",
            "platform_login_id": "dp_ok_px08",
            "account_role": "purchase_only",
            "alipay_account_id": "ali-08",
            "proxy_ip_id": "px-08",
        })
        assert code == 200 and res.get("ok"), f"Cross-platform proxy reuse should succeed: {res}"
        print("[PASS] Case 5b: 不同平台（闲鱼+大众点评）在同窗口家宽下复用成功放行")

        # Case 5c: 2026-11-28 铁律 - 1 条家宽返代 IP 只能独占绑定 1 个 AdsPower 浏览器窗口，严禁 2 个窗口共用 1 条家宽！
        multi_win = [px["proxy_code"] for px in d["proxy_ips"] if int(px.get("bound_window_count") or 0) > 1]
        assert not multi_win, f"Seed data violates 1-proxy-1-window rule: {multi_win}"
        code, win_blk = req_json(base, "/api/records/adspower_profiles", "POST", {
            "profile_code": "ADS-DUP-PX08",
            "ads_serial_no": "998",
            "ads_user_id": "dup_px08_test",
            "window_name": "违规第2个共家宽窗口",
            "role_isolation": "marketing_only",
            "host_device_id": "dev-pc-01",
            "proxy_ip_id": "px-08",  # px-08 already bound to ads-08!
        })
        assert code == 400 and win_blk.get("rule_blocked") and "一宽带一窗口" in win_blk.get("error", ""), f"2nd window sharing px-08 must fail: {win_blk}"
        print(f"[PASS] Case 5c: 一宽带一窗口红线阻断（禁止2个浏览器窗口共用1条家宽）+ 全库基线100% 1:1核验通过 -> {win_blk['error']}")

        # Case 6: 防直连删除保护 - 删除在用代理 IP 必须阻断
        code, res = req_json(base, "/api/records/proxy_ips/px-12", "DELETE")
        assert code == 400 and res.get("rule_blocked"), f"Deleting active proxy must fail: {res}"
        print(f"[PASS] Case 6: 在用家宽代理删除保护成功阻断 -> {res['error']}")

        # Case 7: 运营商一主4副动态配额阻断（林建国移动原有1张+已开4张=满5张）
        code, res = req_json(base, "/api/records/sim_cards", "POST", {
            "legal_person_id": "lp-ljg",
            "phone_number": "13857126299",
            "carrier": "中国移动",
            "card_category": "company_sub",
            "real_name_holder": "林建国",
            "billing_mode": "shared_master",
            "master_sim_id": "sim-01",
        })
        assert code == 400 and res.get("rule_blocked"), f"Exceeding 5-card carrier quota must fail: {res}"
        print(f"[PASS] Case 7: 运营商一主4副（扣除个人存量卡后）超额开卡成功阻断 -> {res['error']}")

        # Case 8: 代理续期、话费充值流水、外部合约卡一键批量换绑迁移、CSV导出
        code, res = req_json(base, "/api/actions/proxy-renew", "POST", {"proxy_ip_id": "px-12", "months": 1})
        assert code == 200 and res.get("ok"), f"Proxy renew failed: {res}"

        code, res = req_json(base, "/api/actions/sim-fee", "POST", {"sim_card_id": "sim-16", "change_type": "recharge", "amount_yuan": 50, "notes": "自动化验收充值"})
        assert code == 200 and res.get("balance_fen") == 5900, f"SIM recharge failed: {res}"

        code, res = req_json(base, "/api/actions/sim-rebind", "POST", {"old_sim_id": "sim-12", "new_sim_id": "sim-14"})
        assert code == 200 and res.get("ok"), f"SIM batch rebind failed: {res}"

        with urllib.request.urlopen(base + "/api/export/proxy_ips.csv", timeout=5) as csv_resp:
            assert csv_resp.status == 200 and len(csv_resp.read()) > 200
        print("[PASS] Case 8: 家宽续期、话费台账记账、外部卡一键换绑迁移、CSV导出全部验证通过")

        # Case 9: 全量密码保险箱（ENCv1 落盘加密 + 锁定态 401 阻断 + RFC 6238 TOTP 解锁 + 单条解密审计 + 立即上锁）
        assert all(px["proxy_pass"] == "••••••••" for px in d["proxy_ips"]), "proxy_pass must be masked in bootstrap"
        assert d["vault"]["unlocked"] is False and d["vault"]["total_count"] >= 100, "Vault should default locked with >100 items"
        assert "ENCv1$" not in json.dumps(d["vault"]["items"]), "Ciphertexts must never leak in public summary"

        # Check SQLite directly: zero plaintext in credential_vault
        sconn = sqlite3.connect(str(test_db))
        enc_rows = sconn.execute("SELECT category, login_password_enc FROM credential_vault").fetchall()
        sconn.close()
        cats = {r[0] for r in enc_rows}
        assert cats == {"gov_tax", "alipay", "platform", "network_ads", "device_sim"}, f"Missing categories: {cats}"
        assert all(r[1].startswith("ENCv1$") for r in enc_rows), "Every stored login password must be ENCv1 encrypted"

        # Reveal while locked -> 401
        code, rev_locked = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-ali-01"})
        assert code == 401 and rev_locked.get("vault_locked") is True, f"Locked vault must reject reveal: {rev_locked}"

        # Setup QR + RFC 6238 TOTP unlock
        code, qr_res = req_json(base, "/api/vault/setup-qr", "GET")
        assert code == 200 and "<svg" in qr_res["data"]["qr_svg"] and len(qr_res["data"]["secret_b32"]) >= 16
        valid_otp = compute_totp(qr_res["data"]["secret_b32"])

        # Wrong OTP -> 401
        code, bad_otp = req_json(base, "/api/vault/unlock-totp", "POST", {"code": "000000" if valid_otp != "000000" else "999999"})
        assert code == 401, "Wrong OTP must return 401"

        # Valid OTP -> 200 + token
        code, ok_otp = req_json(base, "/api/vault/unlock-totp", "POST", {"code": valid_otp})
        assert code == 200 and ok_otp.get("token"), f"Valid OTP unlock failed: {ok_otp}"
        v_hdr = {"X-Vault-Token": ok_otp["token"]}

        # Single-item reveal with token -> decrypted secret
        code, rev_ok = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-ali-01"}, extra_headers=v_hdr)
        assert code == 200 and "AliPay$Login#" in rev_ok["secret"]["login_password"], f"Decrypt mismatch: {rev_ok}"
        assert len(rev_ok["secret"]["secondary_password"]) == 6, "Expected 6-digit Alipay shield password"

        # Save new encrypted item
        code, sv_res = req_json(base, "/api/vault/save", "POST", {
            "category": "platform",
            "legal_person_id": "lp-ljg",
            "title": "测试新增淘宝网店密钥",
            "login_account": "tb_test_vault_01",
            "login_password": "MySuperSecret#2026!",
            "secondary_label": "提现口令",
            "secondary_password": "881920",
        }, extra_headers=v_hdr)
        assert code == 200 and sv_res.get("id")

        # Manual lock -> token immediately revoked
        code, lk_res = req_json(base, "/api/vault/lock", "POST", {}, extra_headers=v_hdr)
        assert code == 200 and lk_res.get("ok")
        code, rev_after_lock = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-ali-01"}, extra_headers=v_hdr)
        assert code == 401, "Revoked token must immediately fail with 401"
        print(f"[PASS] Case 9: 全量密码保险箱 ({len(enc_rows)}条ENCv1密文 · iPhone扫码TOTP解锁 · 单条按需解密 · 审计与手动上锁) 全部验证通过")

        # Case 10: 单账号专属财务逻辑与损益预留槽（多清算通道、鱼小铺1.6%佣金、退券冲回/保证金流水、财务CSV导出）
        pa_by_id = {p["id"]: p for p in d["platform_accounts"]}
        assert all(p.get("settlement_channel") and p.get("finance_book_code") for p in d["platform_accounts"]), "Every account must have finance slots populated"
        assert pa_by_id["pa-xy-01"]["settlement_channel"] == "alipay_direct" and pa_by_id["pa-xy-01"]["commission_rate_bps"] == 60
        assert pa_by_id["pa-xy-09"]["commission_rate_bps"] == 160, "Yuxiaopu must have 160 bps (1.60%) commission"
        assert pa_by_id["pa-wxs-01"]["settlement_channel"] == "wechat_pay_mch" and "mch_" in pa_by_id["pa-wxs-01"]["merchant_account_no"]
        assert pa_by_id["pa-dp-01"]["settlement_channel"] == "corporate_pay_deduct"
        assert pa_by_id["pa-xhsm-01"]["settlement_channel"] == "no_settlement"

        # Block setting settlement channel on marketing_only account
        code, bad_fin = req_json(base, "/api/records/platform_accounts/pa-xhsm-01", "PUT", {"settlement_channel": "alipay_direct"})
        assert code == 400 and bad_fin.get("rule_blocked"), f"Marketing account must block payment channel: {bad_fin}"

        # Persist custom financial slot update on WeChat Shop
        code, ok_fin = req_json(base, "/api/records/platform_accounts/pa-wxs-01", "PUT", {
            "merchant_account_no": "mch_168830101_PROD",
            "commission_rate_bps": 180,
            "finance_book_code": "KD-1012-WXS01",
        })
        assert code == 200 and ok_fin.get("ok"), f"Updating account finance slots failed: {ok_fin}"

        # Record purchase refund clawback & deposit return bills
        code, rfd_bill = req_json(base, "/api/records/alipay_bills", "POST", {
            "bill_date": "2026-11-14",
            "business_entity_id": "ent-ljg-02",
            "alipay_account_id": "ali-08",
            "deducted_master_alipay_id": "ali-05",
            "related_platform_account_id": "pa-dy-01",
            "flow_direction": "inflow_purchase_refund",
            "biz_scene": "抖音团购过期未核销原路退券冲回主户",
            "counterparty": "抖音生活服务商户平台",
            "amount_fen": 17000,
            "oa_finance_voucher_no": "OA-RFD-20261114-09",
        })
        assert code == 200 and rfd_bill.get("id"), f"Purchase refund bill insert failed: {rfd_bill}"

        with urllib.request.urlopen(base + "/api/export/account_finance.csv", timeout=5) as fcsv:
            csv_txt = fcsv.read().decode("utf-8-sig")
            assert fcsv.status == 200 and "mch_168830101_PROD" in csv_txt and "KD-1012-WXS01" in csv_txt
        print("[PASS] Case 10: 每个账号专属财务预留槽（多通道清算·差异化费率·退券原路冲回·保证金·ERP映射与财务CSV）全部验证通过")

        # =====================================================================
        # Case 11: 密码库 ↔ AdsPower Authenticator 联动 & 员工免明文托管 RBAC 硬边界
        # =====================================================================
        emp_zy_hdr = {"X-Ledger-Role": "employee", "X-Ledger-Staff": urllib.parse.quote("赵宇")}
        sup_hdr = {"X-Ledger-Role": "supervisor", "X-Ledger-Staff": urllib.parse.quote("周安")}
        boss_hdr = {"X-Ledger-Role": "boss", "X-Ledger-Staff": urllib.parse.quote("老板")}

        # 11a. 员工与主管调 /api/vault/reveal 必须硬返 403！
        code, emp_rev = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-plat-pa-xy-05"}, extra_headers=emp_zy_hdr)
        assert code == 403 and (emp_rev.get("rbac_blocked") or emp_rev.get("rule_blocked")), f"Employee reveal must be 403: {emp_rev}"
        code, sup_rev = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-ali-01"}, extra_headers=sup_hdr)
        assert code == 403 and (sup_rev.get("rbac_blocked") or sup_rev.get("rule_blocked")), f"Supervisor reveal must be 403: {sup_rev}"

        # 11b. 员工 bootstrap 仅见本人名下受限槽位，绝不含他人或政务税务密码
        code, emp_boot = req_json(base, "/api/bootstrap", "GET", extra_headers=emp_zy_hdr)
        assert code == 200 and emp_boot["ok"]
        emp_items = emp_boot["data"]["vault"]["items"]
        assert len(emp_items) > 0 and all(it["assigned_staff"] == "赵宇" for it in emp_items), f"Employee scope leak: {emp_items}"
        assert all(it["category"] in ("platform", "alipay") for it in emp_items)

        # 11c. 员工领用本人店铺 6 位 Authenticator 动态码 -> 200（无明文密码泄露）；领用他人店铺 -> 403！
        zy_cred = next(it for it in emp_items if it.get("adspower_profile_id") == "ads-05" or it.get("target_id") == "pa-xy-05")
        cxw_cred = next(it for it in d["vault"]["items"] if it.get("assigned_staff") == "陈晓雯" and it["category"] == "platform")
        code, own_otp = req_json(base, "/api/vault/employee-totp", "POST", {"credential_id": zy_cred["id"]}, extra_headers=emp_zy_hdr)
        assert code == 200 and len(own_otp["data"]["code"]) == 6 and own_otp["data"]["code"].isdigit(), f"Employee TOTP failed: {own_otp}"
        assert "password" not in json.dumps(own_otp["data"]).lower(), "Plaintext password must never appear in employee-totp response"

        code, other_otp = req_json(base, "/api/vault/employee-totp", "POST", {"credential_id": cxw_cred["id"]}, extra_headers=emp_zy_hdr)
        assert code == 403 and (other_otp.get("rbac_blocked") or other_otp.get("rule_blocked")), f"Cross-employee TOTP must be 403: {other_otp}"

        # 11d. 员工在开店时单向加密锁入新密码 & 同步 AdsPower（且锁入后依然 403 不可反查）
        code, lockin_res = req_json(base, "/api/vault/employee-lock-in", "POST", {
            "target_table": "platform_accounts",
            "target_id": "pa-wyq-xy02",
            "title": "WYQ-XY02 · 山屿优选卡券2店",
            "login_account": "tb_wyq9002",
            "login_password": "NewStore#LockIn2026!",
            "secondary_password": "654321",
        }, extra_headers=emp_zy_hdr)
        assert code == 200 and lockin_res.get("credential_id"), f"Employee one-way lock-in failed: {lockin_res}"
        code, rev_own_after = req_json(base, "/api/vault/reveal", "POST", {"id": lockin_res["credential_id"]}, extra_headers=emp_zy_hdr)
        assert code == 403, "Employee still must not reveal even after locking in password"

        # 11e. 老板同步密码+fakey 至 AdsPower & 员工唤起本人专窗
        code, sync_ads = req_json(base, "/api/adspower/sync-credential", "POST", {
            "credential_id": zy_cred["id"],
            "adspower_profile_id": "ads-05",
        }, extra_headers=boss_hdr)
        assert code == 200 and sync_ads["data"]["ads_user_id"] == "k9x2m05" and sync_ads["data"]["has_fakey"] is True, f"AdsPower sync failed: {sync_ads}"

        code, open_win = req_json(base, "/api/adspower/open-window", "POST", {"adspower_profile_id": "ads-05"}, extra_headers=emp_zy_hdr)
        assert code == 200 and open_win["data"]["profile_code"] == "ADS-005", f"AdsPower open window failed: {open_win}"
        print("[PASS] Case 11: 密码库 ↔ AdsPower Authenticator (fakey) 桥接 & 员工免明文托管 RBAC (403防泄密/6位动态码/单向锁库) 全部验证通过")

        # =====================================================================
        # Case 12: 企业支付宝(15步) ↔ 闲鱼开店(18步) 双轨双锁状态机 & 禁填0 & 历史意见保留
        # =====================================================================
        code, ali_tpl = req_json(base, "/api/tutorials/template?id=tpl-alipay-ent")
        code2, xy_tpl = req_json(base, "/api/tutorials/template?id=tpl-xianyu-store")
        assert sum(len(s["steps"]) for s in ali_tpl["data"]["stages"]) == 15, "Alipay tutorial must have 15 steps"
        assert sum(len(s["steps"]) for s in xy_tpl["data"]["stages"]) == 18, "Xianyu tutorial must have 18 steps"

        # 12a. Gate-1 验证：上游 ali-18 未过 C10 前，闲鱼店 pa-wyq-xy02 强提 S09 必须 400 阻断！
        code, gate1_blk = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-wyq-xy02",
            "step_code": "S09",
            "materials": {"ent_shop_cert": "试图强闯企业店认证"},
            "confirmed": True,
        }, extra_headers=emp_zy_hdr)
        assert code == 400 and gate1_blk.get("rule_blocked") and "C10" in gate1_blk.get("error", ""), f"Gate-1 must block S09: {gate1_blk}"

        # 老板先驳回赵宇在 S09 上的违规跳步申请 skip-req-demo-01
        code, sk_rej = req_json(base, "/api/onboarding/skip-verdict", "POST", {
            "skip_id": "skip-req-demo-01",
            "verdict": "reject",
            "boss_note": "企业店必须完成企业管家授权，严禁跳过！",
        }, extra_headers=boss_hdr)
        assert code == 200 and sk_rej["ok"]

        # 赵宇提交上游支付宝 ali-18 的 C10 -> 主管周安审核通过 -> Gate-1 自动解锁 S09！
        code, c10_sub = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-ali-ali-18",
            "step_code": "C10",
            "materials": {"ent_steward_img": "ali18_c10_enterprise_steward_ok.png"},
            "confirmed": True,
        }, extra_headers=emp_zy_hdr)
        assert code == 200 and c10_sub["status"] == "submitted", f"C10 submit failed: {c10_sub}"

        code, c10_rev = req_json(base, "/api/onboarding/review-step", "POST", {
            "case_id": "case-ali-ali-18",
            "step_code": "C10",
            "verdict": "approve",
            "review_note": "委托客户法人现场企业管家授权截图清晰无误，放行！",
        }, extra_headers=sup_hdr)
        assert code == 200 and c10_rev["ok"]

        # 现在再提交 pa-wyq-xy02 的 S09 立即畅通无阻！
        code, s09_ok = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-wyq-xy02",
            "step_code": "S09",
            "materials": {"ent_store_cert_img": "wyq_xy02_ent_license_verified.png"},
            "confirmed": True,
        }, extra_headers=emp_zy_hdr)
        assert code == 200 and s09_ok["status"] == "submitted", f"S09 should unlock after C10 approved: {s09_ok}"

        # 12b. Gate-2 验证：上游 ali-13 的 D15 尚处于 submitted 未审核通过前，闲鱼14店 S18 上架必须 400 阻断！
        emp_lt_hdr = {"X-Ledger-Role": "employee", "X-Ledger-Staff": urllib.parse.quote("林婷")}
        code, gate2_blk = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-xy-14",
            "step_code": "S18",
            "materials": {"launch_ready_note": "试图未核对账单API直接开售"},
            "confirmed": True,
        }, extra_headers=emp_lt_hdr)
        assert code == 400 and gate2_blk.get("rule_blocked") and "D15" in gate2_blk.get("error", ""), f"Gate-2 must block S18: {gate2_blk}"

        # 主管周安审核通过 ali-13 的 D15 -> ali-13 完成全部15步且 bill_sync_status 自动变为 '已授权日账单' -> 解锁 S18！
        code, d15_rev = req_json(base, "/api/onboarding/review-step", "POST", {
            "case_id": "case-ali-ali-13",
            "step_code": "D15",
            "verdict": "approve",
            "review_note": "0.13元T+1账单API拉取映射核验无误，准予开售！",
        }, extra_headers=sup_hdr)
        assert code == 200 and d15_rev["case_detail"]["status"] == "completed"

        code, s18_sub = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-xy-14",
            "step_code": "S18",
            "materials": {"launch_ready_note": "xy14_all_18_steps_ready_for_sale.png"},
            "confirmed": True,
        }, extra_headers=emp_lt_hdr)
        assert code == 200 and s18_sub["status"] == "submitted", f"S18 submit failed: {s18_sub}"

        code, s18_rev = req_json(base, "/api/onboarding/review-step", "POST", {
            "case_id": "case-plat-pa-xy-14",
            "step_code": "S18",
            "verdict": "approve",
            "review_note": "18步全绿验收通过，正式切换在售！",
        }, extra_headers=sup_hdr)
        assert code == 200 and s18_rev["case_detail"]["status"] == "completed"

        # 校验 pa-xy-14 的主台账状态已自动切换为 'active'，ali-13 账单同步已变为 '已授权日账单'
        code, chk_boot = req_json(base, "/api/bootstrap")
        pa14 = next(p for p in chk_boot["data"]["platform_accounts"] if p["id"] == "pa-xy-14")
        ali13 = next(a for a in chk_boot["data"]["alipay_accounts"] if a["id"] == "ali-13")
        assert pa14["account_status"] == "active", f"pa-xy-14 should transition to active: {pa14}"
        assert ali13["bill_sync_status"] == "已授权日账单", f"ali-13 bill_sync_status should update: {ali13}"

        # 12c. 材料禁填 "0" 防呆拦截 & 被打回步骤重交永久保留 v1 历史驳回意见验证
        emp_cxw_hdr = {"X-Ledger-Role": "employee", "X-Ledger-Staff": urllib.parse.quote("陈晓雯")}
        code, zero_blk = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-wyq-xy03",
            "step_code": "S08",
            "materials": {"face_verify_video": "0"},
            "confirmed": True,
        }, extra_headers=emp_cxw_hdr)
        assert code == 400 and zero_blk.get("rule_blocked"), f"Pure '0' material must be blocked: {zero_blk}"

        code, s08_v2 = req_json(base, "/api/onboarding/submit-step", "POST", {
            "case_id": "case-plat-pa-wyq-xy03",
            "step_code": "S08",
            "materials": {"face_verify_video": "wyq_xy03_face_v2_full_green_receipt.mp4"},
            "confirmed": True,
        }, extra_headers=emp_cxw_hdr)
        assert code == 200 and s08_v2["version_no"] == 2
        s08_step = next(st for stg in s08_v2["case_detail"]["stages"] for st in stg["steps"] if st["step_code"] == "S08")
        assert len(s08_step["history"]) == 2 and s08_step["history"][1]["version_no"] == 1 and "驳回原因" in s08_step["history"][1]["review_note"]
        print("[PASS] Case 12: 企业支付宝(15步) ↔ 闲鱼(18步) 跨轨双门禁(C10锁S09 / D15锁S18)、禁填0与多版本审核意见保留全部验证通过")

        # =====================================================================
        # Case 13: 统筹看缺口 + 主管编排教程 + 老板终审发布 + 按缺口一键拆单派活闭环
        # =====================================================================
        gap_ov = chk_boot["data"]["gap_overview"]
        assert len(gap_ov["issues"]) >= 3 and len(gap_ov["lp_gap_rows"]) == 2, "Gap overview must contain issues and 2 LP rows"

        # 13a. 微信小店教程 tpl-wechat-shop-v1 尚未经老板批准前，派发微信小店单必须触发 Lock 400 阻断！
        code, dp_blk = req_json(base, "/api/gap/dispatch-case", "POST", {
            "target_kind": "platform",
            "legal_person_id": "lp-wyq",
            "business_entity_id": "ent-wyq-01",
            "platform": "wechat_shop",
            "display_name": "山屿严选微信小店1店",
            "assigned_staff": "陈晓雯",
        }, extra_headers=sup_hdr)
        assert code == 400 and dp_blk.get("rule_blocked"), f"Dispatch without published tutorial must block: {dp_blk}"

        # 13b. 老板终审批准 tpl-wechat-shop-v1 正式上线 -> 再次派发微信小店任务单立即成功！
        code, pub_ok = req_json(base, "/api/tutorials/publish-verdict", "POST", {
            "template_id": "tpl-wechat-shop-v1",
            "verdict": "approve",
            "boss_note": "老板终审通过上线",
        }, extra_headers=boss_hdr)
        assert code == 200 and pub_ok["status"] == "published"

        code, dp_ok = req_json(base, "/api/gap/dispatch-case", "POST", {
            "target_kind": "platform",
            "legal_person_id": "lp-wyq",
            "business_entity_id": "ent-wyq-01",
            "platform": "wechat_shop",
            "display_name": "山屿严选微信小店1店",
            "assigned_staff": "陈晓雯",
        }, extra_headers=sup_hdr)
        assert code == 200 and dp_ok.get("case_id"), f"Dispatch after boss approval must succeed: {dp_ok}"

        # 13c. 主管周安为小红书小店新建标准教程并提交老板终审
        code, au_ok = req_json(base, "/api/tutorials/save-template", "POST", {
            "code": "TPL-XHSSHOP-V1",
            "target_kind": "platform",
            "platform": "xiaohongshu_shop",
            "title": "小红书小店入驻与千帆钱包绑定教程",
            "version": "v1.0",
            "summary": "主管实操样板店沉淀",
            "submit_for_boss": True,
            "stages": [
                {
                    "stage_code": "X1",
                    "title": "执照认证与保证金缴纳",
                    "steps": [
                        {
                            "step_code": "X01",
                            "title": "绑定异平台复用家宽IP并提交个体户执照入驻千帆",
                            "guide": "打开 ark.xiaohongshu.com 提交主体资质",
                            "warn_text": "严禁与另一家小红书小店共用同一条家宽IP！",
                            "require_review": 1,
                            "materials": [{"field_key": "ark_id", "label": "小红书千帆店铺ID", "kind": "text", "required": 1}],
                        }
                    ],
                }
            ],
        }, extra_headers=sup_hdr)
        assert code == 200 and au_ok["status"] == "pending_boss", f"Supervisor authoring failed: {au_ok}"
        print("[PASS] Case 13: 统筹看缺口引擎 + 主管新建教程 + 老板终审上线 + 无教程防盲派与缺口拆单闭环全部验证通过")

        # =====================================================================
        # Case 14: 总经办端 (gm_office) & 各部门主管端 同库分专区物理隔离与零隐私泄露验证
        # =====================================================================
        gm_hdr = {"X-Ledger-Role": "gm_office", "X-Ledger-Staff": urllib.parse.quote("沈悦")}
        sup_wh_hdr = {"X-Ledger-Role": "supervisor", "X-Ledger-Staff": urllib.parse.quote("马强")}
        sup_cs_hdr = {"X-Ledger-Role": "supervisor", "X-Ledger-Staff": urllib.parse.quote("苏晴")}

        code, gm_boot = req_json(base, "/api/bootstrap", "GET", extra_headers=gm_hdr)
        assert code == 200 and gm_boot["ok"]
        gd = gm_boot["data"]
        assert len(gd["governance"]["workbench_cards"]) == 6, "GM Office must see all 6 workbenches governance cards"
        assert gd["alipay_accounts"] == [] and gd["alipay_bills"] == [] and gd["sim_cards"] == [] and gd["proxy_ips"] == [], "GM Office must be strictly isolated from Alipay/SIM/Proxy assets"
        assert gd["vault"]["items"] == [], "GM Office must see zero vault credentials"
        code, gm_rev = req_json(base, "/api/vault/reveal", "POST", {"id": "cred-ali-01"}, extra_headers=gm_hdr)
        assert code == 403, "GM Office must be 403 blocked on vault reveal"

        code, wh_boot = req_json(base, "/api/bootstrap", "GET", extra_headers=sup_wh_hdr)
        assert code == 200 and wh_boot["data"]["governance"]["focus_workbench"] == "warehouse"
        assert all(it["workbench_key"] == "warehouse" or it["assignee_staff"] == "马强" for it in wh_boot["data"]["governance"]["items"])
        assert wh_boot["data"]["alipay_accounts"] == [] and wh_boot["data"]["proxy_ips"] == []
        print("[PASS] Case 14: 总经办端与非开店业务主管端 同库分专区隔离（0资金/0代理/0号卡/0密码暴露）全部验证通过")

        # =====================================================================
        # Case 15: 六大工作台 Wiki/培训视频/KPI/OKR 提报 -> 总经办初审 -> 老板终审 -> 自动点亮教程步骤视频槽
        # =====================================================================
        # 15a. 老板终审前，企业支付宝 C10 步骤的 video_url 为空（诚实显示待录）
        code, c_before = req_json(base, "/api/onboarding/case?id=case-ali-ali-18")
        c10_before = next(st for stg in c_before["data"]["stages"] for st in stg["steps"] if st["step_code"] == "C10")
        assert c10_before["video_url"] == "", f"Before boss approval, C10 video_url should be empty: {c10_before['video_url']}"

        # 老板在 11 基建治理专区终审批准 gov-ops-vid-c10 -> 企业支付宝教程 C10 步骤视频链接当场自动点亮！
        code, pub_c10_vid = req_json(base, "/api/governance/review", "POST", {
            "item_id": "gov-ops-vid-c10",
            "verdict": "approve",
            "note": "老板验收通过，点亮C10视频！",
        }, extra_headers=boss_hdr)
        assert code == 200 and pub_c10_vid["status"] == "published"

        code, c_after = req_json(base, "/api/onboarding/case?id=case-ali-ali-18")
        c10_after = next(st for stg in c_after["data"]["stages"] for st in stg["steps"] if st["step_code"] == "C10")
        assert "7QG4Yx2JpL5rPazvcpgXxN2DJ9dEq3XD" in c10_after["video_url"], f"C10 video_url must auto-light after boss approval: {c10_after}"
        code, step_c10_node = req_json(base, "/api/tutorial-ledger/node?id=STEP-C10", "GET", extra_headers=boss_hdr)
        assert code == 200 and step_c10_node["data"]["workflow_stage"] == "05_published_live", f"STEP-C10 must advance to 05_published_live after gov-ops-vid-c10 approval: {step_c10_node}"

        # 15b. 总经办初审销售工作台视频 gov-sales-vid-01 (pending_gm -> pending_boss) -> 老板终审 (pending_boss -> published)
        code, gm_pass = req_json(base, "/api/governance/review", "POST", {
            "item_id": "gov-sales-vid-01",
            "verdict": "approve",
            "note": "总经办沈悦初审通过，呈老板终审",
        }, extra_headers=gm_hdr)
        assert code == 200 and gm_pass["status"] == "pending_boss"

        code, boss_pass = req_json(base, "/api/governance/review", "POST", {
            "item_id": "gov-sales-vid-01",
            "verdict": "approve",
            "note": "老板终审通过上线",
        }, extra_headers=boss_hdr)
        assert code == 200 and boss_pass["status"] == "published"

        # 15c. 客服主管苏晴针对被打回的 gov-cs-wiki-01 填 "0" 拦截 -> 正常重交 v2 且完整保留 v1 老板驳回意见
        code, gov_zero = req_json(base, "/api/governance/submit", "POST", {
            "item_id": "gov-cs-wiki-01",
            "resource_url": "0",
            "summary_note": "敷衍测试",
        }, extra_headers=sup_cs_hdr)
        assert code == 400 and gov_zero.get("rule_blocked"), f"Governance '0' submission must block: {gov_zero}"

        code, cs_v2 = req_json(base, "/api/governance/submit", "POST", {
            "item_id": "gov-cs-wiki-01",
            "resource_url": "https://alidocs.dingtalk.com/i/nodes/yQod3RxJKGXlx0zahYPBAOjvJkb4Mw9r",
            "summary_note": "已联合采购部补齐 inflow_purchase_refund 因公退券原路冲回主户登记全流程",
        }, extra_headers=sup_cs_hdr)
        assert code == 200 and cs_v2["version_no"] == 2 and cs_v2["status"] == "pending_gm"
        hist = cs_v2["item"]["history"]
        assert len(hist) == 2 and hist[1]["version_no"] == 1 and "inflow_purchase_refund" in hist[1]["boss_note"]

        # 15d. 总经办新建派发一条新的 KPI 缺口槽位并提交口径公式
        code, new_slot = req_json(base, "/api/governance/create-slot", "POST", {
            "workbench_key": "cs",
            "item_type": "kpi",
            "title": "客服夜班值守转化率与差评安抚挽回率 KPI",
            "assignee_staff": "苏晴",
            "priority": "high",
        }, extra_headers=gm_hdr)
        assert code == 200 and new_slot.get("id")
        print("[PASS] Case 15: 六大工作台 Wiki/培训视频/KPI/OKR 派单 -> 提报禁0 -> 总经办初审 -> 老板终审及跨模块视频自动点亮闭环全部验证通过")

        # =====================================================================
        # Case 16: 10 台 64GB Mac Pro (50账号/台·总容量500槽位) 集群健康度台账、50配额硬阻断与一键无损降载验证
        # =====================================================================
        code, boss_boot4 = req_json(base, "/api/bootstrap", "GET", extra_headers=boss_hdr)
        assert code == 200 and boss_boot4["ok"]
        ch = boss_boot4["data"].get("cluster_health") or {}
        ch_sum = ch.get("summary") or {}
        assert ch_sum.get("mac_host_count") == 10, f"Expected 10 Mac Pros, got {ch_sum}"
        assert ch_sum.get("ram_per_host_gb") == 64 and ch_sum.get("total_cluster_ram_gb") == 640, f"Expected 64GBx10=640GB, got {ch_sum}"
        assert ch_sum.get("quota_per_host") == 50 and ch_sum.get("total_account_quota") == 500, f"Expected 50x10=500 slots, got {ch_sum}"
        assert any(g["code"] == "RULE_MACPRO_50_QUOTA" and g["passed"] for g in boss_boot4["data"]["guardrails"])
        # 验证全景图反向穿透字段已注入每家挂载窗口的店铺
        pa_ads = [p for p in boss_boot4["data"]["platform_accounts"] if p.get("adspower_profile_id")]
        assert len(pa_ads) >= 20 and all(p.get("ads_host_code", "").startswith("MAC-PRO-") for p in pa_ads)
        # 验证非老板/非开店主管严禁窥探集群健康数据
        assert (gm_boot["data"].get("cluster_health") or {}) == {}, "GM Office must not see Mac Pro cluster telemetry"

        # 16a. 验证单机账号配额硬阻断：将 MAC-PRO-05 (dev-pc-05，当前承载 1 窗 2 账号 -> 占用 2 槽位) 临时设为上限 2，再挂第 3 个窗口必触发 400 阻断！
        code, q_set = req_json(base, "/api/health/mac-action", "POST", {
            "device_id": "dev-pc-05",
            "action": "update_quota_or_telemetry",
            "max_account_quota": 2,
            "open_windows_now": 1,
            "ram_used_gb": 16.5,
        }, extra_headers=boss_hdr)
        assert code == 200, f"Quota update failed: {q_set}"

        code, px_free = req_json(base, "/api/records/proxy_ips", "POST", {
            "proxy_code": "IP-TEST-QUOTA",
            "provider": "蛟龙家宽代理",
            "plan_name": "套餐⑤独享家宽-25M",
            "isp_region": "浙江杭州·电信家宽",
            "protocol": "SOCKS5",
            "host": "quota99.jl-resi.net",
            "port": 21999,
            "proxy_user": "anch_q99",
            "proxy_pass": "Jk9#mP2x99",
            "exit_ip": "115.236.99.99",
            "monthly_cost_fen": 1000,
            "purchased_at": "2026-11-14",
            "expires_at": "2026-12-14",
            "connectivity_status": "online",
        }, extra_headers=boss_hdr)
        assert code == 200 and px_free.get("ok"), f"Failed to create free test proxy for quota check: {px_free}"
        free_px_id = px_free["id"]

        code, quota_blk = req_json(base, "/api/records/adspower_profiles", "POST", {
            "profile_code": "ADS-QUOTA-BLK",
            "ads_serial_no": "299",
            "ads_user_id": "k99quota01",
            "window_name": "超额挂载测试窗口",
            "role_isolation": "marketing_only",
            "host_device_id": "dev-pc-05",
            "proxy_ip_id": free_px_id,
        }, extra_headers=boss_hdr)
        assert code == 400 and quota_blk.get("rule_blocked") and "Mac Pro" in quota_blk.get("error", ""), f"Expected Mac Pro quota hard block: {quota_blk}"

        # 恢复 MAC-PRO-05 默认 50 账号配额上限 -> 再次新增窗口立即放行！
        code, _ = req_json(base, "/api/health/mac-action", "POST", {
            "device_id": "dev-pc-05",
            "action": "update_quota_or_telemetry",
            "max_account_quota": 50,
            "open_windows_now": 1,
            "ram_used_gb": 16.5,
        }, extra_headers=boss_hdr)
        assert code == 200
        code, quota_ok = req_json(base, "/api/records/adspower_profiles", "POST", {
            "profile_code": "ADS-QUOTA-OK",
            "ads_serial_no": "299",
            "ads_user_id": "k99quota01",
            "window_name": "恢复50配额后正常新增窗口",
            "role_isolation": "marketing_only",
            "host_device_id": "dev-pc-05",
            "proxy_ip_id": free_px_id,
        }, extra_headers=boss_hdr)
        assert code == 200 and quota_ok["ok"], f"Expected window creation after restoring 50 quota: {quota_ok}"

        # 16b. 验证 MAC-PRO-03 (57.6G/64G 内存 + 6.2G Swap 高危) 一键无损清缓存降载 + MAC-PRO-10 唤醒 Local API + 真机 ADB/电池与窗口 Cookie 修复
        code, heal_mac3 = req_json(base, "/api/health/mac-action", "POST", {
            "device_id": "dev-pc-03",
            "action": "clean_cache_reclaim_ram",
        }, extra_headers=boss_hdr)
        assert code == 200 and heal_mac3["ok"], f"MAC-PRO-03 heal failed: {heal_mac3}"

        code, wake_mac10 = req_json(base, "/api/health/mac-action", "POST", {
            "device_id": "dev-pc-10",
            "action": "wake_local_api",
        }, extra_headers=boss_hdr)
        assert code == 200 and wake_mac10["ok"]

        code, sync_win = req_json(base, "/api/health/window-action", "POST", {"profile_id": "ads-07"}, extra_headers=boss_hdr)
        assert code == 200 and sync_win["ok"]

        code, adb_ok = req_json(base, "/api/health/mobile-action", "POST", {"device_id": "dev-ph-15", "action": "confirm_adb_flash"}, extra_headers=boss_hdr)
        assert code == 200 and adb_ok["ok"]

        code, bat_ok = req_json(base, "/api/health/mobile-action", "POST", {"device_id": "dev-ph-12", "action": "mark_battery_serviced"}, extra_headers=boss_hdr)
        assert code == 200 and bat_ok["ok"]

        code, after_heal = req_json(base, "/api/bootstrap", "GET", extra_headers=boss_hdr)
        ah_sum = after_heal["data"]["cluster_health"]["summary"]
        assert ah_sum["critical_host_count"] == 0 and ah_sum["warning_host_count"] == 0 and ah_sum["mobile_alert_count"] == 0, f"All Mac & mobile alerts should be healed: {ah_sum}"
        print("[PASS] Case 16: 10台64GB Mac Pro(50账号/台·总500槽位)健康度台账 + 单机配额硬阻断 + 一键清缓存降载/API唤醒/真机ADB与电池修复闭环验证通过")

        # =====================================================================
        # Case 17: 统一固定资产总账 + 负载温度 + 「物理定位(在司/居家) × 公司受控网」四象限巡检 + 带号带卡禁报废核减验证
        # =====================================================================
        assert ah_sum["total_asset_devices"] == 25 and ah_sum["agreement_signed_count"] == 25
        assert 4500000 <= ah_sum["total_asset_cost_fen"] <= 10000000, f"Expected realistic DDR3 + phone fleet cost (4.5w~10w): {ah_sum}"
        assert ah_sum["loc_net_violation_count"] == 2, f"Expected 2 seeded location/corp-net violations: {ah_sum}"
        devs_by_id = {d["id"]: d for d in after_heal["data"]["physical_devices"]}
        # 验证四象限判定精准命中：dev-ph-06 在司断公司网(cellular_5g)、dev-ph-11 未报备离司(14.6km)、dev-ph-14 已批居家+公司VPN合规
        assert devs_by_id["dev-ph-06"]["loc_net_compliance_code"] == "violation_office_no_corp_net"
        assert devs_by_id["dev-ph-11"]["loc_net_compliance_code"] == "violation_unapproved_offsite"
        assert devs_by_id["dev-ph-14"]["loc_net_compliance_code"] == "compliant_wfh"
        assert any(g["code"] == "RULE_ASSET_RETIRE_UNBIND" and g["passed"] for g in after_heal["data"]["guardrails"])

        # 17a. 一键处置违规1 (dev-ph-06 强制切回公司Wi-Fi) 与 违规2 (dev-ph-11 补批居家办公并拨通公司VPN) -> 违规归零！
        code, fix_wifi = req_json(base, "/api/assets/compliance-action", "POST", {
            "device_id": "dev-ph-06",
            "action": "enforce_corp_wifi",
        }, extra_headers=boss_hdr)
        assert code == 200 and fix_wifi["ok"], f"Enforce corp wifi failed: {fix_wifi}"

        code, fix_wfh = req_json(base, "/api/assets/compliance-action", "POST", {
            "device_id": "dev-ph-11",
            "action": "approve_wfh_vpn",
            "wfh_approval_ref": "OA-WFH-20261118-99",
        }, extra_headers=boss_hdr)
        assert code == 200 and fix_wfh["ok"]
        assert fix_wfh["cluster_health"]["summary"]["loc_net_violation_count"] == 0, "All loc/net violations should be resolved!"

        # 17b. 验证带卡/带店铺设备申请报废或转二手售卖被硬拦截 (dev-ph-01 仍插卡且绑号 -> HTTP 400)；空闲未绑设备 (dev-pc-09) 正常放行！
        code, ret_blk = req_json(base, "/api/assets/retire-request", "POST", {
            "device_id": "dev-ph-01",
            "target_action": "transfer_to_resale_sku",
            "reason": "违规带卡带店转卖测试",
        }, extra_headers=boss_hdr)
        assert code == 400 and ret_blk.get("rule_blocked"), f"Bound device retirement must be hard-blocked: {ret_blk}"

        code, ret_ok = req_json(base, "/api/assets/retire-request", "POST", {
            "device_id": "dev-pc-09",
            "target_action": "scrap_retire",
            "reason": "空闲未绑窗口备机调拨核减测试",
        }, extra_headers=boss_hdr)
        assert code == 200 and ret_ok["ok"] and ret_ok.get("request_no"), f"Unbound standby retirement should succeed: {ret_ok}"
        print("[PASS] Case 17: 固定资产三账合一 + 实时负载温度 +『定位(在司/居家)×公司受控网』四象限管控 + 带卡带号禁报废核减全部验证通过")

        # =====================================================================
        # Case 18: 员工手把手视频课堂 (HTTP 206 Range点播 + 步骤内嵌视频) + 全维异常分类分诊与严格脱敏
        # =====================================================================
        import re
        code, rst = req_json(base, "/api/actions/reset-baseline", "POST", {}, extra_headers=boss_hdr)
        assert code == 200 and rst.get("ok"), f"Reset baseline failed: {rst}"

        emp_cxw_hdr = {"X-Ledger-Role": "employee", "X-Ledger-Staff": urllib.parse.quote("陈晓雯")}

        # 18a. 视频库接口与权限隔离
        code, vlib_emp = req_json(base, "/api/tutorials/video-library", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and vlib_emp.get("ok"), f"Employee video library failed: {vlib_emp}"
        vdata = vlib_emp["data"]
        assert vdata.get("media_dir_ready") is True, f"media_dir_ready expected True: {vdata}"
        assert vdata["full_video"]["available"] is True and vdata["emp_portal_guide"]["available"] is True
        assert len(vdata["chapters"]) == 19 and all(ch.get("available") for ch in vdata["chapters"])
        assert len(vdata["supplements"]) == 4 and all(sup.get("available") for sup in vdata["supplements"])

        code, vlib_gm = req_json(base, "/api/tutorials/video-library", "GET", extra_headers=gm_hdr)
        assert code == 403, f"GM Office must be blocked from tutorial video library: {code} {vlib_gm}"

        # 18b. HTTP 206 Range 流式点播与越界/非法文件名阻断
        range_req = urllib.request.Request(
            base + "/api/media/tutorial/full.mp4",
            headers={"Range": "bytes=0-1023"},
        )
        with urllib.request.urlopen(range_req, timeout=5) as rresp:
            raw_chunk = rresp.read()
            assert rresp.status == 206, f"Expected 206 Partial Content, got {rresp.status}"
            assert rresp.headers.get("Content-Type") == "video/mp4"
            assert (rresp.headers.get("Content-Range") or "").startswith("bytes 0-1023/")
            assert len(raw_chunk) == 1024, f"Expected 1024 bytes, got {len(raw_chunk)}"

        code, bad_vid = req_json(base, "/api/media/tutorial/not_allowed_file.mp4", "GET")
        assert code == 404, f"Non-whitelisted video slug must return 404, got {code} {bad_vid}"

        # 18c. 向导步骤内嵌视频不破坏治理审批前 video_url=="" 诚实状态
        code, ali_detail = req_json(base, "/api/onboarding/case?id=case-ali-ali-18", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and ali_detail.get("ok")
        ali_steps = {s["step_code"]: s for stg in ali_detail["data"]["stages"] for s in stg["steps"]}
        assert ali_steps["C10"]["video_url"] == "", "Governance gate C10.video_url must stay empty before approval"
        assert len(ali_steps["B05"]["embedded_videos"]) >= 1 and ali_steps["B05"]["embedded_videos"][0]["available"] is True
        assert len(ali_steps["C10"]["embedded_videos"]) >= 1 and ali_steps["C10"]["embedded_videos"][0]["available"] is True

        code, emp_boot = req_json(base, "/api/bootstrap", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and emp_boot.get("ok")
        plat_cases = [c for c in emp_boot["data"]["onboarding_cases"] if c["target_kind"] == "platform"]
        assert len(plat_cases) >= 1
        code, xy_detail = req_json(base, f"/api/onboarding/case?id={plat_cases[0]['id']}", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and xy_detail.get("ok")
        xy_steps = {s["step_code"]: s for stg in xy_detail["data"]["stages"] for s in stg["steps"]}
        assert len(xy_steps["S08"]["embedded_videos"]) >= 1 and xy_steps["S08"]["embedded_videos"][0]["available"] is True

        # 18d. 全维异常分类分诊（5类员工可见，0 compliance，严格脱敏，支持千百节点筛选与分页）
        code, anom_all = req_json(base, "/api/anomalies?page=1&page_size=200", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and anom_all.get("ok")
        adata = anom_all["data"]
        cat_keys = [c["key"] for c in adata["summary"]["by_category"]]
        assert cat_keys == ["shop", "sim", "proxy", "device", "onboarding"], f"Unexpected employee categories: {cat_keys}"
        assert all(it["category"] != "compliance" for it in adata["items"]), "Employee must never see compliance anomalies"

        raw_phone_re = re.compile(r"(?<![A-Za-z0-9])(1[3-9]\d{9})(?!\d)")
        raw_ipv4_re = re.compile(r"\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b")
        for it in adata["items"]:
            blob = json.dumps(it, ensure_ascii=False)
            assert not raw_phone_re.search(blob), f"Unmasked phone leaked to employee: {blob}"
            assert not raw_ipv4_re.search(blob), f"Unmasked IP leaked to employee: {blob}"

        sim_items = [it for it in adata["items"] if it["category"] == "sim"]
        proxy_items = [it for it in adata["items"] if it["category"] == "proxy" and it["sub_type"].startswith("proxy_")]
        assert len(sim_items) >= 4 and all("****" in it["node_label"] for it in sim_items)
        assert len(proxy_items) >= 3 and all("*.***" in it["node_label"] for it in proxy_items)

        code, anom_dev = req_json(base, "/api/anomalies?category=device&page=1&page_size=50", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200
        dev_codes = {it["node_code"] for it in anom_dev["data"]["items"]}
        for expected_dev in ("DEV-PH-06", "DEV-PH-11", "DEV-PH-12", "DEV-PH-15", "MAC-PRO-03", "MAC-PRO-10"):
            assert expected_dev in dev_codes, f"Missing expected device anomaly {expected_dev}: {dev_codes}"

        code, anom_p1 = req_json(base, "/api/anomalies?page=1&page_size=2", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and len(anom_p1["data"]["items"]) == 2 and anom_p1["data"]["total_pages"] >= 2

        code, anom_mine = req_json(base, "/api/anomalies?scope=mine&page=1&page_size=50", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and len(anom_mine["data"]["items"]) >= 1 and all(it["scope"] == "mine" for it in anom_mine["data"]["items"])

        # 非资产角色彻底隔离
        code, anom_gm = req_json(base, "/api/anomalies", "GET", extra_headers=gm_hdr)
        assert code == 403
        code, anom_sup_wh = req_json(base, "/api/anomalies", "GET", extra_headers=sup_wh_hdr)
        assert code == 403
        code, gm_b2 = req_json(base, "/api/bootstrap", "GET", extra_headers=gm_hdr)
        assert gm_b2["data"].get("classified_anomalies") == {} and gm_b2["data"].get("tutorial_video_library") == {}

        # 18e. 异常一键提报工单与持久化校验（禁 0 拦截）
        code, rep_zero = req_json(base, "/api/anomalies/report-action", "POST", {
            "anomaly_key": "sim_low_bal:sim-05",
            "category": "sim",
            "sub_type": "sim_low_balance",
            "node_code": "SIM-05",
            "action_kind": "recharge_request",
            "note": "0",
        }, extra_headers=emp_cxw_hdr)
        assert code == 400, f"Zero note must be blocked: {rep_zero}"

        code, rep_gm = req_json(base, "/api/anomalies/report-action", "POST", {
            "anomaly_key": "sim_low_bal:sim-05",
            "category": "sim",
            "sub_type": "sim_low_balance",
            "node_code": "SIM-05",
            "action_kind": "recharge_request",
            "note": "越权提报测试",
        }, extra_headers=gm_hdr)
        assert code == 403

        code, rep_ok = req_json(base, "/api/anomalies/report-action", "POST", {
            "anomaly_key": "sim_low_bal:sim-05",
            "category": "sim",
            "sub_type": "sim_low_balance",
            "node_code": "SIM-05",
            "action_kind": "recharge_request",
            "note": "已核查SIM-05余额低于月租，请安排OA话费充值¥100",
        }, extra_headers=emp_cxw_hdr)
        assert code == 200 and rep_ok["ok"] and rep_ok["ticket"]["status"] == "submitted"

        code, anom_sim_after = req_json(base, "/api/anomalies?category=sim&page=1&page_size=50", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200
        sim05_it = [it for it in anom_sim_after["data"]["items"] if it["anomaly_key"] == "sim_low_bal:sim-05"][0]
        assert sim05_it["ticket_status"] == "submitted" and "OA话费充值" in sim05_it["ticket_note"]
        print("[PASS] Case 18: 员工手把手视频课堂 (HTTP 206流式点播 + 步骤内嵌视频) + 全维异常分类分诊、分页、严格脱敏及工单提报全部验证通过")

        # =====================================================================
        # Case 19: 工作台原生「教程与视频台账」（80节点独立短片 · 选品式5阶段 · 206音视频 · MCP coverage）
        # =====================================================================
        # 19a. 多角色权限边界与 80 节点 / 5 阶段初始化校验
        code, tl_boss = req_json(base, "/api/tutorial-ledger", "GET", extra_headers=boss_hdr)
        assert code == 200 and tl_boss["data"]["can_edit"] is True
        b_sum = tl_boss["data"]["summary"]
        assert b_sum["total_nodes"] == 80, f"Expected 80 nodes, got {b_sum}"
        assert b_sum["gap_nodes"] == 0, f"Initial AI full generation must have gap_nodes==0, got {b_sum}"
        assert len(tl_boss["data"]["by_stage"]) == 5

        code, tl_sup = req_json(base, "/api/tutorial-ledger", "GET", extra_headers=sup_hdr)
        assert code == 200 and tl_sup["data"]["can_edit"] is True and tl_sup["data"]["summary"]["total_nodes"] == 80

        code, tl_emp = req_json(base, "/api/tutorial-ledger", "GET", extra_headers=emp_cxw_hdr)
        assert code == 200 and tl_emp["data"]["can_edit"] is False
        assert 0 < len(tl_emp["data"]["nodes"]) < 80 and all("employee" in n["applicable_roles"] for n in tl_emp["data"]["nodes"])
        assert all(n["id"] != "QTIP-18" for n in tl_emp["data"]["nodes"]), "Boss 2FA vault node must not be exposed to employees"
        code, emp_qtip18 = req_json(base, "/api/tutorial-ledger/node?id=QTIP-18", "GET", extra_headers=emp_cxw_hdr)
        assert code == 403, f"Employee direct fetch of boss QTIP-18 must return 403, got {code}"

        code, tl_gm = req_json(base, "/api/tutorial-ledger", "GET", extra_headers=gm_hdr)
        assert code == 200 and tl_gm["data"]["can_edit"] is False
        assert tl_gm["data"]["summary"]["total_nodes"] == 80
        gm_sample = tl_gm["data"]["nodes"][0]
        for stripped in ("generic_video_url", "audio_url", "render_source_url", "sop_wiki_url"):
            assert stripped not in gm_sample, f"GM summary must strip {stripped}"

        code, tl_wh = req_json(base, "/api/tutorial-ledger", "GET", extra_headers=sup_wh_hdr)
        assert code == 403, f"Non-ops supervisor must be blocked from tutorial ledger: {tl_wh}"

        # 19b. 全量 80 节点具备唯一成片、配音 WAV、源码 ZIP 与 Wiki URL（00:00 起播） + W01 外链警示 + HTTP 206 流媒体
        nodes_boss = tl_boss["data"]["nodes"]
        assert len(nodes_boss) == 80
        assert len({n["generic_video_url"] for n in nodes_boss if n.get("generic_video_url")}) == 80
        assert len({n["audio_url"] for n in nodes_boss if n.get("audio_url")}) == 80
        assert len({n["render_source_url"] for n in nodes_boss if n.get("render_source_url")}) == 80
        assert len({n["sop_wiki_url"] for n in nodes_boss if n.get("sop_wiki_url")}) == 80
        assert all(n["timecode"] == "00:00" for n in nodes_boss)

        w01_node = next(n for n in nodes_boss if n["id"] == "STEP-W01")
        assert w01_node["external_review_status"] == "unreviewed" and w01_node["external_source_url"], f"STEP-W01 external warning missing: {w01_node}"

        import tutorial_media_catalog as tmc
        if tmc.resolve_node_tutorial_file("STEP-C10.mp4") and tmc.resolve_node_tutorial_file("STEP-C10.wav"):
            for fname, expected_ctype in (("STEP-C10.mp4", "video/mp4"), ("STEP-C10.wav", "audio/wav")):
                r_req = urllib.request.Request(
                    f"{base}/api/media/node-tutorial/{fname}",
                    headers={"Range": "bytes=0-1023"},
                )
                with urllib.request.urlopen(r_req, timeout=5) as r_resp:
                    chunk = r_resp.read()
                    assert r_resp.status == 206, f"Expected 206 for {fname}, got {r_resp.status}"
                    assert r_resp.headers.get("Content-Type") == expected_ctype
                    assert len(chunk) == 1024
        code, bad_nt = req_json(base, "/api/media/node-tutorial/INVALID-999.mp4", "GET")
        assert code == 404

        # 19c. 选品式 5 阶段流转校验（越权/非法时间码/禁0/缺修订意见拦截 + 阶段递进留痕）
        code, save_emp = req_json(base, "/api/tutorial-ledger/save", "POST", {"id": "QTIP-01", "timecode": "00:00"}, extra_headers=emp_cxw_hdr)
        assert code == 403
        code, save_gm = req_json(base, "/api/tutorial-ledger/save", "POST", {"id": "QTIP-01", "timecode": "00:00"}, extra_headers=gm_hdr)
        assert code == 403
        code, save_bad_tc = req_json(base, "/api/tutorial-ledger/save", "POST", {"id": "QTIP-01", "timecode": "bad-tc", "fix_result": "test"}, extra_headers=sup_hdr)
        assert code == 400 and save_bad_tc.get("rule_blocked")
        code, save_zero = req_json(base, "/api/tutorial-ledger/save", "POST", {"id": "QTIP-01", "timecode": "00:00", "fix_result": "0"}, extra_headers=sup_hdr)
        assert code == 400 and save_zero.get("rule_blocked")
        code, save_rev_missing = req_json(base, "/api/tutorial-ledger/save", "POST", {"id": "QTIP-01", "workflow_stage": "03_revision_queued"}, extra_headers=sup_hdr)
        assert code == 400 and save_rev_missing.get("rule_blocked")

        code, before_q01 = req_json(base, "/api/tutorial-ledger/node?id=QTIP-01", "GET", extra_headers=sup_hdr)
        assert code == 200 and before_q01["data"]["workflow_stage"] == "02_ai_ready_pending_review"
        hist_len_before = len(before_q01["data"]["history"])

        code, st3_ok = req_json(base, "/api/tutorial-ledger/save", "POST", {
            "id": "QTIP-01",
            "workflow_stage": "03_revision_queued",
            "revision_timecode": "00:18",
            "revision_note": "第2幕放大主体卡片边框文字",
            "fix_result": "已标记时间码00:18待局部重渲",
        }, extra_headers=sup_hdr)
        assert code == 200 and st3_ok["data"]["workflow_stage"] == "03_revision_queued"

        code, st4_ok = req_json(base, "/api/tutorial-ledger/save", "POST", {
            "id": "QTIP-01",
            "workflow_stage": "04_supervisor_approved",
            "review_record": "周安(主管)已按重渲稿逐帧复核口径通过",
        }, extra_headers=sup_hdr)
        assert code == 200 and st4_ok["data"]["workflow_stage"] == "04_supervisor_approved" and st4_ok["data"]["human_review_status"] == "reviewed"

        code, st5_ok = req_json(base, "/api/tutorial-ledger/save", "POST", {
            "id": "QTIP-01",
            "workflow_stage": "05_published_live",
            "fix_result": "老板终审通过正式启用",
        }, extra_headers=boss_hdr)
        assert code == 200 and st5_ok["data"]["workflow_stage"] == "05_published_live" and st5_ok["data"]["generic_coverage_status"] == "ready"
        assert len(st5_ok["data"]["history"]) == hist_len_before + 3

        # 19d. MCP tutorial_coverage 导出契约与官方校验器联动核验（80节点全量）
        code, mcp_cov_emp = req_json(base, "/api/tutorial-ledger/mcp-coverage", "GET", extra_headers=emp_cxw_hdr)
        assert code == 403
        code, mcp_cov = req_json(base, "/api/tutorial-ledger/mcp-coverage", "GET", extra_headers=boss_hdr)
        assert code == 200 and len(mcp_cov["data"]["required_nodes"]) == 80 and len(mcp_cov["data"]["entries"]) == 80
        req_py = Path.home() / ".codex/skills/teambition-context/scripts/requirement.py"
        if req_py.is_file():
            sys.path.insert(0, str(req_py.parent))
            import requirement as mcp_req
            q_errs = mcp_req.tutorial_coverage_questions(mcp_cov["data"])
            assert q_errs == [], f"MCP tutorial_coverage_questions returned errors: {q_errs}"
        print("[PASS] Case 19: 工作台原生「教程与视频台账」80节点 · 选品5阶段流转 · 206音视频流 · 权限隔离及 MCP tutorial_coverage 验证全部通过")

        # ==================== Case 20: 店铺在卖什么快捷登记 & 店铺主页网址/抓取闭环核验 ====================
        code, b20 = req_json(base, "/api/bootstrap", "GET", extra_headers=boss_hdr)
        assert code == 200
        pa1 = next(x for x in b20["data"]["platform_accounts"] if x["id"] == "pa-xy-01")
        assert pa1["selling_category"] and pa1["selling_items"] and pa1["store_url"].startswith("https://"), f"Seeded store catalog missing: {pa1}"
        assert len(pa1.get("homepage_items") or []) >= 2

        code, bad_url_res = req_json(base, "/api/actions/store-quick-catalog", "POST", {
            "platform_account_id": "pa-xy-01",
            "selling_category": "餐饮茶饮券",
            "selling_items": "星巴克大杯券",
            "store_url": "ftp://invalid-scheme.example.com",
        }, extra_headers=boss_hdr)
        assert code == 400 and bad_url_res.get("rule_blocked")

        code, gm_cat_res = req_json(base, "/api/actions/store-quick-catalog", "POST", {
            "platform_account_id": "pa-xy-01",
            "selling_items": "禁止总经办修改",
        }, extra_headers=gm_hdr)
        assert code == 403

        code, quick_ok = req_json(base, "/api/actions/store-quick-catalog", "POST", {
            "platform_account_id": "pa-xy-02",
            "selling_category": "CAD描图与设计",
            "selling_items": "CAD机械描图、PDF转DWG、安卓远程刷机",
            "store_url": "https://www.goofish.com/personal?userId=tb_qc880102",
        }, extra_headers=boss_hdr)
        assert code == 200 and quick_ok["data"]["selling_category"] == "CAD描图与设计"

        import threading
        from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

        class _MockShopHandler(BaseHTTPRequestHandler):
            def log_message(self, fmt, *args):
                pass
            def do_GET(self):
                if self.path == "/shop-ok":
                    html_doc = (
                        '<!DOCTYPE html><html><head><meta charset="utf-8">'
                        '<title>测试严选数字店 - 闲鱼店铺主页</title>'
                        '<meta name="description" content="主营星巴克券、CAD代画、安卓刷机，拍下秒发">'
                        '<meta property="og:image" content="/cover.jpg">'
                        '</head><body><h1>测试严选数字店</h1>'
                        '<a href="/item/1">星巴克大杯电子券 ¥22.8</a>'
                        '<a href="/item/2">CAD建筑机械描图按页代画 ¥35.00</a>'
                        '<a href="/item/3">三角洲虚拟化报错远程处理 ¥29.9</a>'
                        '</body></html>'
                    ).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(html_doc)))
                    self.end_headers()
                    self.wfile.write(html_doc)
                else:
                    html_doc = (
                        '<!DOCTYPE html><html><head><meta charset="utf-8">'
                        '<title>请先登录 - 安全验证</title></head>'
                        '<body><div>请使用手机扫码登录后查看店铺主页</div></body></html>'
                    ).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(html_doc)))
                    self.end_headers()
                    self.wfile.write(html_doc)

        mock_srv = ThreadingHTTPServer(("127.0.0.1", 0), _MockShopHandler)
        mock_port = mock_srv.server_address[1]
        mock_thr = threading.Thread(target=mock_srv.serve_forever, daemon=True)
        mock_thr.start()
        try:
            code, crawl_ok = req_json(base, "/api/actions/crawl-store-homepage", "POST", {
                "platform_account_id": "pa-xy-02",
                "store_url": f"http://127.0.0.1:{mock_port}/shop-ok",
            }, extra_headers=boss_hdr)
            assert code == 200 and crawl_ok["data"]["crawl_status"] == "ok", f"crawl failed: {crawl_ok}"
            assert "测试严选数字店" in crawl_ok["data"]["page_title"]
            assert len(crawl_ok["data"]["items"]) >= 3, f"expected >=3 crawled items: {crawl_ok}"

            code, snap_res = req_json(base, "/api/store-homepage/snapshots?platform_account_id=pa-xy-02", "GET", extra_headers=boss_hdr)
            assert code == 200 and len(snap_res["data"]) >= 1

            code, crawl_login = req_json(base, "/api/actions/crawl-store-homepage", "POST", {
                "platform_account_id": "pa-xy-02",
                "store_url": f"http://127.0.0.1:{mock_port}/shop-login",
            }, extra_headers=boss_hdr)
            assert code == 200 and crawl_login["data"]["crawl_status"] == "login_required", f"expected login_required: {crawl_login}"

            code, paste_ok = req_json(base, "/api/actions/crawl-store-homepage", "POST", {
                "platform_account_id": "pa-xy-02",
                "pasted_text": "闲鱼小店精选号\n专做餐饮饮品与本地生活代买\n霸王茶姬大杯券 ¥13.8\nChatGPT会员月卡 ¥138",
            }, extra_headers=boss_hdr)
            assert code == 200 and paste_ok["data"]["crawl_status"] == "ok" and len(paste_ok["data"]["items"]) >= 2
        finally:
            mock_srv.shutdown()
            mock_srv.server_close()

        print("[PASS] Case 20: 店铺「在卖什么」快捷登记 · 店铺主页网址校验 · 实时抓取主页/登录拦截提示 · 粘贴提取与快照持久化验证全部通过")

        # Case 21: 一本营业执照专营一类店 + 三大类（虚拟/实物/服务）-> 子品类 -> 具体商品 <-> 店铺 <-> 执照 <-> 委托客户谱系核验
        code, tax_boot = req_json(base, "/api/bootstrap?today=2026-11-14", extra_headers=boss_hdr)
        assert code == 200 and tax_boot["ok"]
        td = tax_boot["data"]
        sdir = td.get("store_directory") or {}
        msum = sdir.get("major_summary") or {}
        assert all(msum.get(k, {}).get("store_count", 0) >= 4 for k in ("virtual", "physical", "service")), (
            f"All 3 major store types (virtual/physical/service) must have >=4 seeded stores: {msum}"
        )
        ent_maj = {e["id"]: e.get("biz_major_type") for e in td["business_entities"]}
        for pa in td["platform_accounts"]:
            if pa.get("account_role") == "sales_only" and pa.get("business_entity_id") in ent_maj and pa["id"] != "pa-xy-02":
                assert pa.get("biz_major_type") == ent_maj[pa["business_entity_id"]], (
                    f"Store {pa['id']} major type {pa.get('biz_major_type')} mismatched entity specialty {ent_maj[pa['business_entity_id']]}"
                )
        code, qcat_m = req_json(base, "/api/actions/store-quick-catalog", "POST", {
            "platform_account_id": "pa-xy-01",
            "biz_major_type": "virtual",
            "selling_category": "餐饮茶饮券",
            "selling_items": "星巴克大杯券、瑞幸咖啡券、霸王茶姬电子券",
        }, extra_headers=boss_hdr)
        assert code == 200 and qcat_m["data"]["biz_major_type"] == "virtual"
        print("[PASS] Case 21: 一本执照专营一类店 & 店铺三大类(虚拟/实物/服务)->子品类->商品<->店铺<->执照<->委托客户谱系核验通过")

        # Case 22: 实物采购/销售拆分 · 个体户资金管家 vs 有限公司API转账 · 个人采购支付宝年龄配额 (<60限2 / >=60限3)
        ent_by_id = {e["id"]: e for e in td["business_entities"]}
        assert ent_by_id["ent-ljg-03"]["fund_pooling_mode"] == "api_transfer" and ent_by_id["ent-ljg-03"]["api_transfer_supported"] is True
        assert ent_by_id["ent-ljg-02"]["fund_pooling_mode"] == "fund_manager_pool" and ent_by_id["ent-ljg-02"]["needs_procurement_split"] == 1

        # 22a. 个体户严禁设置转账 API
        code, ind_api_blk = req_json(base, "/api/records/business_entities/ent-ljg-02", "PUT", {
            "entity_type": "individual_business",
            "fund_pooling_mode": "api_transfer",
        }, extra_headers=boss_hdr)
        assert code == 400 and ind_api_blk.get("rule_blocked"), f"Individual business API transfer must be blocked: {ind_api_blk}"

        # 22b. 林建国 (41岁 <60岁) 个人采购支付宝上限2个：现有1个(ali-08)，新增第2个应放行，新增第3个应阻断
        code, lp2_ok = req_json(base, "/api/records/alipay_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-02",
            "account_code": "ALI-E2-P2",
            "account_name": "林建国·个人采购支付宝2号(实物因公付)",
            "login_email": "ljg_buy02@qingchuan-ops.cn",
            "account_ownership": "personal_procurement",
            "trade_direction": "purchase_only",
            "is_entity_master_fund": 0,
            "corporate_pay_enabled": 1,
            "master_alipay_id": "ali-05",
        }, extra_headers=boss_hdr)
        assert code == 200 and lp2_ok.get("ok"), f"2nd personal procurement Alipay for <60 client should pass: {lp2_ok}"

        code, lp3_blk = req_json(base, "/api/records/alipay_accounts", "POST", {
            "legal_person_id": "lp-ljg",
            "business_entity_id": "ent-ljg-02",
            "account_code": "ALI-E2-P3",
            "account_name": "林建国·个人采购支付宝3号(超额测试)",
            "login_email": "ljg_buy03@qingchuan-ops.cn",
            "account_ownership": "personal_procurement",
            "trade_direction": "purchase_only",
            "is_entity_master_fund": 0,
            "corporate_pay_enabled": 1,
            "master_alipay_id": "ali-05",
        }, extra_headers=boss_hdr)
        assert code == 400 and lp3_blk.get("rule_blocked"), f"3rd personal procurement Alipay for <60 client must fail: {lp3_blk}"

        # 22c. 王雅琴 (63岁 >=60岁) 已配满 3/3 个人采购支付宝 (ali-17/19/20)，第4个应阻断
        lp_by_id = {x["id"]: x for x in td["legal_persons"]}
        assert lp_by_id["lp-wyq"]["personal_alipay_used_count"] == 3 and lp_by_id["lp-wyq"]["personal_alipay_quota"] == 3
        code, wyq4_blk = req_json(base, "/api/records/alipay_accounts", "POST", {
            "legal_person_id": "lp-wyq",
            "business_entity_id": "ent-wyq-01",
            "account_code": "ALI-WYQ-P4",
            "account_name": "王雅琴·个人采购4号(超限测试)",
            "login_email": "wyq_buy04@qingchuan-ops.cn",
            "account_ownership": "personal_procurement",
            "trade_direction": "purchase_only",
            "is_entity_master_fund": 0,
            "corporate_pay_enabled": 1,
            "master_alipay_id": "ali-15",
        }, extra_headers=boss_hdr)
        assert code == 400 and wyq4_blk.get("rule_blocked"), f"4th personal Alipay for >=60 client must fail: {wyq4_blk}"
        print("[PASS] Case 22: 实物采购/销售拆分 · 个体户资金管家 vs 有限公司API转账 · 个人采购支付宝年龄配额(<60限2 / >=60限3) 验证通过")

        # ==================== Case 23: 「一主4副」主副号配对绑定 & 只充主号话费池校验 ====================
        code, res23 = req_json(base, "/api/bootstrap?role=boss")
        assert code == 200 and res23.get("ok")
        d23 = res23["data"]
        sim_by_id = {x["id"]: x for x in d23["sim_cards"]}
        assert sim_by_id["sim-01"]["sub_count"] == 3 and sim_by_id["sim-01"]["group_monthly_rent_fen"] == 8900
        assert sim_by_id["sim-05"]["sub_count"] == 3 and sim_by_id["sim-05"]["group_monthly_rent_fen"] == 6900
        assert sim_by_id["sim-05"]["is_low_balance"] is True
        assert sim_by_id["sim-06"]["needs_direct_recharge"] is False
        assert sim_by_id["sim-06"]["recharge_target_sim_id"] == "sim-05"
        assert sim_by_id["sim-06"]["master_is_low_balance"] is True

        # 23a. 副卡不选主卡 / 跨运营商 / 跨实名人均必须拦截
        code, sub_no_m = req_json(base, "/api/records/sim_cards", "POST", {
            "legal_person_id": "lp-wyq", "phone_number": "15968180499", "carrier": "中国联通",
            "card_category": "company_sub", "real_name_holder": "王雅琴", "master_sim_id": "",
        }, extra_headers=boss_hdr)
        assert code == 400 and sub_no_m.get("rule_blocked"), f"Sub card without master must fail: {sub_no_m}"

        code, sub_wrong_car = req_json(base, "/api/records/sim_cards", "POST", {
            "legal_person_id": "lp-wyq", "phone_number": "13868180498", "carrier": "中国移动",
            "card_category": "company_sub", "real_name_holder": "王雅琴", "master_sim_id": "sim-17",
        }, extra_headers=boss_hdr)
        assert code == 400 and sub_wrong_car.get("rule_blocked"), f"Sub card with mismatched carrier must fail: {sub_wrong_car}"

        # 23b. 新建 1 张无存量占坑的主卡 + 连挂 4 张副卡均应放行，第 5 张副卡触发一主4副上限阻断
        code, ok_m = req_json(base, "/api/records/sim_cards", "POST", {
            "legal_person_id": "lp-wyq", "phone_number": "13900008800", "carrier": "中国移动",
            "card_category": "company_master", "real_name_holder": "测试满配客户", "monthly_rent_fen": 5900, "balance_fen": 20000,
        }, extra_headers=boss_hdr)
        assert code == 200 and ok_m.get("ok"), f"Create master card should succeed: {ok_m}"
        new_master_id = ok_m["id"]
        for idx_s in (1, 2, 3, 4):
            code, ok_sub = req_json(base, "/api/records/sim_cards", "POST", {
                "legal_person_id": "lp-wyq", "phone_number": f"1390000880{idx_s}", "carrier": "中国移动",
                "card_category": "company_sub", "real_name_holder": "测试满配客户", "master_sim_id": new_master_id, "monthly_rent_fen": 1000,
            }, extra_headers=boss_hdr)
            assert code == 200 and ok_sub.get("ok"), f"Sub card #{idx_s} under master should succeed: {ok_sub}"
        code, sub_5th = req_json(base, "/api/records/sim_cards", "POST", {
            "legal_person_id": "lp-wyq", "phone_number": "13900008805", "carrier": "中国移动",
            "card_category": "company_sub", "real_name_holder": "测试满配客户", "master_sim_id": new_master_id,
        }, extra_headers=boss_hdr)
        assert code == 400 and sub_5th.get("rule_blocked") and "一主4副上限阻断" in sub_5th["error"], f"5th sub card under one master must fail: {sub_5th}"

        # 23c. 禁止直接给副卡 sim-06 单独充值；充主号 sim-05 (或带 redirect_to_master=True) 后主号及全部副卡联动消除低余额
        code, sub_chg_blk = req_json(base, "/api/actions/sim-fee", "POST", {
            "sim_card_id": "sim-06", "change_type": "recharge", "amount_yuan": 100, "notes": "误点副卡充值测试",
        }, extra_headers=boss_hdr)
        assert code == 400 and sub_chg_blk.get("rule_blocked"), f"Direct recharge on sub card must fail: {sub_chg_blk}"

        code, master_chg_ok = req_json(base, "/api/actions/sim-fee", "POST", {
            "sim_card_id": "sim-06", "change_type": "recharge", "amount_yuan": 100, "redirect_to_master": True, "notes": "由副卡跳主号充值",
        }, extra_headers=boss_hdr)
        assert code == 200 and master_chg_ok.get("charged_sim_id") == "sim-05" and master_chg_ok.get("balance_fen") == 12150, f"Master recharge failed: {master_chg_ok}"

        code, after_res = req_json(base, "/api/bootstrap?role=boss")
        assert code == 200 and after_res.get("ok")
        d23_after = {x["id"]: x for x in after_res["data"]["sim_cards"]}
        assert d23_after["sim-05"]["is_low_balance"] is False and d23_after["sim-05"]["sim_status"] == "active"
        assert d23_after["sim-06"]["effective_balance_fen"] == 12150 and d23_after["sim-06"]["master_is_low_balance"] is False
        print("[PASS] Case 23: 「一主4副」主副号配对约束 + 禁直充副卡 + 只充主号话费池全组联动验证通过")

        # ==================== Case 24: 开店中心（10大平台限额、微信前置、个体户首选策略与5步任务） ====================
        code, oc_boot = req_json(base, "/api/bootstrap?role=boss")
        assert code == 200 and oc_boot.get("ok")
        oc = oc_boot["data"].get("opening_center", {})
        assert len(oc.get("mobile_anti_risk_rules") or []) == 5, f"expected 5 mobile_anti_risk_rules: {oc.get('mobile_anti_risk_rules')}"
        assert (oc.get("summary") or {}).get("mobile_first_count") == 9, f"expected 9 mobile_first platforms: {oc.get('summary')}"
        guides = {g["platform_key"]: g for g in oc.get("guides", [])}
        expected_plats = {"taobao", "tmall", "jd", "pinduoduo", "douyin", "kuaishou", "xiaohongshu", "zhuanzhuan", "wechat_shop", "xianyu"}
        assert set(guides.keys()) == expected_plats, f"Missing platforms: {expected_plats - set(guides.keys())}"
        for k_p, g_p in guides.items():
            assert len(g_p.get("sources", [])) >= 3, f"{k_p} missing multi-source reviews"
            assert len(g_p.get("prereqs", [])) >= 3, f"{k_p} missing prereqs"
            assert len(g_p.get("fast_steps", [])) == 5, f"{k_p} must be <=5 fast steps"
            mg = g_p.get("mobile_guide") or {}
            expected_dev = "pc_plus_mobile" if k_p == "tmall" else "mobile_first"
            assert mg.get("recommended_device") == expected_dev, f"{k_p} invalid recommended_device: {mg.get('recommended_device')}"
            assert mg.get("app_name") and mg.get("network_rule") and mg.get("risk_comparison"), f"{k_p} incomplete mobile_guide metadata: {mg}"
            msteps = mg.get("steps") or []
            assert len(msteps) >= 4, f"{k_p} mobile_guide must have >=4 steps, got {len(msteps)}"
            for ms in msteps:
                ps = ms.get("phone_screen") or {}
                items = ps.get("items") or []
                assert ms.get("tap_target") and ms.get("do_now") and ms.get("pitfall"), f"{k_p} mobile step incomplete: {ms}"
                assert ps.get("screen_title") and any(it.get("is_target") for it in items), f"{k_p} mobile step missing phone_screen target: {ms}"
            hero_rel = (g_p.get("hero_image") or "").lstrip("/")
            assert hero_rel.endswith(".webp"), f"{k_p} hero_image must be webp: {hero_rel}"
            hero_abs = os.path.join(os.path.dirname(os.path.dirname(__file__)), "web", hero_rel)
            assert os.path.isfile(hero_abs) and os.path.getsize(hero_abs) > 5000, f"{k_p} hero_image missing/tiny: {hero_abs}"
            sh = g_p.get("side_hustle") or {}
            assert sh.get("has_feature") in ("full", "partial", "affiliate_only", "none"), f"{k_p} invalid side_hustle.has_feature: {sh}"
            assert sh.get("feature_name") and sh.get("entry_path") and sh.get("vs_formal_shop"), f"{k_p} incomplete side_hustle: {sh}"
            vsteps = g_p.get("visual_steps") or []
            assert len(vsteps) == 5, f"{k_p} visual_steps must have 5 steps, got {len(vsteps)}"
            for vs in vsteps:
                s_rel = (vs.get("screenshot") or "").lstrip("/")
                s_abs = os.path.join(os.path.dirname(os.path.dirname(__file__)), "web", s_rel)
                assert s_rel.endswith(".webp") and os.path.isfile(s_abs) and os.path.getsize(s_abs) > 5000, f"{k_p} step screenshot invalid: {s_abs}"
                assert vs.get("click_target") and vs.get("hotspots") and vs.get("do_now") and vs.get("pitfall"), f"{k_p} step incomplete: {vs}"

            olinks = g_p.get("official_links") or []
            assert len(olinks) >= 1 and all(str(lk.get("url", "")).startswith("https://") for lk in olinks), f"{k_p} missing official_links: {olinks}"
            tvids = g_p.get("tutorial_videos") or []
            assert len(tvids) >= 3, f"{k_p} must have >=3 tutorial_videos covering bilibili/youtube/douyin: {tvids}"
            chs = {v.get("channel") for v in tvids}
            assert {"bilibili", "youtube", "douyin"}.issubset(chs), f"{k_p} missing channels { {'bilibili','youtube','douyin'} - chs }"
            for v in tvids:
                assert v.get("raw_url", "").startswith("https://") and v.get("scope") and v.get("verify_record"), f"{k_p} incomplete video metadata: {v}"
                assert v.get("review_status") == "unreviewed", f"{k_p} 3p video must default unreviewed: {v}"
                if v["channel"] == "bilibili":
                    assert "player.bilibili.com" in (v.get("embed_url") or ""), f"{k_p} bilibili embed missing: {v}"
                elif v["channel"] == "youtube":
                    assert "youtube.com/embed/" in (v.get("embed_url") or ""), f"{k_p} youtube embed missing: {v}"

        xhs_sh_txt = json.dumps(guides["xiaohongshu"]["side_hustle"], ensure_ascii=False)
        assert "出闲置" in xhs_sh_txt and "行家" in xhs_sh_txt, f"xiaohongshu side_hustle must mention 出闲置 and 行家: {xhs_sh_txt}"
        xy_sh_txt = json.dumps(guides["xianyu"]["side_hustle"], ensure_ascii=False)
        assert "闲鱼简历" in xy_sh_txt and "鱼小铺" in xy_sh_txt, f"xianyu side_hustle missing keywords: {xy_sh_txt}"
        zz_sh_txt = json.dumps(guides["zhuanzhuan"]["side_hustle"], ensure_ascii=False)
        assert "官方验" in zz_sh_txt, f"zhuanzhuan side_hustle must mention 官方验: {zz_sh_txt}"
        assert guides["tmall"]["side_hustle"]["has_feature"] == "none", "tmall must have no personal side hustle"
        wx = guides["wechat_shop"]
        assert wx["individual_max_num"] == 5 and any("微信号" in x and "实名" in x for x in wx["prereqs"]), f"wechat_shop prereq check failed: {wx}"

        # 24a. 主体硬门槛拦截：天猫拒绝个体户、微信小店/抖店拒绝个人无照
        code, tm_blk = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "tmall", "entity_type": "individual", "store_name": "误用个体开天猫测试",
        }, extra_headers=boss_hdr)
        assert code == 400 and tm_blk.get("rule_blocked"), f"Tmall individual entity must be blocked: {tm_blk}"

        for no_pers_plat in ("wechat_shop", "douyin"):
            code, p_blk = req_json(base, "/api/opening-center/tasks", "POST", {
                "platform_key": no_pers_plat, "entity_type": "personal", "store_name": f"无照个人开{no_pers_plat}",
            }, extra_headers=boss_hdr)
            assert code == 400 and p_blk.get("rule_blocked"), f"{no_pers_plat} personal must be blocked: {p_blk}"

        # 24b. 正常以个体工商户发起微信小店 5 步开店任务并推进至全绿完成
        code, wx_ok = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "wechat_shop", "legal_person_id": "lp-ljg", "business_entity_id": "ent-ljg-01",
            "entity_type": "individual", "store_name": "青川优选微信小店2店", "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 200 and wx_ok.get("ok"), f"WeChat shop individual launch failed: {wx_ok}"
        wx_tid = wx_ok["id"]

        for s_idx in range(5):
            code, tog_ok = req_json(base, "/api/opening-center/tasks/toggle", "POST", {
                "task_id": wx_tid, "kind": "step", "index": s_idx, "done": True,
            }, extra_headers=boss_hdr)
            assert code == 200 and tog_ok.get("ok"), f"Step {s_idx} toggle failed: {tog_ok}"
        assert tog_ok["status"] == "completed", f"Task should auto-complete after 5 steps: {tog_ok}"

        # 24c. 更新平台最新口径复核、收录第三方B站视频并确认员工403隔离及总经办物理隔离
        code, emp_blk = req_json(base, "/api/opening-center/resources/add", "POST", {
            "platform_key": "wechat_shop", "resource_kind": "video", "channel": "bilibili",
            "title": "越权测试", "raw_url": "https://www.bilibili.com/video/BV1mzf8B5Erp/",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not add opening-center resources: {code} {emp_blk}"

        code, add_ok = req_json(base, "/api/opening-center/resources/add", "POST", {
            "platform_key": "wechat_shop", "resource_kind": "video", "channel": "bilibili",
            "title": "新增B站个体开微信小店实操", "raw_url": "https://www.bilibili.com/video/BV1iLsnzFEWj/",
            "scope": "个体工商户入驻实操",
        }, extra_headers=boss_hdr)
        assert code == 200 and add_ok.get("ok"), f"Add resource failed: {add_ok}"
        assert "player.bilibili.com/player.html?bvid=BV1iLsnzFEWj" in add_ok["item"]["embed_url"]
        assert add_ok["item"]["review_status"] == "unreviewed"

        code, upd_ok = req_json(base, "/api/opening-center/guides/save", "POST", {
            "platform_key": "pinduoduo",
            "rule_change_alert": "【复核更新】个人+个体合并按身份证限2家，生鲜类企业限3家内",
        }, extra_headers=boss_hdr)
        assert code == 200 and upd_ok.get("ok")

        code, gm_oc = req_json(base, "/api/bootstrap?role=gm_office")
        assert code == 200 and gm_oc["data"].get("opening_center") == {}, "gm_office must receive empty opening_center"
        assert gm_oc["data"].get("virtual_center") == {}, "gm_office must receive empty virtual_center"

        # 24d. 同手机/同法人·单平台每天限注册1号（无论个体/个人/有限公司，跨10平台日开10店不拦截）
        today_str = oc["today_str"]
        tomorrow_str = (datetime.date.fromisoformat(today_str) + datetime.timedelta(days=1)).isoformat()

        code, wx_day2_blk = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "wechat_shop", "legal_person_id": "lp-ljg", "business_entity_id": "ent-ljg-02",
            "entity_type": "llc", "phone_device_id": "dev-ph-01", "reg_date": today_str,
            "store_name": "当天微信小店第2家违规测试", "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 400 and wx_day2_blk.get("rule_blocked"), f"Same legal person 2nd same-day wechat_shop must be blocked even with llc: {wx_day2_blk}"

        code, tb_ok = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "taobao", "legal_person_id": "lp-ljg", "business_entity_id": "ent-ljg-01",
            "entity_type": "individual", "phone_device_id": "dev-ph-01", "reg_date": today_str,
            "store_name": "同手机当天淘宝第1店", "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 200 and tb_ok.get("ok"), f"Different platform same day on dev-ph-01 should pass: {tb_ok}"

        code, tb_pers_blk = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "taobao", "legal_person_id": "lp-ljg",
            "entity_type": "personal", "phone_device_id": "dev-ph-01", "reg_date": today_str,
            "store_name": "同手机当天再改个人开淘宝测试", "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 400 and tb_pers_blk.get("rule_blocked"), f"2nd taobao same day (individual + personal) must be blocked: {tb_pers_blk}"

        code, xhs_ok = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "xiaohongshu", "legal_person_id": "lp-ljg", "business_entity_id": "ent-ljg-01",
            "entity_type": "individual", "phone_device_id": "dev-ph-01", "reg_date": today_str,
            "store_name": "同手机当天小红书第1店", "assigned_staff": "林婷",
        }, extra_headers=boss_hdr)
        assert code == 200 and xhs_ok.get("ok"), f"Same phone 10-platform cross-opening should pass: {xhs_ok}"

        code, tb_tmrw_ok = req_json(base, "/api/opening-center/tasks", "POST", {
            "platform_key": "taobao", "legal_person_id": "lp-ljg", "business_entity_id": "ent-ljg-01",
            "entity_type": "individual", "phone_device_id": "dev-ph-01", "reg_date": tomorrow_str,
            "store_name": "次日继续开淘宝第2店", "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 200 and tb_tmrw_ok.get("ok"), f"Next day same platform should pass: {tb_tmrw_ok}"

        print("[PASS] Case 24: 开店中心(10大平台限额/单平台日开1号红线/B站+YT+抖音视频/未审查标注/税收首选与5步任务) 全绿通过")

        # ── Case 25: 虚拟中心（阿奇索为主·其余为辅 · 国内12大平台 · 0曝光引流 · 7实景图 · 5统筹项 · 卡盟<=500熔断）──
        code, vc_boot = req_json(base, "/api/bootstrap?role=boss")
        vc = vc_boot["data"].get("virtual_center") or {}
        vplats = {p["platform_key"]: p for p in (vc.get("platforms") or [])}
        assert len(vplats) == 12, f"Expected 12 domestic virtual platforms, got {len(vplats)}"
        assert (vc.get("summary") or {}).get("primary_count") == 3 and (vc.get("summary") or {}).get("auxiliary_count") == 9
        for ov_k in ("whop", "lemonsqueezy", "paddle", "gumroad", "sellapp", "sellix_blocked", "shoppy_blocked"):
            assert ov_k not in vplats, f"Overseas/banned platform must not exist: {ov_k}"
        for pri_k in ("agiso", "kami91", "agiso_open"):
            assert vplats[pri_k].get("tier") == "primary", f"{pri_k} must be primary tier"
        for dom_k in ("agiso", "kami91", "agiso_open", "kameng_yile", "kameng_rainbow", "faka_16688", "liandong_xiaopu", "shuka_yunmao", "acg_faka", "dujiaoka", "afdian", "mianbaoduo"):
            assert dom_k in vplats, f"Missing domestic platform {dom_k}"
            if dom_k not in ("agiso", "kami91", "agiso_open"):
                assert vplats[dom_k].get("tier") == "auxiliary", f"{dom_k} must be auxiliary tier"
            assert vplats[dom_k].get("traffic_reality") and vplats[dom_k].get("account_count_rule"), f"Missing traffic framing on {dom_k}"
            assert "score_total" not in vplats[dom_k], f"Removed rating field leaked on {dom_k}"
        assert len(vc.get("routes") or []) == 5, "Expected 5 seeded orchestration records"
        assert len(vc.get("flow_stages") or []) == 3, "Expected 3 domestic flow stages"
        assert len(vc.get("ecom_vs_virtual_diff") or []) == 4, "Expected 4 ecom-vs-virtual diff rows"
        assert len(vc.get("orchestration_rules") or []) == 4, "Expected 4 orchestration rules"
        assert "BV1zx4y1R7rh" in json.dumps(vplats["agiso"]["tutorial_videos"], ensure_ascii=False)
        assert vplats["acg_faka"]["tutorial_videos"][0]["review_status"] == "unreviewed"

        web_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "web")
        for deleted_ov in ("whop.webp", "lemonsqueezy.webp", "gumroad.webp"):
            assert not os.path.exists(os.path.join(web_dir, "assets", "virtual_portals", deleted_ov)), f"Overseas screenshot still exists: {deleted_ov}"
        shot_cnt = 0
        for p_v in vplats.values():
            if p_v["cover_mode"] == "official_web":
                rel_img = (p_v.get("cover_image") or "").lstrip("/")
                abs_img = os.path.join(web_dir, rel_img)
                assert rel_img.endswith(".webp") and os.path.isfile(abs_img) and os.path.getsize(abs_img) > 5000, f"Invalid shot: {abs_img}"
                shot_cnt += 1
        assert shot_cnt == 7, f"Expected 7 domestic official_web screenshots, got {shot_cnt}"

        # 25a. 拦截中小卡盟超500元预存 & 拦截非国内12大渠道Key
        code, km_blk = req_json(base, "/api/virtual-center/routes", "POST", {
            "asset_role": "kameng_pool", "route_name": "超额卡盟测试", "sku_category": "点卡",
            "delivery_engine_key": "agiso", "upstream_source_key": "kameng_yile",
            "prepaid_balance_yuan": 600, "prepaid_cap_yuan": 500,
        }, extra_headers=boss_hdr)
        assert code == 400 and km_blk.get("rule_blocked"), f"Small kameng > 500 must be blocked: {km_blk}"

        code, ov_blk = req_json(base, "/api/virtual-center/routes", "POST", {
            "asset_role": "checkout_site", "route_name": "海外平台拦截测试", "sku_category": "模板",
            "delivery_engine_key": "whop", "upstream_source_key": "whop",
        }, extra_headers=boss_hdr)
        assert code == 400 and ov_blk.get("rule_blocked"), f"Non-domestic key must be blocked: {ov_blk}"

        # 25b. 合规小额卡盟线路登记（<=500）+ 一键切换备选源
        code, r_ok = req_json(base, "/api/virtual-center/routes", "POST", {
            "asset_role": "kameng_pool", "route_name": "测试瑞幸券卡盟补货线", "sku_category": "咖啡代金券",
            "sales_channels": "拼多多 · 闲鱼导流", "delivery_engine_key": "agiso", "warehouse_middleware": "91卡券仓库",
            "upstream_source_key": "kameng_yile", "backup_source_key": "kami91",
            "prepaid_balance_yuan": 400, "prepaid_cap_yuan": 500, "assigned_staff": "陈晓雯",
        }, extra_headers=boss_hdr)
        assert code == 200 and r_ok.get("ok") and r_ok.get("asset_role") == "kameng_pool", f"Valid virtual route failed: {r_ok}"
        vr_id = r_ok["id"]

        code, fo_bak = req_json(base, "/api/virtual-center/routes/failover", "POST", {
            "route_id": vr_id, "active_source": "backup",
        }, extra_headers=boss_hdr)
        assert code == 200 and fo_bak["active_source"] == "backup" and fo_bak["failover_status"] == "switched"

        code, fo_pri = req_json(base, "/api/virtual-center/routes/failover", "POST", {
            "route_id": vr_id, "active_source": "primary",
        }, extra_headers=boss_hdr)
        assert code == 200 and fo_pri["active_source"] == "primary" and fo_pri["failover_status"] == "ready"

        # 25c. 员工403隔离 + 老板保存统筹批注与收录B站视频
        code, vc_emp_blk = req_json(base, "/api/virtual-center/platforms/note", "POST", {
            "platform_key": "agiso", "ops_note": "越权测试",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not edit virtual platform notes: {code} {vc_emp_blk}"

        code, note_ok = req_json(base, "/api/virtual-center/platforms/note", "POST", {
            "platform_key": "agiso",
            "ops_note": "统管81家公域店唯一总号 · 严禁拆分散号",
            "video": {
                "channel": "bilibili",
                "title": "闲鱼自动发货手机端-阿奇索",
                "raw_url": "https://www.bilibili.com/video/BV1wqZtYvEqa/",
                "scope": "手机端挂机防漏单补发",
            },
        }, extra_headers=boss_hdr)
        assert code == 200 and note_ok.get("ok"), f"Update note/video failed: {note_ok}"
        assert "player.bilibili.com/player.html?bvid=BV1wqZtYvEqa" in note_ok["added_video"]["embed_url"]
        assert note_ok["added_video"]["review_status"] == "unreviewed"
        print("[PASS] Case 25: 虚拟产品中心(国内12大平台/0曝光引流口径/7实景快照/5统筹项/卡盟<=500熔断/切备/批注与视频) 全绿通过")

        # ── Case 26: SaaS中心（16外购软件 · 复合计费 · 搬货image2image干涉 · 社媒禁API · 闲鱼API vs RPA对照实验）──
        code, sc_boot = req_json(base, "/api/bootstrap?role=boss")
        sc = sc_boot["data"].get("saas_center") or {}
        sc_tools = {t["tool_key"]: t for t in (sc.get("tools") or [])}
        sc_exps = {e["id"]: e for e in (sc.get("experiments") or [])}
        assert len(sc_tools) == 16, f"Expected 16 SaaS tools, got {len(sc_tools)}"
        assert len(sc_exps) == 3, f"Expected 3 A/B experiments, got {len(sc_exps)}"
        saas_cover_cnt = 0
        for tk_s, tv_s in sc_tools.items():
            ci_s = (tv_s.get("cover_image") or "").lstrip("/")
            if ci_s:
                ci_abs = os.path.join(web_dir, ci_s)
                assert ci_s.endswith(".webp") and os.path.isfile(ci_abs) and os.path.getsize(ci_abs) > 5000, f"Invalid SaaS cover for {tk_s}: {ci_abs}"
                saas_cover_cnt += 1
        assert saas_cover_cnt >= 14, f"Expected >=14 verified SaaS covers, got {saas_cover_cnt}"
        assert len(sc.get("copy_intervention_steps") or []) == 4
        assert len(sc.get("governance_rules") or []) == 4
        assert sc_tools["agiso_saas"]["base_monthly_yuan"] > 0 and sc_tools["agiso_saas"]["monthly_usage_yuan"] > 0, "Agiso must track base+usage fees"
        assert "image2image" in sc_tools["miaoshou_copy"]["intervention_rule"]
        assert sc_tools["xianguanjia_api"]["per_seat_yearly_yuan"] == 200 and sc_tools["xianguanjia_api"]["active_seats"] == 5
        assert sc_tools["xianguanjia_api"]["projected_100_yearly_yuan"] >= 20000
        assert sc_exps["exp-xianyu-api-vs-rpa"]["projected_100_savings_yuan"] == 20000

        # 26a. 社媒群控严禁接 API 硬阻断
        code, soc_blk = req_json(base, "/api/saas-center/tools", "POST", {
            "tool_key": "bad_xhs_api", "tool_name": "违规小红书API协议工具",
            "category_key": "social_rpa", "access_mode": "api",
        }, extra_headers=boss_hdr)
        assert code == 400 and soc_blk.get("rule_blocked"), f"Social RPA + API must be blocked: {soc_blk}"

        # 26b. 员工 403 权限隔离
        code, sc_emp_blk = req_json(base, "/api/saas-center/tools/update", "POST", {
            "tool_key": "xianguanjia_api", "active_seats": 10,
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not edit SaaS fees: {code} {sc_emp_blk}"

        # 26c. 合规登记新外购搬货助手 + 更新闲管家席位与按量成本 + 更新 A/B 实验观测
        code, add_saas = req_json(base, "/api/saas-center/tools", "POST", {
            "tool_key": "duoduo_copy_helper", "tool_name": "多多上货 · 链接搬运工具",
            "category_key": "copy_listing", "access_mode": "desktop_client",
            "base_monthly_yuan": 68, "monthly_usage_yuan": 20, "active_seats": 2,
        }, extra_headers=boss_hdr)
        assert code == 200 and add_saas.get("ok") and add_saas["projected_100_yearly_yuan"] == (68 + 20) * 12

        code, upd_saas = req_json(base, "/api/saas-center/tools/update", "POST", {
            "tool_key": "xianguanjia_api", "active_seats": 6, "per_seat_yearly_yuan": 200,
            "monthly_usage_yuan": 35, "ops_note": "对照扩展至6号观察",
        }, extra_headers=boss_hdr)
        assert code == 200 and upd_saas["projected_100_yearly_yuan"] == 20420

        code, upd_exp = req_json(base, "/api/saas-center/experiments/update", "POST", {
            "experiment_id": "exp-xianyu-api-vs-rpa", "verdict": "hybrid_keep",
            "verdict_label": "🧭 阶段决策：虚拟走API · 实物走RPA",
            "latest_observation": "第14天复盘：实物组RPA日均曝光高18%且省2万；高并发虚拟券保留闲管家与阿奇索协同。",
        }, extra_headers=boss_hdr)
        assert code == 200 and upd_exp["verdict"] == "hybrid_keep"

        code, gm_sc = req_json(base, "/api/bootstrap?role=gm_office")
        assert code == 200 and gm_sc["data"].get("saas_center") == {}, "gm_office must receive empty saas_center"
        print("[PASS] Case 26: SaaS中心(16外购软件/复合计费/搬货image2image/社媒禁API阻断/闲鱼API vs RPA 5+5对照/权限隔离) 全绿通过")

        # ── Case 27: 内容分发中心（5授权搬运 + 5Agent代码动画赛马 + 禁无证搬运 + 禁API发帖 + 抖快红分发）──
        code, ch_boot = req_json(base, "/api/bootstrap?role=boss")
        ch = ch_boot["data"].get("content_hub") or {}
        ch_pipes = {p["pipeline_key"]: p for p in (ch.get("pipelines") or [])}
        assert len(ch_pipes) == 10, f"Expected 10 content pipelines, got {len(ch_pipes)}"
        assert (ch.get("summary") or {}).get("licensed_count") == 5 and (ch.get("summary") or {}).get("code_anim_count") == 5
        assert len(ch.get("jobs") or []) == 6, "Expected 6 seeded dispatch jobs"
        assert "primary" in (ch_pipes["code_remotion_sku"].get("racing_slots") or {}), "Remotion pipeline missing racing_slots"

        # 27a. 拦截无授权凭据的外部搬运流水线 & 拦截误选 API 发帖的分发任务
        code, unauth_blk = req_json(base, "/api/content-hub/pipelines", "POST", {
            "pipeline_key": "bad_unauth_repost", "title": "无授权硬搬测试",
            "route_type": "licensed_repost", "license_type": "written_auth", "license_proof": "",
        }, extra_headers=boss_hdr)
        assert code == 400 and unauth_blk.get("rule_blocked"), f"Unlicensed repost must be blocked: {unauth_blk}"

        code, api_job_blk = req_json(base, "/api/content-hub/jobs", "POST", {
            "job_title": "违规API发抖店测试", "pipeline_key": "code_remotion_sku",
            "target_platform": "douyin_shop", "publish_method": "api",
        }, extra_headers=boss_hdr)
        assert code == 400 and api_job_blk.get("rule_blocked"), f"API publish_method must be blocked: {api_job_blk}"

        # 27b. 切换 Agent 代码动画赛马槽 + 员工 403 隔离 + 合规建线/派发/推进 + gm_office 隔离
        code, ch_emp_blk = req_json(base, "/api/content-hub/jobs", "POST", {
            "job_title": "越权测试", "pipeline_key": "code_remotion_sku",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not create content jobs: {code} {ch_emp_blk}"

        code, sw1 = req_json(base, "/api/content-hub/pipelines/switch-slot", "POST", {
            "pipeline_key": "code_remotion_sku", "active_slot": "backup_a",
        }, extra_headers=boss_hdr)
        assert code == 200 and sw1["active_slot"] == "backup_a"
        code, sw2 = req_json(base, "/api/content-hub/pipelines/switch-slot", "POST", {
            "pipeline_key": "code_remotion_sku", "active_slot": "primary",
        }, extra_headers=boss_hdr)
        assert code == 200 and sw2["active_slot"] == "primary"

        code, add_pipe = req_json(base, "/api/content-hub/pipelines", "POST", {
            "pipeline_key": "repost_yt_desk_test", "title": "YouTube 极客好物授权测试线",
            "route_type": "licensed_repost", "license_type": "written_auth",
            "license_proof": "AUTH-YT-TEST-99", "daily_capacity": 12,
        }, extra_headers=boss_hdr)
        assert code == 200 and add_pipe.get("ok")

        code, add_job = req_json(base, "/api/content-hub/jobs", "POST", {
            "job_title": "抖店新品测试自动发", "pipeline_key": "repost_yt_desk_test",
            "target_platform": "douyin_shop", "target_store_name": "青川抖店测试",
            "dispatch_goal": "shop_cart", "publish_method": "mobile_real",
        }, extra_headers=boss_hdr)
        assert code == 200 and add_job.get("ok")
        code, st_job = req_json(base, "/api/content-hub/jobs/status", "POST", {
            "job_id": add_job["id"], "status": "live", "views_7d": 3200, "leads_or_orders_7d": 19,
        }, extra_headers=boss_hdr)
        assert code == 200 and st_job["status"] == "live" and st_job["leads_or_orders_7d"] == 19

        code, gm_ch = req_json(base, "/api/bootstrap?role=gm_office")
        assert code == 200 and gm_ch["data"].get("content_hub") == {}, "gm_office must receive empty content_hub"
        print("[PASS] Case 27: 内容分发中心(5授权搬运+5代码动画赛马/无授权阻断/禁API阻断/切槽/抖快红分发与隔离) 全绿通过")

        # ── Case 28: MCN私域运营中心（Twitter“油条”三层金字塔 · 物理隔离 · 4私域池 · 5商单变现）──
        mp = ch_boot["data"].get("mcn_private") or {}
        mp_accs = {a["account_key"]: a for a in (mp.get("accounts") or [])}
        assert len(mp_accs) == 10, f"Expected 10 MCN matrix accounts, got {len(mp_accs)}"
        assert (mp.get("summary") or {}).get("flagship_count") == 3
        assert (mp.get("summary") or {}).get("matrix_count") == 4
        assert (mp.get("summary") or {}).get("scout_count") == 3
        assert len(mp.get("pools") or []) == 4, "Expected 4 private domain pools"
        assert len(mp.get("deals") or []) == 5, "Expected 5 MCN monetization deals"

        # 28a. 拦截社媒 API 模式 & 拦截油条先锋号与主 IP 旗舰号混用设备
        code, mcn_api_blk = req_json(base, "/api/mcn-private/accounts", "POST", {
            "account_key": "bad_x_api_acc", "account_name": "违规API发推号",
            "platform": "x_twitter", "tier_role": "funnel_scout", "publish_mode": "api",
        }, extra_headers=boss_hdr)
        assert code == 400 and mcn_api_blk.get("rule_blocked"), f"MCN API publish_mode must be blocked: {mcn_api_blk}"

        code, iso_blk = req_json(base, "/api/mcn-private/accounts", "POST", {
            "account_key": "bad_scout_shared", "account_name": "混用旗舰设备先锋号",
            "platform": "x_twitter", "tier_role": "funnel_scout", "publish_mode": "local_rpa",
            "shared_with_flagship": True,
        }, extra_headers=boss_hdr)
        assert code == 400 and iso_blk.get("rule_blocked"), f"Funnel scout sharing flagship device must be blocked: {iso_blk}"

        # 28b. 员工 403 隔离 + 合规新增先锋号 + 更新私域池 + 登记 MCN 商单并自动算净收入 + gm_office 隔离
        code, mp_emp_blk = req_json(base, "/api/mcn-private/deals", "POST", {
            "deal_title": "越权商单", "account_key": "mcn_x_flagship_tools",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not add MCN deals: {code} {mp_emp_blk}"

        code, add_scout = req_json(base, "/api/mcn-private/accounts", "POST", {
            "account_key": "mcn_x_scout_pool_z", "account_name": "X 先锋油条组 Z",
            "platform": "x_twitter", "tier_role": "funnel_scout", "publish_mode": "local_rpa",
            "private_pool_key": "pool_tg_overseas", "isolation_env": "独立住宅宽带-S99",
        }, extra_headers=boss_hdr)
        assert code == 200 and add_scout.get("ok")

        code, upd_pool = req_json(base, "/api/mcn-private/pools/update", "POST", {
            "pool_key": "pool_wecom_main", "members_cnt": 14350, "daily_new_cnt": 180, "monthly_gmv_yuan": 49500,
        }, extra_headers=boss_hdr)
        assert code == 200 and upd_pool["members_cnt"] == 14350

        code, add_deal = req_json(base, "/api/mcn-private/deals", "POST", {
            "deal_title": "AI 效率插件测试商单", "account_key": "mcn_x_flagship_tools",
            "deal_type": "brand_sponsorship", "gross_amount_yuan": 10000, "company_share_pct": 80,
        }, extra_headers=boss_hdr)
        assert code == 200 and add_deal["company_net_yuan"] == 8000

        code, gm_mp = req_json(base, "/api/bootstrap?role=gm_office")
        assert code == 200 and gm_mp["data"].get("mcn_private") == {}, "gm_office must receive empty mcn_private"
        print("[PASS] Case 28: MCN私域(Twitter油条三层矩阵/物理隔离拦截/禁API/4私域池/商单净分账与隔离) 全绿通过")

        # ── Case 29: 开店全生命周期（10平台20款双端APK + 小米/华为USB开发者授权 + ADB离线批装 + 真机RPA自动注册）──
        code, oc29_boot = req_json(base, "/api/bootstrap?role=boss")
        oc29 = oc29_boot["data"].get("opening_center") or {}
        lc = oc29.get("lifecycle") or {}
        assert (lc.get("summary") or {}).get("apk_count") == 20, f"Expected 20 dual APKs: {lc.get('summary')}"
        assert (lc.get("summary") or {}).get("platform_pair_count") == 10
        assert (lc.get("summary") or {}).get("saved_wifi_100_gb", 0) > 300
        usb_guides = lc.get("usb_guides") or {}
        assert {"xiaomi", "huawei"}.issubset(set(usb_guides.keys()))
        assert len(usb_guides["xiaomi"]["steps"]) == 4 and len(usb_guides["huawei"]["steps"]) == 4
        assert any("USB安装" in s for s in usb_guides["xiaomi"]["key_switches"])
        assert any("监控ADB" in s for s in usb_guides["huawei"]["key_switches"])
        assert len(lc.get("rpa_templates") or []) == 10 and len(lc.get("rpa_runs") or []) == 2

        # 29a. ADB Wi-Fi 下包硬阻断 + 合法 USB 离线装机批次创建及状态推进
        code, wifi_blk = req_json(base, "/api/opening-center/adb/batch-install", "POST", {
            "batch_name": "违规Wi-Fi下载测试", "device_ids": ["dev-ph-05"], "via_office_wifi": True,
        }, extra_headers=boss_hdr)
        assert code == 400 and wifi_blk.get("rule_blocked"), f"ADB over office Wi-Fi must be blocked: {wifi_blk}"

        code, adb_ok = req_json(base, "/api/opening-center/adb/batch-install", "POST", {
            "batch_name": "测试小米3机离线全量推送", "brand_scope": "xiaomi",
            "device_ids": ["dev-ph-05", "dev-ph-06", "dev-ph-07"],
        }, extra_headers=boss_hdr)
        assert code == 200 and adb_ok.get("ok") and adb_ok["apk_count"] == 20 and adb_ok["device_count"] == 3
        code, adb_st = req_json(base, "/api/opening-center/adb/batch-status", "POST", {
            "batch_id": adb_ok["id"], "status": "completed",
        }, extra_headers=boss_hdr)
        assert code == 200 and adb_st["status"] == "completed"

        # 29b. 真机 RPA 硬拦截（禁 API / 禁绕过验证码 / 单平台日限 1 号）+ 合法启动与人工扫脸接管推进
        code, rpa_api_blk = req_json(base, "/api/opening-center/rpa/launch", "POST", {
            "phone_device_id": "dev-ph-05", "platform_keys": ["douyin"], "execution_mode": "api",
        }, extra_headers=boss_hdr)
        assert code == 400 and rpa_api_blk.get("rule_blocked"), f"RPA API mode must be blocked: {rpa_api_blk}"

        code, rpa_cap_blk = req_json(base, "/api/opening-center/rpa/launch", "POST", {
            "phone_device_id": "dev-ph-05", "platform_keys": ["douyin"], "bypass_captcha": True,
        }, extra_headers=boss_hdr)
        assert code == 400 and rpa_cap_blk.get("rule_blocked"), f"RPA bypass_captcha must be blocked: {rpa_cap_blk}"

        code, rpa_ok = req_json(base, "/api/opening-center/rpa/launch", "POST", {
            "run_title": "小米05机测试抖快日开队列", "phone_device_id": "dev-ph-05", "brand": "xiaomi",
            "legal_person_id": "lp-zyl", "entity_type": "individual", "reg_date": today_str,
            "platform_keys": ["douyin", "kuaishou"], "execution_mode": "local_adb_rpa",
        }, extra_headers=boss_hdr)
        assert code == 200 and rpa_ok.get("ok") and rpa_ok["status"] == "running_autofill"
        rpa_id = rpa_ok["id"]

        # 同机同平台同天第 2 次排入 RPA 必须被拦截
        code, rpa_dup_blk = req_json(base, "/api/opening-center/rpa/launch", "POST", {
            "phone_device_id": "dev-ph-05", "legal_person_id": "lp-zyl",
            "entity_type": "individual", "reg_date": today_str,
            "platform_keys": ["douyin"], "execution_mode": "local_adb_rpa",
        }, extra_headers=boss_hdr)
        assert code == 400 and rpa_dup_blk.get("rule_blocked"), f"Same-day same-platform RPA must be blocked: {rpa_dup_blk}"

        # 推进状态：autofill -> waiting_human_face -> running next -> waiting -> completed
        code, adv1 = req_json(base, "/api/opening-center/rpa/advance", "POST", {"run_id": rpa_id}, extra_headers=boss_hdr)
        assert code == 200 and adv1["status"] == "waiting_human_face"
        code, adv2 = req_json(base, "/api/opening-center/rpa/advance", "POST", {"run_id": rpa_id}, extra_headers=boss_hdr)
        assert code == 200 and adv2["status"] == "running_autofill" and adv2["current_idx"] == 1
        code, adv3 = req_json(base, "/api/opening-center/rpa/advance", "POST", {"run_id": rpa_id}, extra_headers=boss_hdr)
        assert code == 200 and adv3["status"] == "waiting_human_face"
        code, adv4 = req_json(base, "/api/opening-center/rpa/advance", "POST", {"run_id": rpa_id}, extra_headers=boss_hdr)
        assert code == 200 and adv4["status"] == "completed"

        # 员工 403 权限隔离 & 总经办隔离
        code, lc_emp_blk = req_json(base, "/api/opening-center/adb/batch-install", "POST", {
            "batch_name": "越权测试", "device_ids": ["dev-ph-05"],
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not trigger ADB batch install: {code} {lc_emp_blk}"
        print("[PASS] Case 29: 开店全生命周期(20款双端APK/小米华为USB授权/ADB离线防Wi-Fi/真机RPA防绕过与日限1号) 全绿通过")

        # ── Case 30: 单台手机双端软件装机统筹台账（15台×20款矩阵 / 批次完成自动标绿 / 缺口精准补装 / USB盘点 / 权限隔离）──
        code, oc30_boot = req_json(base, "/api/bootstrap?role=boss")
        assert code == 200
        lc30 = (oc30_boot["data"].get("opening_center") or {}).get("lifecycle") or {}
        inv30 = lc30.get("device_inventory") or []
        pstats30 = lc30.get("platform_inventory_stats") or []
        sum30 = lc30.get("summary") or {}
        assert len(inv30) == 15, f"Expected 15 mobile phones in device_inventory: {len(inv30)}"
        assert sum30.get("total_phones") == 15
        assert len(pstats30) == 10

        inv_by_id = {d["phone_device_id"]: d for d in inv30}
        # Case 29 完成的 20 包批次应已自动把 dev-ph-05 同步为 20/20 齐备
        assert inv_by_id["dev-ph-05"]["installed_count"] == 20 and inv_by_id["dev-ph-05"]["gap_count"] == 0, inv_by_id["dev-ph-05"]
        assert inv_by_id["dev-ph-01"]["readiness_status"] == "ready" and inv_by_id["dev-ph-01"]["installed_count"] == 20
        assert inv_by_id["dev-ph-04"]["outdated_count"] == 1 and inv_by_id["dev-ph-04"]["missing_count"] == 1 and inv_by_id["dev-ph-04"]["gap_count"] == 2
        assert inv_by_id["dev-ph-15"]["readiness_status"] == "empty" and inv_by_id["dev-ph-15"]["missing_count"] == 20
        assert inv_by_id["dev-ph-13"]["not_required_count"] == 9, inv_by_id["dev-ph-13"]

        # 30a. 单机单槽位状态切换 + USB 离线扫包盘点（禁 Wi-Fi）
        ph08_before = inv_by_id["dev-ph-08"]["installed_count"]
        code, tog1 = req_json(base, "/api/opening-center/device-apk/toggle", "POST", {
            "phone_device_id": "dev-ph-08", "apk_key": "douyin_client", "target_status": "installed",
        }, extra_headers=boss_hdr)
        assert code == 200 and tog1["install_status"] == "installed"
        code, b_t1 = req_json(base, "/api/bootstrap?role=boss")
        ph08_after = {d["phone_device_id"]: d for d in b_t1["data"]["opening_center"]["lifecycle"]["device_inventory"]}["dev-ph-08"]["installed_count"]
        assert ph08_after == ph08_before + 1, f"Expected toggle +1: {ph08_before} -> {ph08_after}"
        code, tog2 = req_json(base, "/api/opening-center/device-apk/toggle", "POST", {
            "phone_device_id": "dev-ph-08", "apk_key": "douyin_client", "target_status": "missing",
        }, extra_headers=boss_hdr)
        assert code == 200 and tog2["install_status"] == "missing"

        code, scan_wifi_blk = req_json(base, "/api/opening-center/device-apk/scan", "POST", {
            "phone_device_id": "dev-ph-08", "via_office_wifi": True,
        }, extra_headers=boss_hdr)
        assert code == 400 and scan_wifi_blk.get("rule_blocked"), f"Scan over Wi-Fi must block: {scan_wifi_blk}"

        code, scan_ok = req_json(base, "/api/opening-center/device-apk/scan", "POST", {
            "phone_device_id": "dev-ph-08", "installed_apk_keys": ["xianyu_client", "douyin_client"],
        }, extra_headers=boss_hdr)
        assert code == 200 and scan_ok["scanned_phones"] == 1 and scan_ok["total_gaps"] == 18, scan_ok

        # 30b. 缺口精准补装：禁 Wi-Fi / 已装齐阻断 / 对 dev-ph-04 生成 2 包补装批单并在完成后自动标绿
        code, gap_wifi_blk = req_json(base, "/api/opening-center/device-apk/fill-gaps", "POST", {
            "phone_device_id": "dev-ph-04", "via_office_wifi": True,
        }, extra_headers=boss_hdr)
        assert code == 400 and gap_wifi_blk.get("rule_blocked")

        code, gap_ready_blk = req_json(base, "/api/opening-center/device-apk/fill-gaps", "POST", {
            "phone_device_id": "dev-ph-01",
        }, extra_headers=boss_hdr)
        assert code == 400 and gap_ready_blk.get("rule_blocked"), f"Already ready phone must block: {gap_ready_blk}"

        code, gap_ok = req_json(base, "/api/opening-center/device-apk/fill-gaps", "POST", {
            "phone_device_id": "dev-ph-04",
        }, extra_headers=boss_hdr)
        assert code == 200 and gap_ok["apk_count"] == 2 and gap_ok["gap_slots"] == 2, gap_ok

        code, gap_done = req_json(base, "/api/opening-center/adb/batch-status", "POST", {
            "batch_id": gap_ok["id"], "status": "completed",
        }, extra_headers=boss_hdr)
        assert code == 200 and gap_done["status"] == "completed" and gap_done["synced_slots"] == 2, gap_done

        code, oc30_final = req_json(base, "/api/bootstrap?role=boss")
        ph04_final = {d["phone_device_id"]: d for d in oc30_final["data"]["opening_center"]["lifecycle"]["device_inventory"]}["dev-ph-04"]
        assert ph04_final["installed_count"] == 20 and ph04_final["gap_count"] == 0 and ph04_final["readiness_status"] == "ready", ph04_final

        # 30c. 员工角色 403 越权拦截
        code, emp_tog_blk = req_json(base, "/api/opening-center/device-apk/toggle", "POST", {
            "phone_device_id": "dev-ph-08", "apk_key": "douyin_client",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not toggle device apk inventory: {code}"
        code, emp_fill_blk = req_json(base, "/api/opening-center/device-apk/fill-gaps", "POST", {
            "phone_device_id": "dev-ph-08",
        }, extra_headers={"X-Ledger-Role": "employee"})
        assert code == 403, f"Employee must not launch gap fill: {code}"
        print("[PASS] Case 30: 单台手机双端软件装机统筹台账(15机×20款矩阵/完成自动标绿/精准缺口补装/USB盘点与隔离) 全绿通过")

        print("\nALL 30 VERIFICATION SUITES PASSED WITH ZERO FAILURES.")
    finally:
        proc.terminate()
        proc.wait(timeout=5)
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
