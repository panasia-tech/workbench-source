import { normalizeErrorMsg as xt } from '@/utils/format.js';

export const RISK_BACKOFF_TAG = "lv";

const gb = 5 * 60 * 1e3;
const gC = 2 * 60 * 60 * 1e3;
const JH = 3 * 60 * 1e3;

export const gl = new Map();

export function Gd(e) {
  return String(e || "").trim();
}

export function Hh(e) {
  const t = e?.mtopRiskUntil;
  if (t == null || t === "") return null;
  const r = Date.parse(String(t));
  return Number.isFinite(r) ? r : null;
}

export async function t7(e, t, r) {
  if (typeof window > "u" || typeof window.api?.updateAccount != "function") return;
  const o = String(e || "").trim();
  if (!o) return;
  const n = Math.max(6e4, Number(r) || gC);
  try {
    await window.api.updateAccount({
      id: o,
      mtopRiskUntil: new Date(Date.now() + n).toISOString(),
      mtopRiskMarkedAt: new Date().toISOString(),
      mtopRiskReason: Gd(t).slice(0, 200)
    });
  } catch (i) {
    console.warn("[全局账号风控] 写回账号标记失败", o, i?.message || i);
  }
}

export function mC(e) {
  const t = Hh(e);
  return t != null && Date.now() < t;
}

export function JW(e) {
  if (!mC(e)) return "";
  const t = Hh(e);
  if (t == null) return "闲鱼风控中，该号已暂时跳过轮询";
  const r = Math.max(1, Math.ceil((t - Date.now()) / 6e4)), o = String(e?.mtopRiskReason || "").trim(), n = `闲鱼风控中，约 ${r} 分钟内跳过该号轮询（搜索/店铺）`;
  return o ? `${n}。${o.slice(0, 120)}` : n;
}

export function Da(e) {
  const t = Gd(e);
  return !t || /TOKEN_EXOIRED|TOKEN_EXPIRED|令牌过期|FAIL_SYS_TOKEN|TOKEN_EMPTY/i.test(t) ? !1 : /RGV587|挤爆|哎哟喂|USER_VALIDATE|FAIL_SYS_USER_VALIDATE|滑块|人机验证|人机校验|安全验证|risk\.taobao|风控/i.test(t);
}

export function SC(e) {
  const t = Gd(e);
  return /TOKEN_EXOIRED|TOKEN_EXPIRED|TOKEN_EMPTY|FAIL_SYS_TOKEN|令牌过期|SESSION_EXPIRED|未登录|登录失效|需要登录/i.test(t);
}

export function CC(e, t) {
  if (String(t || "").trim() === "RGV587") return !0;
  const o = Gd(e);
  return o ? !!(Da(o) || SC(o) || /嵌入页|登录凭证|缺少可用|无可用账号|Cookie|未选择搜索账号|未配置监听账号/i.test(o)) : !1;
}

export function za(e, t, r = "auto") {
  const o = String(e || "").trim();
  if (!o) return;
  let n = gb, i = !1;
  r === "rgv" || Da(t) ? (n = gC, i = !0) : r === "no_cookie" ? n = JH : (r === "token" || SC(t)) && (n = gb), gl.set(o, { until: Date.now() + n }), i && t7(o, t, n);
}

export function L7(e) {
  return xt(e?.msg || e?.message || e) || "请求失败";
}

const Qn = "已打开闲鱼验证窗口：请把滑块拖到最右边完成验证，然后关闭该窗口。", YE = "私聊被闲鱼拦住了。请在验证窗拖完滑块后关闭，系统会自动重连；若仍失败请重新登录。", QE = "缺少「用户登录标识」（unb，私聊专用）。当前只能搜商品，不能连私聊。请点「重新登录」→ 在闲鱼主页顶栏出现昵称 → 关闭窗口 → 再点「连接私聊」。", ZE = "私聊通道暂时连不上（未完成注册）。请稍后再试；若反复失败，请重新登录该账号。";

export function JE(e) {
  const t = String(e || "").trim();
  return !t || /未收到 sid|IM 注册超时|IM 注册失败/i.test(t) ? !1 : /FAIL_SYS_USER_VALIDATE|USER_VALIDATE|滑块|人机验证|人机校验|RGV587|挤爆|哎哟喂|安全验证|punish|_____tmd_____|x5sec|captcha|risk\.taobao/i.test(t);
}

export function Sp(e) {
  const t = String(e || "").trim();
  return t ? /已打开.*验证|已打开验证页|已弹出验证页/i.test(t) ? Qn : /已打开闲鱼|拖完滑块|稍等后关闭|再重试监听|自动重试「实时|正在连接私聊/i.test(t) ? "" : /不再重复弹窗|已试过滑块/i.test(t) || /用户登录标识.*unb|私聊专用.*不能连私聊/i.test(t) ? t : /缺少 unb|unb（私聊|Cookie 中缺少 unb|须账号登录态/i.test(t) ? QE : /未收到 sid|IM 注册超时|IM 注册失败|未完成注册/i.test(t) ? ZE : /消息页未能打开|打开验证窗口|打开页面失败|窗口已关闭/i.test(t) ? t : JE(t) ? YE : /NETWORK|ECONNREFUSED|ENOTFOUND|timeout|超时/i.test(t) ? "网络异常，私聊暂时连不上，请稍后再试。" : t.length <= 80 && !/^FAIL_SYS_/i.test(t) ? t : "私聊暂时连不上，请稍后再试；若反复失败请重新登录该账号。" : "私聊暂时连不上，请稍后点「连接私聊」重试。";
}

export {
  Da as isAccountRiskError,
  JW as getMtopRiskMessage,
  L7 as getRequestErrorMessage,
  Sp as classifyListenError,
  mC as isMtopRiskActive,
  za as resolveCookieBackoffMs
};
