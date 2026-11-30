import { http } from '@/api/client.js'

const Wr=[];for(let e=0;e<256;++e)Wr.push((e+256).toString(16).slice(1));
function R7(e,t=0){return(Wr[e[t+0]]+Wr[e[t+1]]+Wr[e[t+2]]+Wr[e[t+3]]+"-"+Wr[e[t+4]]+Wr[e[t+5]]+"-"+Wr[e[t+6]]+Wr[e[t+7]]+"-"+Wr[e[t+8]]+Wr[e[t+9]]+"-"+Wr[e[t+10]]+Wr[e[t+11]]+Wr[e[t+12]]+Wr[e[t+13]]+Wr[e[t+14]]+Wr[e[t+15]]).toLowerCase()}
let bf;const T7=new Uint8Array(16);
function F7(){if(!bf){if(typeof crypto>"u"||!crypto.getRandomValues)throw new Error("crypto.getRandomValues() not supported. See https://github.com/uuidjs/uuid#getrandomvalues-not-supported");bf=crypto.getRandomValues.bind(crypto)}return bf(T7)}
const D7=typeof crypto<"u"&&crypto.randomUUID&&crypto.randomUUID.bind(crypto),wb={randomUUID:D7};
function z7(e,t,r){e=e||{};const o=e.random??e.rng?.()??F7();if(o.length<16)throw new Error("Random bytes length must be >= 16");return o[6]=o[6]&15|64,o[8]=o[8]&63|128,R7(o)}
export function uuidv4(e,t,r){return wb.randomUUID&&!e?wb.randomUUID():z7(e)}

export function deepClone(e){try{return JSON.parse(JSON.stringify(e))}catch{return e}}

export const HYDRATE_FLAG="sxjk-local-accounts-hydrated";
export function isSxjkCloudMode(){return!0}

function qx(e){return http.get("/app/xy-sxjk/pcAccounts/list",{},e)}
function Gx(e,t){return http.post("/app/xy-sxjk/pcAccounts/remove",e,t)}
function AA(e,t){return http.post("/app/xy-sxjk/pcAccounts/syncCookies",e,t)}

function Xx(e){const t=e&&typeof e=="object"?e:{},r=String(t.id||"").trim(),o=String(t.phone||"").replace(/\D/g,"").slice(0,11),n=String(t.name||"").trim().slice(0,64),i=String(t.goofishNickname||"").trim().slice(0,120),a=String(t.goofishAvatar||"").trim().slice(0,512),s=t.loginCheckSessionValid===!1?"失效":t.loginCheckSessionValid===!0||t.hasXianyuSession?"有效":String(t.login_status||"未授权").trim().slice(0,32)||"未授权";return{id:r,client_id:r,account:o||n||r.slice(0,64),nickname:i||n||o||"",avatar:a,login_status:s,enabled:t.enabled!==!1&&t.enabled!==0&&t.enabled!=="0",sort_order:Number(t.sort_order)||0,remark:String(t.remark||"").trim().slice(0,200),goofishImRealtimeOk:t.goofishImRealtimeOk===!0}}

function WA(e){return/(?:^|;\s*)_m_h5_tk=/i.test(String(e||""))}
async function VA(e){const t=e.map(o=>String(o?.id||"").trim()).filter(Boolean),r=new Map;if(typeof window.api?.getXianyuMtopCookiesForSyncBatch=="function"&&t.length)try{const o=await window.api.getXianyuMtopCookiesForSyncBatch({accountIds:t});if(o?.ok&&Array.isArray(o.items)){for(const n of o.items){const i=String(n?.accountId||"").trim();i&&r.set(i,{ok:n?.ok===!0,cookie:String(n?.cookie||"").trim()})}return r}}catch{}if(typeof window.api?.getXianyuMtopCookieForTask!="function")return r;for(const o of t)try{const n=await window.api.getXianyuMtopCookieForTask({mode:"account",accountId:o});r.set(o,{ok:n?.ok===!0,cookie:n?.ok?String(n.cookie||"").trim():""})}catch{r.set(o,{ok:!1,cookie:""})}return r}

async function qA(e){if(!e.length)return{ok:!0,updated:0};let t=0;const r={custom:{silentError:!0}};for(let o=0;o<e.length;o+=rm){const n=e.slice(o,o+rm),i=await AA({items:n},r);t+=Number(i?.data?.updated)||n.length}return{ok:!0,updated:t}}

async function GA(e){const t=await window.api.listAccounts();let r=Array.isArray(t?.items)?t.items:[];const o=Array.isArray(e)&&e.length?new Set(e.map(a=>String(a||"").trim()).filter(Boolean)):null;if(o&&(r=r.filter(a=>o.has(String(a?.id||"").trim()))),!r.length)return{ok:!0,updated:0};const n=await VA(r),i=[];for(const a of r){const s=String(a?.id||"").trim();if(!s)continue;const l=Xx(a),c=n.get(s),d=c?.ok?String(c.cookie||"").trim():"",u=WA(d);u&&(l.login_status="有效");const p={client_id:s,login_status:l.login_status,synced_at:new Date().toISOString(),goofishImRealtimeOk:a?.goofishImRealtimeOk===!0,account:l.account,nickname:l.nickname,avatar:l.avatar};u&&(p.mtop_cookie=d),i.push(p)}return qA(i)}

let xs=null,ju=!1,gi,Uu=0;const HA=8e3,rm=100;let om=Promise.resolve();
function jA(e){const t=om.then(e,e);return om=t.then(()=>{},()=>{}),t}

export async function syncAccountsWithMain(e={}){if(typeof window.api?.listAccounts!="function")return{skipped:!0};const t=e.force===!0,r=Array.isArray(e.clientIds)?e.clientIds.map(i=>String(i||"").trim()).filter(Boolean):null,o=Date.now();if(xs){if(t)if(ju=!0,r?.length){if(gi||(gi=new Set),gi instanceof Set)for(const i of r)gi.add(i)}else gi=null;return xs}if(!t&&Uu>0&&o-Uu<HA)return{skipped:!0};let n=r;return xs=jA(async()=>{let i={ok:!0,updated:0};try{do{ju=!1;const a=gi;gi=void 0;let s=n;n=null,a===null?s=null:a instanceof Set&&a.size&&(s=[...new Set([...s||[],...a])]),i=await GA(s),Uu=Date.now()}while(ju);return i}catch(a){return console.warn("[sxjkCloud] syncCookies",a),{ok:!1,error:String(a?.message||a)}}finally{xs=null}}),xs}

export async function syncLocalAccountsToMain(){if(typeof window.api?.listAccounts!="function"||typeof window.api?.saveAccount!="function")return{skipped:!0,reason:"no_ipc"};let e=[];try{const l=await qx({custom:{silentError:!0}});e=Array.isArray(l?.items)?l.items:[]}catch(l){return console.warn("[sxjkCloud] hydrate 拉账号列表失败",l?.message||l),{ok:!1,created:0,error:String(l?.message||l)}}if(!e.length)return{ok:!0,created:0,updated:0};const t=await window.api.listAccounts(),r=Array.isArray(t?.items)?t.items:[],o=new Map(r.map(l=>[String(l?.id||"").trim(),l]).filter(([l])=>!!l)),n=[...e].sort((l,c)=>{const d=Number(l?.sort_order)||0,u=Number(c?.sort_order)||0;return d!==u?d-u:String(l?.id||l?.client_id||"").localeCompare(String(c?.id||c?.client_id||""))});let i=0,a=0;const s=[];for(const l of n){const c=String(l?.id||l?.client_id||"").trim();if(!c)continue;s.push(c);const d=String(l?.account||"").trim(),u=d.replace(/\D/g,"").slice(0,11),p=/^1\d{10}$/.test(u)?u:"",g=String(l?.nickname||"").trim().slice(0,120),f=String(l?.remark||"").trim().slice(0,200),h=String(l?.avatar||"").trim().slice(0,512),m=(g||d||c.slice(0,8)).slice(0,64);if(!o.has(c)){const w=await window.api.saveAccount({id:c,name:m,...p?{phone:p}:{},...f?{remark:f}:{}});w?.ok?(i+=1,o.set(c,w.account||{id:c}),typeof window.api.updateAccount=="function"&&(g||h)&&await window.api.updateAccount({id:c,...g?{goofishNickname:g}:{},...h?{goofishAvatar:h}:{}})):console.warn("[sxjkCloud] hydrate 建号失败",c,w?.error);continue}const v=o.get(c),b=g&&!String(v?.goofishNickname||"").trim()&&typeof window.api.updateAccount=="function",x=h&&!String(v?.goofishAvatar||"").trim()&&typeof window.api.updateAccount=="function";(b||x)&&(await window.api.updateAccount({id:c,...b?{goofishNickname:g}:{},...x?{goofishAvatar:h}:{}}),a+=1)}if(typeof window.api.setAccountOrder=="function"&&s.length){const l=new Set(s),c=[...o.keys()].filter(u=>u&&!l.has(u)),d=[...s,...c];try{const u=await window.api.setAccountOrder({ids:d});u?.ok||console.warn("[sxjkCloud] hydrate 排序未应用",u?.error)}catch(u){console.warn("[sxjkCloud] hydrate 排序异常",u?.message||u)}}if(i>0||a>0)try{window.dispatchEvent(new CustomEvent(HYDRATE_FLAG,{detail:{created:i,patched:a,total:s.length}}))}catch{}return console.info("[sxjkCloud] hydrate 本机账号",{created:i,patched:a,cloud:s.length}),{ok:!0,created:i,patched:a,cloud:s.length}}

/** 冷启动：本机分区无登录态、云端有含 unb 的 mtop_cookie 时补回分区 */
export async function restoreAccountLoginFromCloud(){if(typeof window.api?.listAccounts!="function"||typeof window.api?.restoreAccountPartitionLogin!="function")return{skipped:!0};const e=await window.api.listAccounts(),t=(Array.isArray(e?.items)?e.items:[]).filter(a=>String(a?.id||"").trim()&&a?.hasXianyuSession!==!0);if(!t.length)return{ok:!0,restored:0};let r=[];try{const a=await qx({custom:{silentError:!0}});r=Array.isArray(a?.items)?a.items:[]}catch(a){return console.warn("[sxjkCloud] 恢复登录态：拉云端账号失败",a?.message||a),{ok:!1,restored:0}}const o=new Map(r.map(a=>[String(a?.id||a?.client_id||"").trim(),String(a?.mtop_cookie||"").trim()]));let n=0;for(const a of t){const i=String(a.id).trim(),s=o.get(i)||"";if(!/(?:^|;\s*)unb=/i.test(s))continue;try{const l=await window.api.restoreAccountPartitionLogin({accountId:i,cookieHeader:s});l?.restored&&(n+=1)}catch(l){console.warn("[sxjkCloud] 恢复登录态失败",i,l?.message||l)}}return{ok:!0,restored:n}}

export async function syncAccountWithMain(e){return await Gx({id:String(e||"").trim()},{custom:{silentError:!0}}),{ok:!0}}
export async function syncAccountsByIds(e){const t=[...new Set((Array.isArray(e)?e:[]).map(r=>String(r||"").trim()).filter(Boolean))].slice(0,200);return t.length?(await Gx({ids:t},{custom:{silentError:!0}}),{ok:!0,deleted:t.length}):{ok:!0,deleted:0}}

export const SESSION_CHECKED_FLAG="sxjk-accounts-session-checked";

const gl=new Map;
export async function clearAccountCacheAndSync(e){const t=String(e||"").trim();if(t&&(gl.delete(t),!(typeof window>"u"||typeof window.api?.updateAccount!="function")))try{await window.api.updateAccount({id:t,clearMtopRisk:!0})}catch(r){console.warn("[全局账号风控] 清除账号标记失败",t,r?.message||r)}}
