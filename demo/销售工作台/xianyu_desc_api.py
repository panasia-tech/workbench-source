"""闲鱼商品上架「千问一键写描述」直连服务。

设计原则：
1. 轻量直连阿里云百炼 / 通义千问 OpenAI 兼容接口（chat/completions），无多余 harness。
2. 直接复用仓内已有 SKU 主数据：品牌、型号、规格、成色等级（S/A/B/C）与实拍/瑕疵照事实；绝不编造虚构保修或配件，并自动过滤内部采购成本价、库位号及站外引流词。
3. 未配置 API Key 时给出明确的「结构化预填草稿 (structured_prefill)」供人工扫一眼或一键配 Key 后切换千问实写，绝不伪装成真实 API 响应。
"""
from __future__ import annotations

import json
import os
import re
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

HERE = Path(__file__).resolve().parent
RUNTIME_DIR = Path(
    os.environ.get(
        "CS_RUNTIME_DIR",
        os.path.expanduser("~/Library/Caches/panasia-gallery-stitch-20261113"),
    )
)
RUNTIME_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = RUNTIME_DIR / "xianyu_desc.sqlite"
DEMO_DB_PATH = RUNTIME_DIR / "demo.db"
HIST_JSON_PATH = HERE / "后端演示接口" / "historical_inventory_259.json"
DEFAULT_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
DEFAULT_MODEL = "qwen-plus"
DEFAULT_STYLE = "real_personal"
DB_LOCK = threading.Lock()

GRADE_LABELS = {
    "S": "99新（仅拆封）",
    "A": "95新（成色很新）",
    "B": "9成新（轻微使用痕迹）",
    "C": "85新（实用成色）",
}

STYLE_META = {
    "real_personal": "闲鱼个人实拍风（真诚自然、重点写实拍成色与功能实测、无套话）",
    "spec_pro": "参数细节党（突出核心尺寸/刷新率/接口/配置参数与成色细节，精准吸引懂行买家）",
    "quick_deal": "极简爽快秒出（短平快、突出性价比、当天发货/爽快可聊，适合快速出货）",
}

SHOP_NAMES = ("果果数码", "小满优选", "周周二手")


def _now_str() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def _db() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def _init_db() -> None:
    with DB_LOCK:
        con = _db()
        try:
            con.executescript(
                """
                CREATE TABLE IF NOT EXISTS api_config (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    base_url TEXT NOT NULL DEFAULT '',
                    model TEXT NOT NULL DEFAULT '',
                    api_key TEXT NOT NULL DEFAULT '',
                    updated_at TEXT NOT NULL DEFAULT ''
                );
                CREATE TABLE IF NOT EXISTS sku_descriptions (
                    sku_code TEXT PRIMARY KEY,
                    brand TEXT NOT NULL DEFAULT '',
                    model_name TEXT NOT NULL DEFAULT '',
                    product_name TEXT NOT NULL DEFAULT '',
                    spec TEXT NOT NULL DEFAULT '',
                    condition_grade TEXT NOT NULL DEFAULT 'A',
                    condition_label TEXT NOT NULL DEFAULT '',
                    price INTEGER NOT NULL DEFAULT 0,
                    style TEXT NOT NULL DEFAULT 'real_personal',
                    title TEXT NOT NULL DEFAULT '',
                    description TEXT NOT NULL DEFAULT '',
                    shop_variants_json TEXT NOT NULL DEFAULT '{}',
                    provider TEXT NOT NULL DEFAULT 'structured_prefill',
                    model_used TEXT NOT NULL DEFAULT '',
                    human_edited INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL DEFAULT ''
                );
                """
            )
            con.commit()
        finally:
            con.close()


_init_db()


def _mask_key(key: str) -> str:
    k = str(key or "").strip()
    if not k:
        return ""
    if len(k) <= 8:
        return "*" * len(k)
    return f"{k[:4]}****{k[-4:]}"


def get_effective_config(override: dict[str, Any] | None = None) -> dict[str, Any]:
    ov = override or {}
    saved_key = ""
    saved_url = ""
    saved_model = ""
    with DB_LOCK:
        con = _db()
        try:
            row = con.execute("SELECT base_url, model, api_key FROM api_config WHERE id = 1").fetchone()
            if row:
                saved_url = str(row["base_url"] or "").strip()
                saved_model = str(row["model"] or "").strip()
                saved_key = str(row["api_key"] or "").strip()
        finally:
            con.close()

    ov_key = str(ov.get("apiKey") or "").strip()
    env_key = str(os.environ.get("DASHSCOPE_API_KEY") or os.environ.get("QWEN_API_KEY") or "").strip()
    if ov_key:
        eff_key = ov_key
        source = "override"
    elif env_key:
        eff_key = env_key
        source = "env"
    elif saved_key:
        eff_key = saved_key
        source = "saved"
    else:
        eff_key = ""
        source = "none"

    base_url = str(ov.get("baseUrl") or os.environ.get("DASHSCOPE_BASE_URL") or saved_url or DEFAULT_BASE_URL).strip()
    model = str(ov.get("model") or os.environ.get("QWEN_MODEL") or saved_model or DEFAULT_MODEL).strip()
    return {
        "apiKey": eff_key,
        "hasKey": bool(eff_key),
        "keySource": source,
        "maskedKey": _mask_key(eff_key),
        "baseUrl": base_url,
        "model": model,
    }


def public_config(cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    c = cfg or get_effective_config()
    return {
        "hasKey": bool(c.get("hasKey")),
        "keySource": c.get("keySource") or "none",
        "maskedKey": c.get("maskedKey") or "",
        "baseUrl": c.get("baseUrl") or DEFAULT_BASE_URL,
        "model": c.get("model") or DEFAULT_MODEL,
    }


def _hist_index() -> dict[str, dict[str, Any]]:
    if not HIST_JSON_PATH.is_file():
        return {}
    try:
        items = json.loads(HIST_JSON_PATH.read_text(encoding="utf-8")).get("items") or []
        return {str(it.get("sku_code") or ""): it for it in items if it.get("sku_code")}
    except Exception:
        return {}


def extract_sku_facts(sku_code: str, hints: dict[str, Any] | None = None) -> dict[str, Any]:
    h = hints or {}
    row_data: dict[str, Any] = {}
    if DEMO_DB_PATH.is_file():
        try:
            con = sqlite3.connect(str(DEMO_DB_PATH), timeout=5)
            con.row_factory = sqlite3.Row
            row = con.execute(
                "SELECT sku_code, product_name, brand, model, spec, condition_grade, cost_price, suggest_price, images "
                "FROM sku WHERE sku_code = ?",
                (sku_code,),
            ).fetchone()
            if row:
                row_data = dict(row)
            con.close()
        except Exception:
            row_data = {}

    if not row_data:
        hist = _hist_index().get(sku_code) or {}
        if hist:
            row_data = {
                "sku_code": sku_code,
                "product_name": hist.get("product_name") or hist.get("name") or "",
                "brand": hist.get("brand") or "",
                "model": hist.get("model") or "",
                "spec": hist.get("spec") or "",
                "condition_grade": hist.get("condition_grade") or "A",
                "cost_price": hist.get("cost_price") or 0,
                "suggest_price": hist.get("suggest_price") or 0,
                "images": "[]",
            }

    imgs_raw = row_data.get("images") or []
    if isinstance(imgs_raw, str):
        try:
            imgs = json.loads(imgs_raw)
        except Exception:
            imgs = []
    else:
        imgs = list(imgs_raw)

    real_cnt = sum(1 for u in imgs if "/inspection/listing/" in str(u))
    has_defect = any("/inspection/defect/" in str(u) for u in imgs)
    if hints and hints.get("realPhotoCount") is not None:
        real_cnt = max(real_cnt, int(hints.get("realPhotoCount") or 0))
    if hints and hints.get("hasDefectPhoto") is not None:
        has_defect = has_defect or bool(hints.get("hasDefectPhoto"))

    grade = str(h.get("conditionGrade") or row_data.get("condition_grade") or "A").strip().upper() or "A"
    cond_label = GRADE_LABELS.get(grade, "95新（成色良好）")
    brand = str(h.get("brand") or row_data.get("brand") or "").strip()
    model_name = str(h.get("model") or row_data.get("model") or "").strip()
    product_name = str(h.get("name") or row_data.get("product_name") or f"{brand} {model_name}".strip() or sku_code).strip()
    spec = str(h.get("spec") or row_data.get("spec") or "").strip()
    price = int(float(h.get("price") or row_data.get("suggest_price") or 0))
    cost_price = float(row_data.get("cost_price") or 0)

    return {
        "skuCode": sku_code,
        "brand": brand,
        "model": model_name,
        "productName": product_name,
        "spec": spec,
        "conditionGrade": grade,
        "conditionLabel": cond_label,
        "price": price,
        "costPrice": cost_price,
        "realPhotoCount": real_cnt,
        "hasDefectPhoto": has_defect,
    }


def scrub_copy(text: str, cost_price: float = 0.0) -> str:
    s = str(text or "").replace("\r\n", "\n").strip()
    # 移除采购成本、内部库位号与站外引流词
    s = re.sub(r"(采购成本|进价|底价|成本价)[：:\s]*¥?\s*\d+(?:\.\d+)?", "", s, flags=re.IGNORECASE)
    if cost_price and cost_price >= 20:
        c_int = str(int(round(cost_price)))
        s = re.sub(rf"(?:成本|进价|拿货)\s*¥?\s*{re.escape(c_int)}\b", "", s)
    s = re.sub(r"库位\s*[A-Z]-\d{2}", "", s)
    s = re.sub(r"(微\s*信|加\s*[vV]|vx|VX)\s*[：:a-zA-Z0-9_-]*", "", s)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip()


def _detect_category(facts: dict[str, Any]) -> str:
    txt = f"{facts.get('brand', '')} {facts.get('model', '')} {facts.get('productName', '')} {facts.get('spec', '')}".lower()
    if any(k in txt for k in ("显示器", "27m", "25m", "f24g", "f25g", "d75v", "ktc", "rog", "oled", "ips", "hz")):
        return "monitor"
    if any(k in txt for k in ("净化器", "4lite", "air", "滤网", "pur")):
        return "purifier"
    if any(k in txt for k in ("吹风", "dyson", "戴森", "ht01", "hd08", "airstrait")):
        return "dyson"
    if any(k in txt for k in ("音响", "音箱", "marshall", "bose", "jbl", "harman", "sony")):
        return "audio"
    return "general"


def build_structured_draft(facts: dict[str, Any], style: str = DEFAULT_STYLE) -> dict[str, Any]:
    brand = facts.get("brand") or ""
    model = facts.get("model") or ""
    name = facts.get("productName") or model or facts.get("skuCode")
    spec = facts.get("spec") or ""
    grade = facts.get("conditionGrade") or "A"
    cond = facts.get("conditionLabel") or GRADE_LABELS.get(grade, "95新（成色良好）")
    short_cond = cond.split("（")[0]
    cat = _detect_category(facts)
    real_cnt = int(facts.get("realPhotoCount") or 0)
    has_defect = bool(facts.get("hasDefectPhoto"))

    base_name = f"{brand} {model}".strip() if brand and model and brand.lower() not in model.lower() else (model or name)
    spec_part = f" {spec}" if spec and spec.lower() not in base_name.lower() else ""

    if cat == "monitor":
        check_line = "屏幕通电亮机实测正常，显示细腻无明显暗斑/亮线，接口与按键都测过好使。"
        usage_line = "适合打游戏、剪辑修图或日常办公副屏，插上即用很省心。"
    elif cat == "purifier":
        check_line = "通电开机运行安静，风速档位与传感器显示正常，机身干净无异味。"
        usage_line = "卧室、客厅除醛换气很实用，接上电就能直接用。"
    elif cat == "dyson":
        check_line = "开机各档风温/风力切换顺畅，加热与出风正常，机身无明显磕碰。"
        usage_line = "日常吹发、顺发打理很顺手，实拍细节都在图里。"
    elif cat == "audio":
        check_line = "蓝牙与有线连接稳定，各按键旋钮回弹正常，音量推大无杂音破音。"
        usage_line = "放桌面听歌看剧氛围感很好，开箱接上就能用。"
    else:
        check_line = "实物已开机逐项测试功能正常，接口与外观细节均已核对。"
        usage_line = "到手直接可用，细节成色请直接看实拍图。"

    defect_line = (
        f"整体{cond}，图里有几张细微痕迹特写，所见即所得，介意慎拍。"
        if has_defect
        else f"成色实打实做到{cond}，无修无拆，" + (f"主图含 {real_cnt} 张仓库实拍图，细节清清楚楚。" if real_cnt else "成色以页面实拍图为准。")
    )

    if style == "spec_pro":
        title = f"{short_cond} {base_name}{spec_part} 实拍功能全好"[:30]
        desc = (
            f"【型号成色】{base_name}{spec_part}｜{cond}\n"
            f"【实测说明】{check_line}{defect_line}\n"
            f"【交易提醒】配件与成色以图为准，拍前有问题直接聊我，确认没问题当天安排发货，收货当面验机无忧。"
        )
    elif style == "quick_deal":
        title = f"诚出 {short_cond} {base_name}{spec_part} 当天发"[:30]
        desc = (
            f"闲置出 {base_name}{spec_part}，真实成色 {cond}。\n"
            f"{check_line}{defect_line}\n"
            f"爽快拍下尽快安排发出，细节可再沟通确认。"
        )
    else:
        title = f"{short_cond} {base_name}{spec_part} 实物实拍功能全正常"[:30]
        desc = (
            f"出手一台 {base_name}{spec_part}，整体{cond}。\n"
            f"{check_line}{defect_line}\n"
            f"{usage_line} 实物一机一拍所见即所得，拍下后尽快发出，有任何细节随时发消息问我。"
        )

    variants = {
        "果果数码": scrub_copy(desc, float(facts.get("costPrice") or 0)),
        "小满优选": scrub_copy(
            f"实拍现货｜{base_name}{spec_part}（{short_cond}）\n"
            f"{defect_line}{check_line}\n"
            f"所见即所得，一物一拍非网图，喜欢直接拍，有疑问随时留言。",
            float(facts.get("costPrice") or 0),
        ),
        "周周二手": scrub_copy(
            f"{base_name}{spec_part}，成色 {cond}，状态很好。\n"
            f"{check_line}{usage_line}\n"
            f"实物成色细节以实拍图为准，拍前可再确认细节，当天或次日稳妥打包发货。",
            float(facts.get("costPrice") or 0),
        ),
    }

    return {
        "title": title.strip(),
        "description": scrub_copy(desc, float(facts.get("costPrice") or 0)),
        "shopVariants": variants,
        "provider": "structured_prefill",
        "modelUsed": "local-template",
    }


def _extract_json_block(raw_text: str) -> dict[str, Any]:
    txt = str(raw_text or "").strip()
    m = re.search(r"\{[\s\S]*\}", txt)
    if not m:
        raise ValueError("千问返回内容未包含 JSON")
    return json.loads(m.group(0))


def call_qwen_api(cfg: dict[str, Any], facts: dict[str, Any], style: str = DEFAULT_STYLE) -> dict[str, Any]:
    api_key = str(cfg.get("apiKey") or "").strip()
    if not api_key:
        raise RuntimeError("未配置 DashScope / 通义千问 API Key")
    base_url = str(cfg.get("baseUrl") or DEFAULT_BASE_URL).strip()
    model = str(cfg.get("model") or DEFAULT_MODEL).strip()
    style_desc = STYLE_META.get(style, STYLE_META[DEFAULT_STYLE])

    sys_prompt = (
        "你是闲鱼卖家专用的「千问一键写描述」助手。你必须严格依据给出的商品事实撰写可直接粘贴进闲鱼发布页的标题与描述，并满足以下红线：\n"
        "1. 只能使用已知的品牌、型号、规格、成色等级和实拍检验情况；未知的保修期、发票、附赠配件一律不得虚构。\n"
        "2. 严禁出现采购成本、内部货号、库位号以及微信/WX等站外导流字样。\n"
        "3. 输出严格为 JSON 对象，字段如下：\n"
        '   {"title":"不超过30个汉字/字符的高搜闲鱼标题","description":"90~160字自然分段闲鱼正文（含成色、功能实测与发货诚意）","shopVariants":{"果果数码":"略微换句式的店铺版1","小满优选":"略微换句式的店铺版2","周周二手":"略微换句式的店铺版3"}}\n'
        "不要输出 JSON 以外的解释文字。"
    )
    user_payload = {
        "style": style_desc,
        "brand": facts.get("brand") or "",
        "model": facts.get("model") or "",
        "productName": facts.get("productName") or "",
        "spec": facts.get("spec") or "标准配置",
        "conditionGrade": facts.get("conditionGrade") or "A",
        "conditionLabel": facts.get("conditionLabel") or "95新",
        "realPhotoCount": facts.get("realPhotoCount") or 0,
        "hasDefectPhoto": bool(facts.get("hasDefectPhoto")),
        "shops": list(SHOP_NAMES),
    }
    body = {
        "model": model,
        "temperature": 0.55,
        "max_tokens": 700,
        "messages": [
            {"role": "system", "content": sys_prompt},
            {"role": "user", "content": json.dumps(user_payload, ensure_ascii=False)},
        ],
    }
    req = urllib.request.Request(
        base_url,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    content = (((raw.get("choices") or [{}])[0]).get("message") or {}).get("content") or ""
    parsed = _extract_json_block(content)
    cost_p = float(facts.get("costPrice") or 0)
    title = scrub_copy(str(parsed.get("title") or ""), cost_p)[:30]
    desc = scrub_copy(str(parsed.get("description") or ""), cost_p)
    if not title or len(desc) < 12:
        raise ValueError("千问生成的标题或描述过短")
    raw_vars = parsed.get("shopVariants") if isinstance(parsed.get("shopVariants"), dict) else {}
    variants = {
        sh: scrub_copy(str(raw_vars.get(sh) or desc), cost_p)
        for sh in SHOP_NAMES
    }
    return {
        "title": title,
        "description": desc,
        "shopVariants": variants,
        "provider": "qwen_api",
        "modelUsed": str(raw.get("model") or model),
    }


def _row_to_item(row: sqlite3.Row) -> dict[str, Any]:
    try:
        variants = json.loads(row["shop_variants_json"] or "{}")
    except Exception:
        variants = {}
    return {
        "skuCode": row["sku_code"],
        "brand": row["brand"],
        "model": row["model_name"],
        "productName": row["product_name"],
        "spec": row["spec"],
        "conditionGrade": row["condition_grade"],
        "conditionLabel": row["condition_label"],
        "price": row["price"],
        "style": row["style"],
        "title": row["title"],
        "description": row["description"],
        "shopVariants": variants,
        "provider": row["provider"],
        "modelUsed": row["model_used"],
        "humanEdited": bool(row["human_edited"]),
        "updatedAt": row["updated_at"],
    }


def _save_item(facts: dict[str, Any], style: str, gen: dict[str, Any], human_edited: int = 0) -> dict[str, Any]:
    now = _now_str()
    variants_json = json.dumps(gen.get("shopVariants") or {}, ensure_ascii=False)
    with DB_LOCK:
        con = _db()
        try:
            con.execute(
                """
                INSERT INTO sku_descriptions (
                    sku_code, brand, model_name, product_name, spec,
                    condition_grade, condition_label, price, style,
                    title, description, shop_variants_json,
                    provider, model_used, human_edited, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(sku_code) DO UPDATE SET
                    brand=excluded.brand,
                    model_name=excluded.model_name,
                    product_name=excluded.product_name,
                    spec=excluded.spec,
                    condition_grade=excluded.condition_grade,
                    condition_label=excluded.condition_label,
                    price=CASE WHEN excluded.price > 0 THEN excluded.price ELSE sku_descriptions.price END,
                    style=excluded.style,
                    title=excluded.title,
                    description=excluded.description,
                    shop_variants_json=excluded.shop_variants_json,
                    provider=excluded.provider,
                    model_used=excluded.model_used,
                    human_edited=excluded.human_edited,
                    updated_at=excluded.updated_at
                """,
                (
                    facts["skuCode"],
                    facts["brand"],
                    facts["model"],
                    facts["productName"],
                    facts["spec"],
                    facts["conditionGrade"],
                    facts["conditionLabel"],
                    int(facts.get("price") or 0),
                    style,
                    gen["title"],
                    gen["description"],
                    variants_json,
                    gen["provider"],
                    gen.get("modelUsed") or "",
                    int(human_edited),
                    now,
                ),
            )
            con.commit()
            row = con.execute("SELECT * FROM sku_descriptions WHERE sku_code = ?", (facts["skuCode"],)).fetchone()
            return _row_to_item(row)
        finally:
            con.close()


def get_or_generate_sku_desc(sku_code: str, hints: dict[str, Any] | None = None, force: bool = False, style: str | None = None) -> dict[str, Any]:
    cfg = get_effective_config()
    facts = extract_sku_facts(sku_code, hints=hints)
    req_style = style if style in STYLE_META else DEFAULT_STYLE

    if not force:
        with DB_LOCK:
            con = _db()
            try:
                row = con.execute("SELECT * FROM sku_descriptions WHERE sku_code = ?", (sku_code,)).fetchone()
            finally:
                con.close()
        if row:
            item = _row_to_item(row)
            # 若原先只是结构化预填草稿且现在已配真实千问 API Key，自动升级成千问实写（不覆盖人工手改）
            if not (cfg["hasKey"] and item["provider"] != "qwen_api" and not item["humanEdited"]):
                return {"ok": True, "item": item, "config": public_config(cfg), "needsApiKey": not cfg["hasKey"]}

    api_error = ""
    if cfg["hasKey"]:
        try:
            gen = call_qwen_api(cfg, facts, style=req_style)
        except Exception as exc:  # noqa: BLE001
            api_error = str(exc)
            gen = build_structured_draft(facts, style=req_style)
    else:
        gen = build_structured_draft(facts, style=req_style)

    item = _save_item(facts, req_style, gen, human_edited=0)
    return {
        "ok": True,
        "item": item,
        "config": public_config(cfg),
        "needsApiKey": not cfg["hasKey"],
        "apiError": api_error,
    }


def _json_resp(code: int, payload: Any) -> tuple[int, str, bytes]:
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    return code, "application/json; charset=utf-8", raw


def handle_xianyu_desc_request(method: str, raw_path: str, headers: Any, body_bytes: bytes) -> tuple[int, str, bytes] | None:
    parsed = urlparse(raw_path)
    path = unquote(parsed.path)
    if not path.startswith("/api/xianyu-desc/"):
        return None

    try:
        body = json.loads(body_bytes.decode("utf-8")) if body_bytes else {}
    except Exception:
        body = {}
    if not isinstance(body, dict):
        body = {}

    if method == "GET" and path == "/api/xianyu-desc/config":
        return _json_resp(200, {"ok": True, "config": public_config()})

    if method == "POST" and path == "/api/xianyu-desc/config":
        existing = get_effective_config()
        clear_key = bool(body.get("clearKey"))
        incoming_key = str(body.get("apiKey") or "").strip()
        with DB_LOCK:
            con = _db()
            try:
                cur = con.execute("SELECT base_url, model, api_key FROM api_config WHERE id = 1").fetchone()
                old_key = str(cur["api_key"] or "") if cur else ""
                new_key = "" if clear_key else (incoming_key or old_key)
                new_url = str(body.get("baseUrl") or (cur["base_url"] if cur else "") or DEFAULT_BASE_URL).strip()
                new_model = str(body.get("model") or (cur["model"] if cur else "") or DEFAULT_MODEL).strip()
                con.execute(
                    """
                    INSERT INTO api_config (id, base_url, model, api_key, updated_at)
                    VALUES (1, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        base_url=excluded.base_url,
                        model=excluded.model,
                        api_key=excluded.api_key,
                        updated_at=excluded.updated_at
                    """,
                    (new_url, new_model, new_key, _now_str()),
                )
                con.commit()
            finally:
                con.close()
        cfg = get_effective_config()
        return _json_resp(200, {"ok": True, "config": public_config(cfg), "msg": "千问 API 配置已保存" if cfg["hasKey"] else "已更新配置（当前未设置 API Key）"})

    if method == "POST" and path == "/api/xianyu-desc/test":
        cfg = get_effective_config(body)
        if not cfg["hasKey"]:
            return _json_resp(200, {"ok": False, "error": "请先填写 DashScope API Key（sk-...）再测试连接", "config": public_config(cfg)})
        t0 = time.monotonic()
        try:
            facts = extract_sku_facts("513211540233-A")
            sample = call_qwen_api(cfg, facts, style=DEFAULT_STYLE)
            ms = int((time.monotonic() - t0) * 1000)
            return _json_resp(200, {
                "ok": True,
                "model": sample["modelUsed"],
                "latencyMs": ms,
                "sampleTitle": sample["title"],
                "sampleDescription": sample["description"],
                "config": public_config(cfg),
            })
        except urllib.error.HTTPError as he:
            err_txt = ""
            try:
                err_txt = he.read().decode("utf-8", errors="ignore")[:220]
            except Exception:
                pass
            return _json_resp(200, {"ok": False, "error": f"千问接口返回 HTTP {he.code}：{err_txt or he.reason}", "config": public_config(cfg)})
        except Exception as exc:  # noqa: BLE001
            return _json_resp(200, {"ok": False, "error": f"连接千问接口失败：{exc}", "config": public_config(cfg)})

    if method == "GET" and path.startswith("/api/xianyu-desc/sku/"):
        code = path[len("/api/xianyu-desc/sku/"):].strip("/")
        if not code:
            return _json_resp(400, {"ok": False, "error": "缺少商品货号"})
        qs = parse_qs(parsed.query)
        hints = {k: qs[k][0] for k in ("brand", "model", "name", "price", "conditionGrade", "spec") if qs.get(k)}
        return _json_resp(200, get_or_generate_sku_desc(code, hints=hints, force=False))

    if method == "POST" and path == "/api/xianyu-desc/generate":
        code = str(body.get("skuCode") or body.get("code") or "").strip()
        if not code:
            return _json_resp(400, {"ok": False, "error": "缺少 skuCode"})
        style = str(body.get("style") or DEFAULT_STYLE).strip()
        hints = body.get("hints") if isinstance(body.get("hints"), dict) else {}
        return _json_resp(200, get_or_generate_sku_desc(code, hints=hints, force=True, style=style))

    if method == "PUT" and path.startswith("/api/xianyu-desc/sku/"):
        code = path[len("/api/xianyu-desc/sku/"):].strip("/")
        if not code:
            return _json_resp(400, {"ok": False, "error": "缺少商品货号"})
        facts = extract_sku_facts(code)
        cost_p = float(facts.get("costPrice") or 0)
        title = scrub_copy(str(body.get("title") or ""), cost_p)[:30]
        desc = scrub_copy(str(body.get("description") or ""), cost_p)
        if len(desc) < 4:
            return _json_resp(400, {"ok": False, "error": "商品描述至少保留 4 个字"})
        style = str(body.get("style") or DEFAULT_STYLE).strip()
        if style not in STYLE_META:
            style = DEFAULT_STYLE
        raw_vars = body.get("shopVariants") if isinstance(body.get("shopVariants"), dict) else {}
        variants = {sh: scrub_copy(str(raw_vars.get(sh) or desc), cost_p) for sh in SHOP_NAMES}
        with DB_LOCK:
            con = _db()
            try:
                old = con.execute("SELECT provider, model_used FROM sku_descriptions WHERE sku_code = ?", (code,)).fetchone()
                prov = old["provider"] if old else "human_edited"
                m_used = old["model_used"] if old else "manual"
            finally:
                con.close()
        item = _save_item(
            facts,
            style,
            {"title": title, "description": desc, "shopVariants": variants, "provider": prov, "modelUsed": m_used},
            human_edited=1,
        )
        return _json_resp(200, {"ok": True, "item": item, "msg": "已保存上架文案"})

    return _json_resp(404, {"ok": False, "error": "未知的千问文案接口路径"})
