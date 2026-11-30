#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
多维异常分类分诊引擎（支持千百节点筛选、分页与员工脱敏隔离）
覆盖：店铺账号异常 / 手机卡欠费与合约到期 / 家宽与Ads窗口 / 设备定位公司网与健康 / 开店卡点 / 证照税务年报合规（仅管理端）
"""

from __future__ import annotations
import datetime as dt
import re
import sqlite3
import uuid

ANOMALY_CATEGORY_META = [
    {"key": "shop", "label": "店铺与账号异常", "icon": "🏪", "emp_visible": True},
    {"key": "sim", "label": "手机卡欠费·到期", "icon": "📱", "emp_visible": True},
    {"key": "proxy", "label": "家宽IP·指纹窗", "icon": "🌐", "emp_visible": True},
    {"key": "device", "label": "设备定位·公司网·健康", "icon": "💻", "emp_visible": True},
    {"key": "onboarding", "label": "开店卡点·打回", "icon": "📋", "emp_visible": True},
    {"key": "compliance", "label": "证照·税务·合同", "icon": "📑", "emp_visible": False},
]

ACTION_KIND_LABELS = {
    "recharge_request": "已提报话费充值",
    "rebind_request": "已发起换卡接续",
    "proxy_renew_request": "已催办家宽续期",
    "device_net_fixed": "已核对切回公司网",
    "device_repair_request": "已报修/约灌录指纹",
    "shop_escalate": "已上报店铺异常",
}


def mask_phone(phone: str) -> str:
    s = (phone or "").strip()
    if len(s) >= 7:
        return f"{s[:3]}****{s[-4:]}"
    if len(s) >= 4:
        return f"***{s[-4:]}"
    return "****"


def mask_ip(ip: str) -> str:
    s = (ip or "").strip()
    parts = s.split(".")
    if len(parts) == 4:
        return f"{parts[0]}.{parts[1]}.*.***"
    return "*.*.*.*" if s else ""


_PHONE_RE = re.compile(r"(?<![A-Za-z0-9])(1[3-9]\d{9})(?!\d)")
_IPV4_RE = re.compile(r"\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b")


def _sanitize_for_employee(text: str) -> str:
    s = str(text or "")
    if not s:
        return s
    s = _PHONE_RE.sub(lambda m: mask_phone(m.group(1)), s)
    s = _IPV4_RE.sub(lambda m: mask_ip(m.group(1)), s)
    return s


def _parse_date(s: str | None) -> dt.date | None:
    if not s:
        return None
    try:
        return dt.date.fromisoformat(str(s)[:10])
    except Exception:
        return None


def _ticket_map(conn: sqlite3.Connection) -> dict[str, dict]:
    try:
        rows = conn.execute(
            "SELECT * FROM anomaly_tickets ORDER BY updated_at DESC"
        ).fetchall()
    except sqlite3.OperationalError:
        return {}
    out: dict[str, dict] = {}
    for r in rows:
        d = dict(r)
        if d["anomaly_key"] not in out:
            out[d["anomaly_key"]] = d
    return out


def collect_all_anomalies(
    conn: sqlite3.Connection,
    *,
    viewer_role: str = "boss",
    viewer_staff: str = "",
    today: dt.date | None = None,
    cluster_health: dict | None = None,
    cases_summary: list[dict] | None = None,
) -> list[dict]:
    today = today or dt.date.today()
    cur = conn.cursor()
    cur.row_factory = sqlite3.Row
    is_employee = viewer_role == "employee"
    tickets = _ticket_map(conn)

    # 非管理与开店执行端（总经办、非开店业务主管）严禁看到资产/账号异常明细，守住物理隔离红线
    if viewer_role == "gm_office" or (viewer_role == "supervisor" and viewer_staff not in ("", "周安")):
        return []

    plats = [dict(r) for r in cur.execute("SELECT * FROM platform_accounts WHERE account_status <> 'retired' ORDER BY id").fetchall()]
    proxies = {r["id"]: dict(r) for r in cur.execute("SELECT * FROM proxy_ips").fetchall()}
    sims = {r["id"]: dict(r) for r in cur.execute("SELECT * FROM sim_cards").fetchall()}
    devices = {r["id"]: dict(r) for r in cur.execute("SELECT * FROM physical_devices").fetchall()}
    profiles = {r["id"]: dict(r) for r in cur.execute("SELECT * FROM adspower_profiles").fetchall()}

    # 预计算反查关系（避免 N+1 查询，支持千百节点高效扫描）
    shops_by_sim: dict[str, list[dict]] = {}
    shops_by_proxy: dict[str, list[dict]] = {}
    shops_by_profile: dict[str, list[dict]] = {}
    for p in plats:
        if p.get("bound_sim_id"):
            shops_by_sim.setdefault(p["bound_sim_id"], []).append(p)
        if p.get("proxy_ip_id"):
            shops_by_proxy.setdefault(p["proxy_ip_id"], []).append(p)
        if p.get("adspower_profile_id"):
            shops_by_profile.setdefault(p["adspower_profile_id"], []).append(p)

    win_health_by_prof: dict[str, dict] = {}
    for r in cur.execute("SELECT * FROM adspower_window_health").fetchall():
        d = dict(r)
        win_health_by_prof[d["profile_id"]] = d

    items: list[dict] = []

    def add_item(
        *,
        anomaly_key: str,
        category: str,
        sub_type: str,
        sub_label: str,
        severity: str,
        node_code: str,
        node_label: str,
        assigned_staff: str,
        related_staffs: list[str],
        title: str,
        detail: str,
        linked_summary: str,
        recommended_action: str,
        action_kind: str = "",
        action_label: str = "",
        jump_view: str = "",
        case_id: str = "",
        device_id: str = "",
        proxy_id: str = "",
        sim_id: str = "",
    ) -> None:
        tk = tickets.get(anomaly_key)
        all_staff = [s for s in ([assigned_staff] + list(related_staffs)) if s]
        is_mine = bool(viewer_staff and viewer_staff in all_staff) if is_employee else True
        if severity == "red":
            prio = "P0 · 立即处理"
        elif severity == "yellow":
            prio = "P1 · 提前预警"
        else:
            prio = "正常"
        items.append({
            "id": anomaly_key,
            "anomaly_key": anomaly_key,
            "category": category,
            "sub_type": sub_type,
            "sub_label": sub_label,
            "severity": severity,
            "priority_label": prio,
            "node_code": node_code,
            "node_label": node_label,
            "assigned_staff": assigned_staff or "待指派",
            "scope": "mine" if is_mine else "team",
            "title": _sanitize_for_employee(title) if is_employee else title,
            "detail": _sanitize_for_employee(detail) if is_employee else detail,
            "linked_summary": _sanitize_for_employee(linked_summary) if is_employee else linked_summary,
            "recommended_action": recommended_action,
            "action_kind": action_kind,
            "action_label": action_label,
            "jump_view": jump_view,
            "case_id": case_id,
            "device_id": device_id,
            "proxy_id": proxy_id if not is_employee else "",
            "sim_id": sim_id if not is_employee else "",
            "desensitized": is_employee,
            "ticket_status": tk["status"] if tk else "open",
            "ticket_action": tk["action_kind"] if tk else "",
            "ticket_action_label": ACTION_KIND_LABELS.get(tk["action_kind"], tk["action_kind"]) if tk else "",
            "ticket_by": tk["reported_by"] if tk else "",
            "ticket_note": tk["note"] if tk else "",
            "ticket_at": tk["updated_at"] if tk else "",
        })

    # -------------------- 1. 手机卡欠费 / 低余额 / 第三方合约到期 / 员工个人卡 --------------------
    for sim_id, s in sims.items():
        linked_ps = shops_by_sim.get(sim_id, [])
        staff_hits = [s.get("custodian_staff", "")] + [p.get("operator_staff", "") for p in linked_ps]
        shown_phone = mask_phone(s["phone_number"]) if is_employee else s["phone_number"]
        shop_hint = "、".join([f"{p['account_code']}" for p in linked_ps[:4]]) or "主绑税局/企支或储备槽"
        if len(linked_ps) > 4:
            shop_hint += f" 等{len(linked_ps)}个业务号"

        bal_yuan = float(s.get("balance_fen") or 0) / 100.0
        rent_yuan = float(s.get("monthly_rent_fen") or 0) / 100.0
        thresh_yuan = float(s.get("low_balance_threshold_fen") or 5000) / 100.0
        is_indep = s.get("billing_mode") == "independent"
        is_low_bal = (s.get("sim_status") == "low_balance") or (is_indep and (s.get("balance_fen") or 0) < max(s.get("low_balance_threshold_fen") or 0, s.get("monthly_rent_fen") or 0))
        if is_low_bal:
            add_item(
                anomaly_key=f"sim_low_bal:{sim_id}",
                category="sim",
                sub_type="sim_low_balance",
                sub_label="话费低余额 / 欠费风险",
                severity="red",
                node_code=sim_id.upper(),
                node_label=f"{s['carrier']} · {shown_phone}",
                assigned_staff=s.get("custodian_staff") or "周安",
                related_staffs=staff_hits,
                title=f"【手机卡话费预警】{shown_phone}（{s['carrier']}）余 ¥{bal_yuan:.2f}（月租 ¥{rent_yuan:.0f} / 预警线 ¥{thresh_yuan:.0f}）",
                detail=f"计费：{ '独立余额扣费' if is_indep else '共享主卡池' } · 保管人：{s.get('custodian_staff') or '-'} · 到期欠费将导致验证码收不到或店铺掉线",
                linked_summary=f"关联账号：{shop_hint}",
                recommended_action="点击右侧「提报充值」生成待充值回执，由主管/财务走 OA 充值审批",
                action_kind="recharge_request",
                action_label="💳 提报充值申请",
                jump_view="sims",
                sim_id=sim_id,
            )

        c_end = _parse_date(s.get("contract_end_date"))
        days_left = (c_end - today).days if c_end else 999
        if s.get("sim_status") == "contract_expiring" or (s.get("is_external") and c_end and days_left <= int(s.get("rebind_lead_days") or 30)):
            sev = "red" if days_left <= 15 else "yellow"
            add_item(
                anomaly_key=f"sim_exp:{sim_id}",
                category="sim",
                sub_type="sim_contract_expiring",
                sub_label="第三方授权卡到期换绑",
                severity=sev,
                node_code=sim_id.upper(),
                node_label=f"{s['carrier']} · {shown_phone}",
                assigned_staff=s.get("custodian_staff") or "周安",
                related_staffs=staff_hits,
                title=f"【授权合约卡临期】{shown_phone} 将于 {s['contract_end_date']} 到期（剩 {days_left} 天）",
                detail=f"性质：第三方授权合约卡（{s.get('external_vendor') or '协办方'}）· 保管人：{s.get('custodian_staff') or '-'} · 到期须原子换绑防账号失联",
                linked_summary=f"受影响账号：{shop_hint}",
                recommended_action="提前申领新客户卡或新授权卡并执行一键换绑",
                action_kind="rebind_request",
                action_label="🔄 发起换绑工单",
                jump_view="sims",
                sim_id=sim_id,
            )

        if s.get("card_category") == "employee_personal":
            add_item(
                anomaly_key=f"sim_emp_personal:{sim_id}",
                category="sim",
                sub_type="sim_emp_personal",
                sub_label="员工实名卡高危待换",
                severity="red",
                node_code=sim_id.upper(),
                node_label=f"{s['carrier']} · {shown_phone}",
                assigned_staff=s.get("custodian_staff") or "周安",
                related_staffs=staff_hits,
                title=f"【高危卡属性】{shown_phone} 为员工实名卡，离职可挂失补卡，必须换绑",
                detail="红线规定：业务号/支付宝不得长期绑定员工个人身份证名下手机号",
                linked_summary=f"受影响账号：{shop_hint}",
                recommended_action="立即发起换绑工单更换为客户实名卡或第三方授权卡",
                action_kind="rebind_request",
                action_label="🔄 发起换绑工单",
                jump_view="sims",
                sim_id=sim_id,
            )

    # -------------------- 2. 家宽代理 IP & AdsPower 指纹窗 --------------------
    for px_id, px in proxies.items():
        exp_d = _parse_date(px.get("expires_at"))
        d_left = (exp_d - today).days if exp_d else 999
        linked_ps = shops_by_proxy.get(px_id, [])
        staff_hits = [p.get("operator_staff", "") for p in linked_ps]
        primary_staff = staff_hits[0] if staff_hits else "周安"
        shown_ip = mask_ip(px.get("exit_ip") or "") if is_employee else (px.get("exit_ip") or "")
        shop_hint = "、".join([f"{p['account_code']}" for p in linked_ps[:4]]) or "暂未绑店"
        if len(linked_ps) > 4:
            shop_hint += f" 等{len(linked_ps)}个"

        if px.get("connectivity_status") != "online" or d_left < 0:
            add_item(
                anomaly_key=f"proxy_expired:{px_id}",
                category="proxy",
                sub_type="proxy_expired",
                sub_label="家宽已过期断网熔断",
                severity="red",
                node_code=px["proxy_code"],
                node_label=f"{px['proxy_code']} ({shown_ip})",
                assigned_staff=primary_staff,
                related_staffs=staff_hits,
                title=f"【家宽已过期停摆】{px['proxy_code']} ({shown_ip}) 过期 {abs(d_left)} 天，关联窗口已锁防直连",
                detail=f"节点地域：{px.get('isp_region') or '-'} · 严禁删除正在使用的家宽或强行直连登录",
                linked_summary=f"挂载店铺：{shop_hint}",
                recommended_action="先暂停操作关联店铺，催办续期恢复后再开窗",
                action_kind="proxy_renew_request",
                action_label="🌐 申请家宽续期",
                jump_view="network_ads",
                proxy_id=px_id,
            )
        elif d_left <= 7:
            add_item(
                anomaly_key=f"proxy_expiring:{px_id}",
                category="proxy",
                sub_type="proxy_expiring",
                sub_label="家宽7日内临期",
                severity="yellow",
                node_code=px["proxy_code"],
                node_label=f"{px['proxy_code']} ({shown_ip})",
                assigned_staff=primary_staff,
                related_staffs=staff_hits,
                title=f"【家宽即将到期】{px['proxy_code']} ({shown_ip}) 将于 {px['expires_at']} 到期（剩 {d_left} 天）",
                detail=f"节点地域：{px.get('isp_region') or '-'} · 请提前续期避免工作时间突然断网",
                linked_summary=f"挂载店铺：{shop_hint}",
                recommended_action="提报家宽续期提醒给主管/行政",
                action_kind="proxy_renew_request",
                action_label="🌐 提醒提前续期",
                jump_view="network_ads",
                proxy_id=px_id,
            )

    for prof_id, wh in win_health_by_prof.items():
        if wh.get("health_grade") == "healthy" and wh.get("exit_ip_check") == "matched":
            continue
        prof = profiles.get(prof_id) or {}
        linked_ps = shops_by_profile.get(prof_id, [])
        staff_hits = [p.get("operator_staff", "") for p in linked_ps]
        primary_staff = staff_hits[0] if staff_hits else "周安"
        shop_hint = "、".join([f"{p['account_code']}" for p in linked_ps[:4]]) or (prof.get("window_name") or prof_id)
        sev = "red" if (wh.get("health_grade") == "critical" or wh.get("exit_ip_check") != "matched") else "yellow"
        add_item(
            anomaly_key=f"ads_win:{prof_id}",
            category="proxy",
            sub_type="ads_window_blocked",
            sub_label="指纹窗出口/缓存异常",
            severity=sev,
            node_code=prof.get("profile_code") or prof_id,
            node_label=f"{prof.get('profile_code') or prof_id} · {prof.get('window_name') or ''}",
            assigned_staff=primary_staff,
            related_staffs=staff_hits,
            title=f"【指纹窗巡检异常】{prof.get('profile_code') or prof_id}（{wh.get('exit_ip_check')} · {wh.get('health_grade')}）",
            detail=wh.get("health_note") or "出口 IP 校验或内存/Cookie 同步异常，请核查后再操作",
            linked_summary=f"窗内账号：{shop_hint}",
            recommended_action="若提示家宽过期先催办续期；若内存过高联系主管清缓存降载",
            action_kind="proxy_renew_request" if wh.get("exit_ip_check") != "matched" else "device_repair_request",
            action_label="🌐 提报处理",
            jump_view="ads_device_health",
        )

    # -------------------- 3. 店铺与平台账号自身异常（受限 / 建店中 / 依赖卡网异常影响） --------------------
    for p in plats:
        px = proxies.get(p.get("proxy_ip_id") or "")
        sm = sims.get(p.get("bound_sim_id") or "")
        wh = win_health_by_prof.get(p.get("adspower_profile_id") or "")
        op_staff = p.get("operator_staff") or "周安"
        shown_login = p.get("platform_login_id") or ""
        if is_employee and "@" in shown_login:
            u, dom = shown_login.split("@", 1)
            shown_login = f"{u[:2]}***@{dom}"
        elif is_employee and len(shown_login) >= 7 and shown_login.isdigit():
            shown_login = mask_phone(shown_login)

        px_exp_days = (_parse_date(px["expires_at"]) - today).days if (px and _parse_date(px.get("expires_at"))) else 999
        px_bad = bool(px and (px.get("connectivity_status") != "online" or px_exp_days < 0))
        sm_bad = bool(sm and sm.get("sim_status") in ("low_balance", "contract_expiring"))
        wh_bad = bool(wh and (wh.get("health_grade") == "critical" or wh.get("exit_ip_check") != "matched"))

        if p.get("account_status") in ("restricted", "suspended"):
            add_item(
                anomaly_key=f"shop_restricted:{p['id']}",
                category="shop",
                sub_type="account_restricted",
                sub_label="店铺受限 / 暂停销售",
                severity="red",
                node_code=p["account_code"],
                node_label=f"{p['account_code']} · {p['display_name']}",
                assigned_staff=op_staff,
                related_staffs=[],
                title=f"【店铺异常停摆】{p['account_code']}「{p['display_name']}」当前状态 {p['account_status']}",
                detail=p.get("notes") or "账号当前处于平台限制或环境断网熔断态，禁止违规登录",
                linked_summary=f"负责人：{op_staff} · 代理：{px['proxy_code'] if px else '未绑'} · 号卡：{mask_phone(sm['phone_number']) if (sm and is_employee) else (sm['phone_number'] if sm else '未绑')}",
                recommended_action="排查关联家宽、手机卡及申诉工单，先上报异常再恢复经营",
                action_kind="shop_escalate",
                action_label="🚨 上报异常处理",
                jump_view="platforms",
            )
        elif p.get("account_status") == "warming":
            add_item(
                anomaly_key=f"shop_warming:{p['id']}",
                category="shop",
                sub_type="account_warming",
                sub_label="建店中 / 养号待上架",
                severity="yellow",
                node_code=p["account_code"],
                node_label=f"{p['account_code']} · {p['display_name']}",
                assigned_staff=op_staff,
                related_staffs=[],
                title=f"【新店建设中】{p['account_code']}「{p['display_name']}」尚未正式在售（warming）",
                detail=p.get("notes") or "请按手把手教程推进未完成步骤，过闸后方可上线",
                linked_summary=f"负责人：{op_staff} · 登录标识：{shown_login}",
                recommended_action="进入 01 今日手把手开店继续推进当前待办步骤",
                action_kind="",
                action_label="👉 去推进开店",
                jump_view="emp_tasks" if is_employee else "onboarding_hub",
            )
        elif px_bad or wh_bad or sm_bad:
            causes = []
            if px_bad and px:
                causes.append(f"家宽 {px['proxy_code']} 已断网过期")
            if wh_bad and wh:
                causes.append(f"指纹窗 {wh.get('exit_ip_check')} 风险")
            if sm_bad and sm:
                causes.append(f"手机卡 {mask_phone(sm['phone_number']) if is_employee else sm['phone_number']} ({sm.get('sim_status')})")
            sub_kind = "shop_sim_risk" if sm_bad and not px_bad else "shop_proxy_risk"
            add_item(
                anomaly_key=f"shop_dep_risk:{p['id']}",
                category="shop",
                sub_type=sub_kind,
                sub_label="受手机卡欠费/临期波及" if sub_kind == "shop_sim_risk" else "受家宽/指纹窗异常波及",
                severity="red" if (px_bad or wh_bad or (sm and sm.get("sim_status") == "low_balance")) else "yellow",
                node_code=p["account_code"],
                node_label=f"{p['account_code']} · {p['display_name']}",
                assigned_staff=op_staff,
                related_staffs=[],
                title=f"【店铺关联故障预警】{p['account_code']}「{p['display_name']}」受下层依赖异常影响",
                detail="故障链路：" + "；".join(causes),
                linked_summary=f"负责人：{op_staff} · 平台：{p['platform']}",
                recommended_action="暂停高风险操作并按对应卡/网工单提报修复",
                action_kind="shop_escalate",
                action_label="🚨 确认停用待修",
                jump_view="platforms",
            )

    # -------------------- 4. 设备定位 × 公司受控网 × 电池温控 × Mac Pro 负载 --------------------
    ch_devs = (cluster_health or {}).get("mobile_devices") or []
    for d in ch_devs:
        if not isinstance(d, dict):
            continue
        dev_code = d.get("device_code") or ""
        staff = d.get("custodian_staff") or "周安"
        loc_code = d.get("loc_net_compliance_code") or ""
        loc_lvl = d.get("loc_net_compliance_level") or ""
        if loc_lvl == "red":
            is_no_net = loc_code == "violation_office_no_corp_net"
            add_item(
                anomaly_key=f"dev_locnet:{d.get('device_id') or dev_code}",
                category="device",
                sub_type="loc_in_company_no_corp_net" if is_no_net else "loc_outside_unapproved",
                sub_label="在司未连公司网" if is_no_net else "未报备离司定位",
                severity="red",
                node_code=dev_code,
                node_label=f"{dev_code} · 保管人 {staff}",
                assigned_staff=staff,
                related_staffs=[],
                title=f"【受控网违规】{dev_code}（{ '人在公司未连公司受控Wi-Fi' if is_no_net else '正常坐班日无OA居家单且离司' }）",
                detail=d.get("compliance_note") or "按《公司设备使用协议》，在司办公必连公司受控网，居家必走OA审批+VPN",
                linked_summary=f"当前网络：{d.get('connected_ssid_or_nic') or '-'} · 位置：{d.get('geo_location_label') or '-'}",
                recommended_action="立即切回 PanAsia-Corp-5G 公司受控网并点确认，或联系行政补批居家+VPN",
                action_kind="device_net_fixed",
                action_label="📶 确认已重连公司网",
                jump_view="ads_device_health",
                device_id=str(d.get("device_id") or ""),
            )
        if d.get("device_kind") != "adspower_pc_host":
            b_pct = d.get("battery_health_pct")
            b_temp = d.get("battery_temp_c")
            if (b_pct is not None and b_pct < 80) or (b_temp is not None and b_temp >= 39):
                add_item(
                    anomaly_key=f"dev_bat:{d.get('device_id') or dev_code}",
                    category="device",
                    sub_type="mobile_battery_temp",
                    sub_label="真机电池鼓包/高温",
                    severity="red",
                    node_code=dev_code,
                    node_label=f"{dev_code} · {staff}",
                    assigned_staff=staff,
                    related_staffs=[],
                    title=f"【真机温控/电池高危】{dev_code} 电池健康 {b_pct}% · 温度 {b_temp}℃",
                    detail="7×24h 长期插电导致过热老化/鼓包风险，需更换电池并检查散热",
                    linked_summary=f"保管人：{staff} · 工位：{d.get('workstation_loc') or '-'}",
                    recommended_action="提报 IT/仓管安排备机迁移并更换电池",
                    action_kind="device_repair_request",
                    action_label="🔧 报修电池散热",
                    jump_view="ads_device_health",
                    device_id=str(d.get("device_id") or ""),
                )
            if d.get("adb_fingerprint_status") and d.get("adb_fingerprint_status") != "verified_locked":
                add_item(
                    anomaly_key=f"dev_adb:{d.get('device_id') or dev_code}",
                    category="device",
                    sub_type="mobile_adb_pending",
                    sub_label="ADB设备指纹待灌录",
                    severity="yellow",
                    node_code=dev_code,
                    node_label=f"{dev_code} · {staff}",
                    assigned_staff=staff,
                    related_staffs=[],
                    title=f"【待灌录设备指纹】{dev_code} ADB 指纹状态 {d.get('adb_fingerprint_status')}",
                    detail="开新店或重装前须联系技术支持完成自研设备指纹 ADB 灌录",
                    linked_summary=f"保管人：{staff}",
                    recommended_action="暂停在这部真机登录新店，预约技术支持 ADB 灌录锁定",
                    action_kind="device_repair_request",
                    action_label="🔧 预约ADB灌录",
                    jump_view="ads_device_health",
                    device_id=str(d.get("device_id") or ""),
                )

    for mh in (cluster_health or {}).get("mac_hosts") or []:
        mcode = mh.get("host_code") or mh.get("device_id")
        mstaff = mh.get("custodian_staff") or "周安"
        if mh.get("loc_net_compliance_level") == "red":
            m_loc_code = mh.get("loc_net_compliance_code") or ""
            is_no_net = m_loc_code == "violation_office_no_corp_net"
            add_item(
                anomaly_key=f"dev_locnet:{mh.get('device_id') or mcode}",
                category="device",
                sub_type="loc_in_company_no_corp_net" if is_no_net else "loc_outside_unapproved",
                sub_label="在司未连公司网" if is_no_net else "未报备离司定位",
                severity="red",
                node_code=mcode,
                node_label=f"{mcode} · 管理员 {mstaff}",
                assigned_staff=mstaff,
                related_staffs=[],
                title=f"【工作站受控网违规】{mcode}（{mh.get('loc_net_compliance_label') or '未按规定接入公司网'}）",
                detail="按《公司设备使用协议》，在司工作站必须连接公司受控有线/无线网络",
                linked_summary=f"当前网络：{mh.get('connected_ssid_or_nic') or '-'} · 位置：{mh.get('geo_location_label') or '-'}",
                recommended_action="核查工作站公司受控网线/Wi-Fi接入并点确认",
                action_kind="device_net_fixed",
                action_label="📶 确认已接入公司网",
                jump_view="ads_device_health",
                device_id=str(mh.get("device_id") or ""),
            )
        eff_grade = mh.get("effective_health_grade") or mh.get("health_grade") or "healthy"
        if eff_grade == "healthy" and mh.get("local_api_status") == "online":
            continue
        sev = "red" if eff_grade == "critical" else "yellow"
        add_item(
            anomaly_key=f"mac_host:{mh.get('device_id') or mcode}",
            category="device",
            sub_type="mac_cluster_load",
            sub_label="Mac Pro 内存/温度/API",
            severity=sev,
            node_code=mcode,
            node_label=f"{mcode} ({mh.get('occupied_slots', 0)}/50槽)",
            assigned_staff=mstaff,
            related_staffs=[],
            title=f"【工作站健康告警】{mcode} 内存 {mh.get('ram_used_gb')}GB/64GB · 芯片 {mh.get('soc_temp_c')}℃ · API={mh.get('local_api_status')}",
            detail="内存逼近高压易掉线，或 Local API 待唤醒；需无损清缓存降载",
            linked_summary=f"宿主机管理员：{mstaff} · 在窗 {mh.get('open_windows_now', 0)}",
            recommended_action="反馈开店主管周安进入『07 Ads·设备健康·定位网』一键清缓存降温或唤醒API",
            action_kind="device_repair_request",
            action_label="🔧 反馈降载/唤醒",
            jump_view="ads_device_health",
        )

    # -------------------- 5. 开店卡点 / 打回 / 跨轨锁 / 待审核 --------------------
    for c in (cases_summary or []):
        staff = c.get("assigned_staff") or "陈晓雯"
        if c.get("has_rejected"):
            add_item(
                anomaly_key=f"onb_rej:{c['id']}",
                category="onboarding",
                sub_type="step_rejected",
                sub_label="步骤材料被打回",
                severity="red",
                node_code=c.get("current_step_code") or c["id"],
                node_label=c["case_title"],
                assigned_staff=staff,
                related_staffs=[],
                title=f"【材料被打回重交】{c['case_title']} 卡在 {c.get('current_step_code')}「{c.get('current_step_title')}」",
                detail="主管驳回原因已在步骤历史保留，请对照视频示范补齐真实凭证后重新提交",
                linked_summary=f"负责人：{staff} · 进度 {c.get('done_steps', 0)}/{c.get('total_steps', 0)}",
                recommended_action="打开手把手步骤向导重传凭证材料",
                action_kind="",
                action_label="👉 去重交材料",
                jump_view="emp_tasks",
                case_id=c["id"],
            )
        elif c.get("cross_blocked_msg"):
            add_item(
                anomaly_key=f"onb_lock:{c['id']}",
                category="onboarding",
                sub_type="cross_gate_locked",
                sub_label="企支↔闲鱼跨轨锁死",
                severity="red",
                node_code=c.get("current_step_code") or c["id"],
                node_label=c["case_title"],
                assigned_staff=staff,
                related_staffs=[],
                title=f"【跨轨门禁锁死】{c['case_title']} 停在 {c.get('current_step_code')}（等关联企支解锁）",
                detail=c["cross_blocked_msg"],
                linked_summary=f"负责人：{staff} · 进度 {c.get('done_steps', 0)}/{c.get('total_steps', 0)}",
                recommended_action="点击跳转先完成关联企业支付宝前置节点",
                action_kind="",
                action_label="🔗 去解关联企支",
                jump_view="emp_tasks",
                case_id=c.get("linked_alipay_case_id") or c["id"],
            )
        elif c.get("has_pending_review"):
            add_item(
                anomaly_key=f"onb_rev:{c['id']}",
                category="onboarding",
                sub_type="pending_review",
                sub_label="待主管审核放行",
                severity="yellow",
                node_code=c.get("current_step_code") or c["id"],
                node_label=c["case_title"],
                assigned_staff=staff if is_employee else "周安",
                related_staffs=[staff],
                title=f"【等待审核放行】{c['case_title']} 节点 {c.get('current_step_code')} 已提交",
                detail="审核通过后立即解锁下一步及关联店铺门槛",
                linked_summary=f"提交人：{staff}",
                recommended_action="等待主管周安审核或提醒主管放行",
                action_kind="",
                action_label="👁 查看审核进度",
                jump_view="emp_tasks" if is_employee else "sup_reviews",
                case_id=c["id"],
            )

    # -------------------- 6. 证照/税务/年报/合同（仅老板与开店主管可见，员工端绝不暴露） --------------------
    if not is_employee:
        for tr in cur.execute(
            """SELECT t.*, b.entity_code, b.entity_name
               FROM tax_registrations t JOIN business_entities b ON b.id = t.business_entity_id"""
        ).fetchall():
            d = dict(tr)
            lim = float(d.get("quarter_exempt_limit_fen") or 30000000)
            sold = float(d.get("quarter_sales_fen") or 0)
            pct = (sold / lim) if lim > 0 else 0
            if pct >= 0.8:
                add_item(
                    anomaly_key=f"comp_tax:{d['id']}",
                    category="compliance",
                    sub_type="tax_threshold_warn",
                    sub_label="按季30万法定阈值提醒",
                    severity="yellow",
                    node_code=d["entity_code"],
                    node_label=d["entity_name"],
                    assigned_staff="周安",
                    related_staffs=[],
                    title=f"【法定申报阈值提醒】{d['entity_name']} 本季营收已达 {pct:.0%}（¥{sold/100:,.0f}）",
                    detail="请提前通知该签约委托客户及其代账会计按规定准备申报或评估转一般纳税人（严禁跨主体拆单）",
                    linked_summary=f"税局：{d.get('tax_bureau_name') or '-'}",
                    recommended_action="核对独立主体的财务开票与纳税申报计划",
                    action_kind="",
                    action_label="📑 看委托主体页",
                    jump_view="entities",
                )
        for ar in cur.execute(
            """SELECT a.*, b.entity_code, b.entity_name
               FROM annual_reports a JOIN business_entities b ON b.id = a.business_entity_id"""
        ).fetchall():
            d = dict(ar)
            if d.get("report_status") != "publicized":
                add_item(
                    anomaly_key=f"comp_annual:{d['id']}",
                    category="compliance",
                    sub_type="annual_report_due",
                    sub_label="工商年报待公示",
                    severity="red" if d.get("report_status") == "overdue" else "yellow",
                    node_code=d["entity_code"],
                    node_label=d["entity_name"],
                    assigned_staff="周安",
                    related_staffs=[],
                    title=f"【工商年报待公示】{d['entity_name']}（{d.get('report_year')}年度：{d.get('report_status')}）",
                    detail="每年1月1日–6月30日必须协助委托客户完成公示，漏报将被列入经营异常名录",
                    linked_summary=f"联络员：{d.get('liaison_name') or '-'}",
                    recommended_action="安排工商年报申报并记录公示回执号",
                    action_kind="",
                    action_label="📑 看年报档案",
                    jump_view="entities",
                )

    sev_rank = {"red": 0, "yellow": 1, "green": 2}
    items.sort(key=lambda x: (sev_rank.get(x["severity"], 9), 0 if x["scope"] == "mine" else 1, x["category"], x["node_code"]))
    return items


def build_classified_anomalies_payload(
    conn: sqlite3.Connection,
    *,
    viewer_role: str = "boss",
    viewer_staff: str = "",
    today: dt.date | None = None,
    cluster_health: dict | None = None,
    cases_summary: list[dict] | None = None,
    category: str = "all",
    sub_type: str = "all",
    severity: str = "all",
    scope: str = "all",
    ticket_state: str = "all",
    q: str = "",
    page: int = 1,
    page_size: int = 200,
) -> dict:
    all_items = collect_all_anomalies(
        conn,
        viewer_role=viewer_role,
        viewer_staff=viewer_staff,
        today=today,
        cluster_health=cluster_health,
        cases_summary=cases_summary,
    )
    is_emp = viewer_role == "employee"
    cats_out = []
    for meta in ANOMALY_CATEGORY_META:
        if is_emp and not meta["emp_visible"]:
            continue
        k = meta["key"]
        cat_items = [x for x in all_items if x["category"] == k]
        sub_counts: dict[str, dict] = {}
        for it in cat_items:
            st = it["sub_type"]
            if st not in sub_counts:
                sub_counts[st] = {"key": st, "label": it["sub_label"], "count": 0, "red": 0}
            sub_counts[st]["count"] += 1
            if it["severity"] == "red":
                sub_counts[st]["red"] += 1
        cats_out.append({
            "key": k,
            "label": meta["label"],
            "icon": meta["icon"],
            "total": len(cat_items),
            "red": sum(1 for x in cat_items if x["severity"] == "red"),
            "yellow": sum(1 for x in cat_items if x["severity"] == "yellow"),
            "mine_total": sum(1 for x in cat_items if x["scope"] == "mine"),
            "mine_red": sum(1 for x in cat_items if x["scope"] == "mine" and x["severity"] == "red"),
            "sub_types": list(sub_counts.values()),
        })

    filtered = all_items
    if category and category != "all":
        filtered = [x for x in filtered if x["category"] == category]
    if sub_type and sub_type != "all":
        filtered = [x for x in filtered if x["sub_type"] == sub_type]
    if severity and severity != "all":
        filtered = [x for x in filtered if x["severity"] == severity]
    if scope == "mine":
        filtered = [x for x in filtered if x["scope"] == "mine"]
    if ticket_state == "open":
        filtered = [x for x in filtered if x["ticket_status"] == "open"]
    elif ticket_state == "submitted":
        filtered = [x for x in filtered if x["ticket_status"] != "open"]
    kw = (q or "").strip().lower()
    if kw:
        filtered = [
            x for x in filtered
            if kw in " ".join([
                x["node_code"], x["node_label"], x["title"], x["detail"],
                x["linked_summary"], x["assigned_staff"], x["sub_label"],
            ]).lower()
        ]

    p_size = max(1, min(int(page_size or 20), 200))
    total_filtered = len(filtered)
    total_pages = max(1, (total_filtered + p_size - 1) // p_size)
    cur_page = max(1, min(int(page or 1), total_pages))
    start = (cur_page - 1) * p_size
    page_items = filtered[start:start + p_size]

    return {
        "summary": {
            "total": len(all_items),
            "red": sum(1 for x in all_items if x["severity"] == "red"),
            "yellow": sum(1 for x in all_items if x["severity"] == "yellow"),
            "mine_total": sum(1 for x in all_items if x["scope"] == "mine"),
            "mine_red": sum(1 for x in all_items if x["scope"] == "mine" and x["severity"] == "red"),
            "submitted_count": sum(1 for x in all_items if x["ticket_status"] != "open"),
            "by_category": cats_out,
        },
        "total_filtered": total_filtered,
        "page": cur_page,
        "page_size": p_size,
        "total_pages": total_pages,
        "items": page_items,
    }


def upsert_anomaly_ticket(
    conn: sqlite3.Connection,
    *,
    anomaly_key: str,
    category: str,
    sub_type: str,
    node_code: str,
    action_kind: str,
    reported_by: str,
    note: str = "",
) -> dict:
    now_s = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    existing = conn.execute(
        "SELECT id FROM anomaly_tickets WHERE anomaly_key = ?", (anomaly_key,)
    ).fetchone()
    if existing:
        tid = existing[0]
        conn.execute(
            """UPDATE anomaly_tickets
               SET category=?, sub_type=?, node_code=?, action_kind=?, reported_by=?, note=?, status='submitted', updated_at=?
               WHERE id=?""",
            (category, sub_type, node_code, action_kind, reported_by, note, now_s, tid),
        )
    else:
        tid = f"atk-{uuid.uuid4().hex[:10]}"
        conn.execute(
            """INSERT INTO anomaly_tickets
               (id, anomaly_key, category, sub_type, node_code, action_kind, reported_by, note, status, created_at, updated_at)
               VALUES (?,?,?,?,?,?,?,?, 'submitted', ?, ?)""",
            (tid, anomaly_key, category, sub_type, node_code, action_kind, reported_by, note, now_s, now_s),
        )
    conn.commit()
    row = dict(conn.execute("SELECT * FROM anomaly_tickets WHERE id = ?", (tid,)).fetchone())
    row["action_label"] = ACTION_KIND_LABELS.get(action_kind, action_kind)
    return row
