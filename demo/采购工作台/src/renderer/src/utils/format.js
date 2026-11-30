export const MAX_TEXT_LEN = 32;

export function normalizeErrorMsg(e) {
  if (e == null || e === "") return "";
  if (typeof e == "string") return e.trim() || "";
  if (typeof e == "number" || typeof e == "boolean") return String(e);
  if (Array.isArray(e)) return e.map(normalizeErrorMsg).filter(Boolean).join("; ");
  if (typeof e == "object") {
    if (e.message) return normalizeErrorMsg(e.message);
    if (e.msg) return normalizeErrorMsg(e.msg);
    if (e.error) return normalizeErrorMsg(e.error);
    try {
      return JSON.stringify(e);
    } catch {
      return "请求失败";
    }
  }
  return String(e);
}

export function toBoolFlag(e) {
  return e === !0 || e === 1 || e === "1";
}

export function toBoolFlagAlias(e) {
  return toBoolFlag(e);
}

const db = MAX_TEXT_LEN;

export function clampText(e) {
  let t = String(e ?? "").trim();
  return t.length > db && (t = t.slice(0, db)), t;
}

export function truncateText(e, t = 48) {
  if (e == null) return "";
  if (typeof e == "string") return e.trim().slice(0, t);
  if (typeof e == "number" && Number.isFinite(e)) return String(e).slice(0, t);
  if (typeof e == "boolean") return (e ? "是" : "否").slice(0, t);
  if (Array.isArray(e)) {
    const r = [];
    for (const o of e) {
      const n = truncateText(o, t);
      n && r.push(n);
    }
    return r.join("、").slice(0, t);
  }
  if (typeof e == "object") {
    const r = ["name", "title", "text", "label", "content", "desc", "creditLevelName", "levelName", "tagName", "shortText", "value"];
    for (const o of r) {
      const n = truncateText(e[o], t);
      if (n) return n;
    }
    for (const o of Object.keys(e)) {
      const n = e[o];
      if (n == null || typeof n == "object") continue;
      const i = truncateText(n, t);
      if (i) return i;
    }
  }
  try {
    const r = String(e).trim();
    return r === "[object Object]" ? "" : r.slice(0, t);
  } catch {
    return "";
  }
}

function vH(e) {
  if (!e || typeof e != "object") return [];
  let t = e.dingtalkRobots;
  Array.isArray(t) || (t = []);
  const r = t.map((i) => ({ webhook: String(i?.webhook ?? "").trim(), secret: String(i?.secret ?? "").trim(), name: clampText(i?.name) })).filter((i) => i.webhook.length > 0);
  if (r.length) return r;
  const o = String(e.dingtalkWebhook ?? "").trim(), n = String(e.dingtalkSecret ?? "").trim();
  return o ? [{ webhook: o, secret: n, name: "" }] : [];
}

export function hasDingtalkRobotWebhook(e) {
  return vH(e).some((r) => r.webhook && r.secret);
}
