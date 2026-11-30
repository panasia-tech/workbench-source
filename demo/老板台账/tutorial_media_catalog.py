#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
员工手把手开店教学视频目录与步骤精准映射（基于本地已生成的 Claude 1080p 教程全集）
严禁包含涉税务击穿合规红线禁用词；提供安全白名单文件名映射与步骤->视频推荐。
"""

from __future__ import annotations
import json
import os
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FALLBACK_MEDIA_DIR = Path("/Users/user/Documents/ChatGPT/行政管理/outputs/老板全量台账-桌面版-20261114/media/shop_tutorial")
NODE_TUTORIAL_FALLBACK_DIR = Path("/Users/user/Documents/ChatGPT/行政管理/outputs/老板全量台账-桌面版-20261114/media/node_tutorials")
NODE_ENG_OUTPUT_ROOT = Path("/Users/user/Documents/ChatGPT/行政管理/outputs/老板全量台账-独立节点教程工程-V3.3-20261124/nodes")
_NODE_FILE_RE = re.compile(r"^(QTIP-\d{2}|PAGE-[A-Z0-9-]+|STEP-[A-Z0-9]+)\.(mp4|wav|srt|jpg)$")


def load_node_tutorials_manifest() -> dict:
    p = BASE_DIR / "node_tutorials_manifest.json"
    if not p.is_file():
        return {"nodes": []}
    return json.loads(p.read_text("utf-8"))


NODE_MANIFEST = load_node_tutorials_manifest()
NODE_BY_ID: dict[str, dict] = {n["id"]: n for n in NODE_MANIFEST.get("nodes", [])}
NODE_BY_STEP: dict[str, dict] = {n["step_code"]: n for n in NODE_MANIFEST.get("nodes", []) if n.get("step_code")}


def find_node_tutorial_dir() -> Path | None:
    env_dir = os.environ.get("LEDGER_NODE_TUTORIAL_DIR", "").strip()
    for d in [Path(env_dir)] if env_dir else []:
        if d.is_dir():
            return d
    for d in (BASE_DIR / "media" / "node_tutorials", NODE_TUTORIAL_FALLBACK_DIR):
        if d.is_dir():
            return d
    return None


def resolve_node_tutorial_file(filename: str) -> Path | None:
    m = _NODE_FILE_RE.match((filename or "").strip())
    if not m:
        return None
    node_id = m.group(1)
    mdir = find_node_tutorial_dir()
    if mdir:
        cand = (mdir / filename).resolve()
        if str(cand).startswith(str(mdir.resolve())) and cand.is_file() and cand.stat().st_size > 10:
            return cand
    eng_cand = (NODE_ENG_OUTPUT_ROOT / node_id / "output" / filename).resolve()
    if eng_cand.is_file() and eng_cand.stat().st_size > 10:
        return eng_cand
    return None

FULL_VIDEO_CHAPTERS: list[dict] = [
    {"slug": "ch01.mp4", "label": "00:00 开场：全局与分工", "start_sec": 0, "duration": "00:50"},
    {"slug": "ch02.mp4", "label": "00:49 ① 委托客户建档", "start_sec": 49, "duration": "00:56"},
    {"slug": "ch03.mp4", "label": "01:45 ② 营业执照核验", "start_sec": 105, "duration": "01:10"},
    {"slug": "ch04.mp4", "label": "02:55 ③ 店铺清单与槽位", "start_sec": 175, "duration": "00:30"},
    {"slug": "ch05.mp4", "label": "03:25 ④ 手机卡与一证五号", "start_sec": 205, "duration": "01:07"},
    {
        "slug": "ch06.mp4",
        "label": "04:32 ⑤ 家宽与出口IP（含口径勘误）",
        "start_sec": 272,
        "duration": "00:43",
        "correction_notice": "【口径已更新 · 务必看这里】旧片 00:14~00:42 所说「每本执照1根宽带给3家闲鱼店共用」已废止！现行唯一铁律：1 条家宽返代 IP = 只绑定 1 个 AdsPower 浏览器窗口（1:1 独占）；该窗口内可开淘宝、小红书、闲鱼、微信小店、抖音等不同平台各 1 家店，严禁 2 个窗口共用 1 条家宽，严禁同平台多店共 IP！",
    },
    {
        "slug": "ch07.mp4",
        "label": "05:15 ⑥ 独立环境 AdsPower（含口径勘误）",
        "start_sec": 315,
        "duration": "01:02",
        "correction_notice": "【口径已更新 · 务必看这里】旧片 00:05 按单闲鱼口径讲「1 家店 1 个环境」。现行规则：1 个 AdsPower 浏览器窗口 = 独占 1 条家宽返代 IP；该窗口内可同时经营淘宝、小红书、闲鱼、微信小店等不同平台各 1 家店（跨平台不冲突），但绝不能用 2 个窗口共同一条宽带，更不能同窗/同IP挂 2~3 家同平台店！",
    },
    {"slug": "ch08.mp4", "label": "06:17 ⑦ 受托主体隔离原则", "start_sec": 377, "duration": "00:40"},
    {"slug": "ch09.mp4", "label": "06:57 ⑧ 企业支付宝开通", "start_sec": 417, "duration": "01:05"},
    {"slug": "ch10.mp4", "label": "08:02 ⑨ 淘宝与闲鱼开店", "start_sec": 482, "duration": "00:48"},
    {"slug": "ch11.mp4", "label": "08:50 ⑩ 登记账号关系表", "start_sec": 530, "duration": "00:35"},
    {"slug": "ch12.mp4", "label": "09:25 ⑪ 行政窗口（税务/工商）", "start_sec": 565, "duration": "00:37"},
    {"slug": "ch13.mp4", "label": "10:02 ⑫ 开通支付产品/经营码", "start_sec": 602, "duration": "00:34"},
    {"slug": "ch14.mp4", "label": "10:36 ⑬ 应用授权与账单接口", "start_sec": 636, "duration": "01:06"},
    {"slug": "ch15.mp4", "label": "11:42 ⑭ 备份与恢复演练", "start_sec": 702, "duration": "00:57"},
    {"slug": "ch16.mp4", "label": "12:39 ⑮ 统筹复核核验", "start_sec": 759, "duration": "00:54"},
    {"slug": "ch17.mp4", "label": "13:33 ⑯ 日常运营与合规", "start_sec": 813, "duration": "01:39"},
    {"slug": "ch18.mp4", "label": "15:12 ⑰ 闲鱼发布购买验收", "start_sec": 912, "duration": "00:40"},
    {"slug": "ch19.mp4", "label": "15:52 ⑱ 收尾必记铁律", "start_sec": 952, "duration": "00:35"},
]

TUTORIAL_VIDEO_CATALOG: dict[str, dict] = {
    "full.mp4": {
        "slug": "full.mp4",
        "kind": "full",
        "title": "《开店全流程 · 员工手把手实操完整教程》（19章节连贯版）",
        "duration": "16:27",
        "source_tag": "Claude 本地手绘全流程实操课（第5~6章含口径勘误）",
        "summary": "从客户建档、营业执照、手机卡、静态家宽与AdsPower（按现行 1 家宽=1 浏览器窗口执行）、企业支付宝开通、淘宝闲鱼开店到账单接口与验收全过程实操。",
        "correction_notice": "【第5~6章 04:32~06:17 口径勘误】片中原「1根宽带给3家闲鱼店共用」已废止！现行唯一铁律：1 条家宽返代 IP = 只绑定 1 个 AdsPower 浏览器窗口；窗内可放淘宝/小红书/闲鱼等不同平台各 1 家店，严禁同平台多店共 IP 或 2 个窗口共用 1 条家宽！",
    },
    "emp_portal_guide.mp4": {
        "slug": "emp_portal_guide.mp4",
        "kind": "guide",
        "title": "《台账员工端使用导览 · 33步双轨开店与免明文领6位动态码》",
        "duration": "02:46",
        "source_tag": "台账员工端软件操作手绘课",
        "summary": "演示如何在当前台账员工端查看打回红灯、只读预览后续步骤、按防呆规范填报材料及无明文领用6位Authenticator验证码。",
    },
    "sup01.mp4": {
        "slug": "sup01.mp4",
        "kind": "supplement",
        "title": "专项补充 ①：个人支付宝认证不通过怎么排查找回",
        "duration": "01:11",
        "source_tag": "专项排障短片",
        "summary": "同身份证上限3个账户时的找回路径：名下其他账号登录与更换绑定手机号。",
    },
    "sup02.mp4": {
        "slug": "sup02.mp4",
        "kind": "supplement",
        "title": "专项补充 ②：企业支付宝忘记或找不到登录邮箱怎么办",
        "duration": "00:54",
        "source_tag": "专项排障短片",
        "summary": "企业主体关联上限说明及通过客户个人支付宝「企业管家」反查企业账号。",
    },
    "sup03.mp4": {
        "slug": "sup03.mp4",
        "kind": "supplement",
        "title": "专项补充 ③：指纹浏览器和静态家宽代理IP为什么缺一不可",
        "duration": "02:36",
        "source_tag": "专项排障短片（含口径补充）",
        "summary": "拆解浏览器环境隔离与静态住宅出口IP的双重防关联机制；1 条家宽代理只绑 1 个浏览器窗口（窗内可放不同平台各1店）。",
        "correction_notice": "【口径补充】片中「一家店一个环境一条代理」针对的是同平台隔离；按现行多平台规范，1 条家宽只绑 1 个 AdsPower 窗口，该窗口内可开淘宝/小红书/闲鱼等不同平台各 1 家店，绝不可跨窗口或同平台多店共 IP！",
    },
    "sup04.mp4": {
        "slug": "sup04.mp4",
        "kind": "supplement",
        "title": "专项补充 ④：静态家宽代理购买格式转换与填进 AdsPower 实操",
        "duration": "04:45",
        "source_tag": "专项排障短片（含口径补充）",
        "summary": "手把手演示代理购买、冒号分隔格式转换与在 AdsPower 绑定唯一窗口并核对出口 IP 一致。",
        "correction_notice": "【口径补充】片尾「一家一条代理」应理解为：1 条家宽 IP 严格只填进 1 个 AdsPower 浏览器窗口（1:1 独占）；该窗口内可登录不同平台（淘宝/小红书/闲鱼等）各 1 家店，严禁 2 个窗口共用 1 条家宽！",
    },
}

for _ch in FULL_VIDEO_CHAPTERS:
    TUTORIAL_VIDEO_CATALOG[_ch["slug"]] = {
        "slug": _ch["slug"],
        "kind": "chapter",
        "title": f"分集短片 · {_ch['label']}",
        "duration": _ch["duration"],
        "start_sec": _ch["start_sec"],
        "source_tag": "Claude 分章短视频",
        "summary": f"聚焦讲解「{_ch['label']}」的界面动作与防呆注意点。",
        **({"correction_notice": _ch["correction_notice"]} if _ch.get("correction_notice") else {}),
    }

STEP_EMBEDDED_VIDEO_MAP: dict[str, list[str]] = {
    "A01": ["ch02.mp4", "ch04.mp4", "ch11.mp4"],
    "A02": ["ch05.mp4", "ch01.mp4"],
    "A03": ["ch09.mp4", "sup02.mp4"],
    "A04": ["ch03.mp4", "ch12.mp4"],
    "B05": ["ch09.mp4", "sup01.mp4", "sup02.mp4", "ch08.mp4"],
    "B06": ["ch09.mp4", "ch03.mp4"],
    "B07": ["ch09.mp4", "ch03.mp4", "ch12.mp4"],
    "B08": ["ch09.mp4", "sup01.mp4"],
    "B09": ["ch09.mp4", "sup02.mp4", "ch07.mp4"],
    "C10": ["ch09.mp4", "ch14.mp4"],
    "C11": ["ch08.mp4", "ch14.mp4"],
    "D12": ["ch13.mp4"],
    "D13": ["ch13.mp4", "ch14.mp4"],
    "D14": ["ch14.mp4", "ch18.mp4"],
    "D15": ["ch14.mp4", "ch16.mp4"],
    "S01": ["ch04.mp4", "ch01.mp4", "ch11.mp4"],
    "S02": ["ch05.mp4", "ch07.mp4"],
    "S03": ["ch07.mp4", "sup03.mp4"],
    "S04": ["ch06.mp4", "sup03.mp4", "sup04.mp4"],
    "S05": ["ch07.mp4", "sup03.mp4", "sup04.mp4"],
    "S06": ["ch10.mp4", "ch11.mp4", "ch07.mp4"],
    "S07": ["ch10.mp4", "ch08.mp4"],
    "S08": ["ch10.mp4", "ch03.mp4"],
    "S09": ["ch10.mp4", "ch12.mp4"],
    "S10": ["ch10.mp4", "ch17.mp4"],
    "S11": ["ch10.mp4", "ch17.mp4"],
    "S12": ["ch10.mp4"],
    "S13": ["ch10.mp4", "sup01.mp4", "ch09.mp4"],
    "S14": ["ch13.mp4", "ch17.mp4"],
    "S15": ["ch18.mp4", "ch19.mp4"],
    "S16": ["ch18.mp4", "ch16.mp4"],
    "S17": ["ch11.mp4", "ch15.mp4", "ch16.mp4"],
    "S18": ["ch18.mp4", "ch19.mp4", "ch16.mp4"],
    "W01": ["ch03.mp4", "ch06.mp4", "sup03.mp4"],
    "W02": ["ch03.mp4", "ch12.mp4"],
    "W03": ["ch09.mp4", "ch14.mp4"],
    "W04": ["ch13.mp4", "ch16.mp4"],
}


def find_tutorial_media_dir() -> Path | None:
    candidates: list[Path] = []
    env_dir = os.environ.get("LEDGER_TUTORIAL_MEDIA_DIR", "").strip()
    if env_dir:
        candidates.append(Path(env_dir))
    candidates.append(BASE_DIR / "media" / "shop_tutorial")
    candidates.append(FALLBACK_MEDIA_DIR)
    for d in candidates:
        if d.is_dir():
            return d
    return None


def resolve_video_file(slug: str) -> Path | None:
    if slug not in TUTORIAL_VIDEO_CATALOG:
        return None
    mdir = find_tutorial_media_dir()
    if not mdir:
        return None
    f = (mdir / slug).resolve()
    if not str(f).startswith(str(mdir.resolve())) or not f.is_file():
        return None
    return f


def build_video_library_payload() -> dict:
    mdir = find_tutorial_media_dir()
    def _enrich(item: dict) -> dict:
        fpath = (mdir / item["slug"]) if mdir else None
        avail = bool(fpath and fpath.is_file() and fpath.stat().st_size > 1024)
        return {
            **item,
            "stream_url": f"/api/media/tutorial/{item['slug']}",
            "available": avail,
            "size_mb": round(fpath.stat().st_size / (1024 * 1024), 1) if avail else 0,
        }

    chapters = [_enrich(TUTORIAL_VIDEO_CATALOG[c["slug"]] | {"start_sec": c["start_sec"]}) for c in FULL_VIDEO_CHAPTERS]
    supplements = [_enrich(TUTORIAL_VIDEO_CATALOG[f"sup{i:02d}.mp4"]) for i in range(1, 5)]
    return {
        "full_video": _enrich(TUTORIAL_VIDEO_CATALOG["full.mp4"]),
        "emp_portal_guide": _enrich(TUTORIAL_VIDEO_CATALOG["emp_portal_guide.mp4"]),
        "chapters": chapters,
        "supplements": supplements,
        "media_dir_ready": bool(mdir),
    }


def resolve_step_embedded_videos(step_code: str) -> list[dict]:
    out: list[dict] = []
    node_meta = NODE_BY_STEP.get(step_code)
    if node_meta:
        nid = node_meta["id"]
        mp4_name = node_meta.get("local_video_slug") or f"{nid}.mp4"
        wav_name = node_meta.get("local_audio_slug") or f"{nid}.wav"
        srt_name = node_meta.get("local_srt_slug") or f"{nid}.srt"
        avail = resolve_node_tutorial_file(mp4_name) is not None
        out.append({
            "slug": mp4_name,
            "node_id": nid,
            "kind": "node_tutorial",
            "title": f"本步独立成片 · {nid}（00:00 起播 · 千问 Serena）",
            "duration": "00:45",
            "start_sec": 0,
            "source_tag": "V3.3 节点独立短片 · AI已出片待复核" if not node_meta.get("is_draft") else "V3.3 草案待老板终审 · 预习短片",
            "stream_url": f"/api/media/node-tutorial/{mp4_name}",
            "audio_stream_url": f"/api/media/node-tutorial/{wav_name}",
            "srt_stream_url": f"/api/media/node-tutorial/{srt_name}",
            "ding_video_url": node_meta.get("generic_video_url", ""),
            "ding_audio_url": node_meta.get("audio_url", ""),
            "ding_source_url": node_meta.get("render_source_url", ""),
            "ding_wiki_url": node_meta.get("sop_wiki_url", ""),
            "summary": f"本步专属讲解（{node_meta.get('entry', '')}），含纸墨规则流程图、2x 真实操作画面及停手条件。",
            "available": avail,
        })

    slugs = STEP_EMBEDDED_VIDEO_MAP.get(step_code, [])
    if not slugs:
        slugs = ["emp_portal_guide.mp4", "full.mp4"]
    mdir = find_tutorial_media_dir()
    for s in slugs:
        meta = TUTORIAL_VIDEO_CATALOG.get(s)
        if not meta:
            continue
        fpath = (mdir / s) if mdir else None
        avail = bool(fpath and fpath.is_file() and fpath.stat().st_size > 1024)
        out.append({
            **meta,
            "stream_url": f"/api/media/tutorial/{s}",
            "available": avail,
        })
    return out
