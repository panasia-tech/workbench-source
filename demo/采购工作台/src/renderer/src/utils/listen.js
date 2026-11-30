import { http } from '@/api/client.js'

function FA(e,t){return http.post("/app/xy-sxjk/pcShopMonitors/setEnabled",e,t)}

export function normalizeListenAccountIds(e){const t=Array.isArray(e)?e:[],r=new Set,o=[];for(const n of t){const i=String(n||"").trim().slice(0,64);!i||r.has(i)||(r.add(i),o.push(i))}return o}

function $i(e){return String(e?.xianyu_mode||"").trim()==="account"||normalizeListenAccountIds(e?.xianyu_listen_account_ids).length>0||String(e?.xianyu_account_id||"").trim().slice(0,64)&&!String(e?.guest_cookie_header||"").trim()?"account":"guest"}

export function getTaskListenAccountIds(e){if($i(e)!=="account")return[];const t=e?.xianyu_listen_account_ids;if(Array.isArray(t)&&t.length){const o=normalizeListenAccountIds(t);if(o.length)return o}const r=String(e?.xianyu_account_id||"").trim().slice(0,64);return r?[r]:[]}

export function normalizeListenTaskIds(e){if(!Array.isArray(e))return[];const t=[];for(const r of e){const o=String(r||"").trim();!Z9.has(o)||t.includes(o)||t.push(o)}return t}
const Z9=new Set(["filterPersonal","filterAppraise","gameAccountInsurance","filterFreePostage","filterHighLevelYxpSeller","filterNew","inspectedPhone","filterOneKeyResell"]);

async function IC(){if(typeof window.api?.getXianyuMtopGuestCookieForSuggest=="function")return window.api.getXianyuMtopGuestCookieForSuggest();if(typeof window.api?.getGuestCookie=="function"){const e=await window.api.getGuestCookie({scope:"global"});return e?.ok?{ok:!0,cookie:e.cookie,updatedAt:e.updatedAt}:{ok:!1,cookie:"",msg:e?.error||"暂无游客登录状态"}}return{ok:!1,cookie:"",msg:"当前环境不支持"}}

async function p7(){if(typeof window.api?.listAccounts!="function"||typeof window.api?.getXianyuMtopCookieForTask!="function")return null;const e=await window.api.listAccounts();if(!e?.ok||!Array.isArray(e.items))return null;for(const t of e.items){if(t?.loginCheckSessionValid===!1)continue;const r=String(t?.id||"").trim();if(r)try{const o=await window.api.getXianyuMtopCookieForTask({mode:"account",accountId:r});if(o?.ok&&String(o.cookie||"").trim())return{ok:!0,cookie:String(o.cookie||"").trim(),source:"account_fallback",suggestSource:"account_fallback",accountId:r}}catch{}}return null}

export async function resolveListenCookie(e={}){let t=await IC();if(t?.ok&&String(t.cookie||"").trim())return{...t,cookie:String(t.cookie||"").trim(),suggestSource:String(t.source||"guest_snapshot")};const r=await p7();return r?.ok?r:{ok:!1,cookie:"",msg:String(t?.msg||"").trim()||"暂无联想用的登录状态，请先在任务页完成游客授权"}}

function y7(e={}){return e.allowListenAccountMultiTasks===!0}

export function getExcludedAccountIds(e,t,r={}){if(y7(r))return new Set;const o=r.onlyEnabledOthers!==!1,n=new Set;for(const i of e||[])if(!(t&&String(i?.id||"")===String(t))&&!(o&&!i?.enabled)&&String(i?.xianyu_mode||"").trim()==="account")for(const a of getTaskListenAccountIds(i))n.add(a);return n}

export async function toggleListenEnabled(e,t){const r=String(e||"").trim();if(!r)return{ok:!1,message:"无效监听"};try{return await FA({id:r,enabled:!!t},{custom:{silentError:!0}}),{ok:!0}}catch(o){const n=o?.data?.bizCode;return{ok:!1,message:String(o?.msg||o?.message||"保存失败").trim(),bizCode:n}}}
