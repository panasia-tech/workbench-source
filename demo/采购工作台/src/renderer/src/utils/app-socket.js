import { io as wc } from 'socket.io-client'
import * as rl from 'crypto-js'
import { http, triggerIpBlockGate } from '@/api/client.js'
import { APP_PRODUCT as si } from '@/utils/constants.js'
import { getApiBase } from '@/utils/api-base.js'
import { normalizeErrorMsg as xt } from '@/utils/format.js'
import { canConfirmBuyMiaopai as Sd, confirmBuyMiaopai as mp, notifyLockOrderResult as wy, notifyListenStatus as yy } from '@/utils/notify.js'

let Xr=null,Gf="";const Kf=new Set;let Wi=null,Na=0;
function Cp(e){for(const t of Kf)try{t(e)}catch{}}
function kp(e){return typeof e!="function"?()=>{}:(Kf.add(e),e(!!Xr?.connected),()=>{Kf.delete(e)})}

function r4(){return getApiBase()}

function gp(){const e="0";if(String(e).trim()==="")return!1;const t=String(e).trim().toLowerCase();return t==="1"||t==="true"||t==="yes"||t==="on"}
function SA(e){return!gp()||!e||typeof e!="object"||e.xSocketEncrypted!==1&&e.xSocketEncrypted!=="1"?e:Uf({payload:typeof e.payload=="string"?e.payload:""},{"X-Response-Encrypted":"1"})}
function Uf(e,t){if(!gp())return e;const r=t?.["x-response-encrypted"]??t?.["X-Response-Encrypted"];if(String(r)!=="1")return e;const o="qyJz7W5jGtVqKmXw";if(String(o).trim()==="")return console.warn("[apiCrypto] 收到 X-Response-Encrypted: 1 但未配置 VITE_API_ENC_SECRET，跳过解密"),e;const n=typeof e=="string"?e:e&&typeof e=="object"&&typeof e.payload=="string"?e.payload:null;if(n==null)return console.warn("[apiCrypto] 加密响应体需为 string 或 { payload: string }"),e;try{const i=rl.AES.decrypt(n,String(o).trim()).toString(rl.enc.Utf8);if(!i)throw new Error("解密结果为空，请确认 VITE_API_ENC_SECRET 与后端一致且密文为 CryptoJS 默认格式");return JSON.parse(i)}catch(i){throw console.error("[apiCrypto] 响应解密失败",i),new Error("接口响应解密失败")}}

function Sy(e){try{return SA(e)}catch(t){throw console.warn("[AppSocket] 推送解密失败",t),t}}
function o4(e){try{const t=Sy(e);if(!t||typeof t!="object")return;Wi=t,Na=Date.now(),t.code==="IP_BLOCKED"&&(Wi=null,Na=0,Cy())}catch{}}
function um(e){const t=Sy(e);if(!t||typeof t!="object")throw new Error("INVALID_ENVELOPE");if(t.code!==200){const r=new Error(t.msg||"请求失败");throw r.code=t.code,r.data=t.data,r}return t.data}

function Cy(){invalidateCheckDeviceSocketCache(),Promise.resolve().then(()=>({triggerIpBlockGate:triggerIpBlockGate})).then(({triggerIpBlockGate:e})=>{e({code:"IP_BLOCKED"})}).catch(()=>{})}

function bindAppSocketHandlers(e,t){e.on("app:user:checkDeviceCode",o4),e.on("app:user:ipBlocked",()=>{Cy()}),e.on("app:user:banState",o=>{if(invalidateCheckDeviceSocketCache(),!(typeof window>"u"))try{window.dispatchEvent(new CustomEvent("app-device-ban-state",{detail:o}))}catch{}}),e.on("app:sxjk:sellerBlacklistUpdated",o=>{if(!(typeof window>"u"))try{window.dispatchEvent(new CustomEvent("sxjk-seller-blacklist-updated",{detail:o}))}catch{}}),e.on("app:sxjk:navMenuUpdated",o=>{if(!(typeof window>"u"))try{window.dispatchEvent(new CustomEvent("sxjk-nav-menu-updated",{detail:o}))}catch{}}),e.on("app:sxjk:pageNoticeUpdated",o=>{if(!(typeof window>"u"))try{window.dispatchEvent(new CustomEvent("sxjk-page-notice-updated",{detail:o}))}catch{}}),e.on("app:sxjk:pushNotification",o=>{if(!(typeof window>"u"))try{window.dispatchEvent(new CustomEvent("sxjk-push-notification",{detail:o}))}catch{}}),e.on("app:sxjk:listenTaskQuickCmd",o=>{if(typeof window>"u")return;String(o?.cmd||"").trim().toLowerCase()==="lock_order"&&t4(o);try{window.dispatchEvent(new CustomEvent("sxjk-listen-task-quick-cmd",{detail:o}))}catch{}});const r=()=>{Cp(!!e.connected)};e.on("connect",()=>{console.info("[AppSocket] 已连接",t),r(),e.emit("device:requestCheck"),a4(e)}),e.on("disconnect",o=>{console.info("[AppSocket] 断开",o),r()}),e.on("connect_error",o=>{console.warn("[AppSocket] connect_error",o?.message||o),r()})}

export function fetchCheckDeviceCodeViaSocket({timeoutMs:e=15e3,allowCache:t=!0}={}){return new Promise((r,o)=>{const n=getAppPresenceSocket();if(!n){o(new Error("NO_SOCKET"));return}if(t&&Wi&&Date.now()-Na<8e3)try{r(um(Wi));return}catch(d){o(d);return}let a=!1;const s=d=>{if(!a)try{const u=um(d);a=!0,clearTimeout(l),n.off("app:user:checkDeviceCode",s),r(u)}catch(u){a=!0,clearTimeout(l),n.off("app:user:checkDeviceCode",s),o(u)}},l=setTimeout(()=>{a||(a=!0,n.off("app:user:checkDeviceCode",s),o(new Error("SOCKET_CHECK_TIMEOUT")))},e);n.on("app:user:checkDeviceCode",s);const c=()=>n.emit("device:requestCheck");n.connected?c():n.once("connect",c)})}

export function disconnectAppPresenceSocket(){Xr&&(Xr.removeAllListeners(),Xr.disconnect(),Xr=null,Gf=""),Wi=null,Na=0,Cp(!1)}
export function getAppPresenceSocket(){return Xr}
export function invalidateCheckDeviceSocketCache(){Wi=null,Na=0}

let Vl=0;
function a4(e,t=400){Vl&&clearTimeout(Vl),Vl=setTimeout(()=>{Vl=0;try{e?.connected&&e.emit("device:requestPushNotifications")}catch{}},t)}

export function requestPushNotificationFlush(){const e=getAppPresenceSocket();e?.connected&&e.emit("device:requestPushNotifications")}

const Vu=new Set;

async function e4(e,t){const r=String(e||"").trim(),o=String(t||"").trim();if(r){const n=await Yx();if(n?.ok&&Array.isArray(n.tasks)){const i=n.tasks.find(a=>String(a?.id||"").trim()===r);if(i)return i}}return{id:r,keyword:o}}

function Kx(e){return http.get("/app/xy-sxjk/pcListenTasks/list",{},e)}

async function Yx(){try{const e=await Kx({custom:{silentError:!0}});return{ok:!0,tasks:Array.isArray(e?.items)?e.items:[]}}catch(e){const t=String(e?.msg||e?.message||e||"").trim();return{ok:!1,tasks:[],error:t||"读取云端任务失败"}}}

function ol(e,t,r={}){return XE(e,t,r)}

async function qu(e,t){try{const r=String(e?.taskId||"").trim(),o=String(e?.keyword||"").trim(),n=String(e?.accountId||"").trim(),i=String(e?.itemId||t?.itemId||"").trim(),a=!!t?.ok,s=await e4(r,o);await ol(s,[{ok:a,itemId:i,accountId:n,title:String(t?.title||e?.title||"").trim(),price:String(t?.price||e?.price||"").trim(),orderId:String(t?.orderId||"").trim(),error:a?"":xt(t?.error||t?.msg||"锁单未完成")}],{kind:"listen",keyword:o||String(s?.keyword||"").trim(),accountId:n})}catch(r){console.warn("[sxjkLockOrder] 锁单结果钉钉推送失败",r?.message||r)}}

async function t4(e){const t=String(e?.accountId||"").trim(),r=String(e?.itemId||"").trim();if(!t||!r)return{ok:!1,error:"缺少账号或商品 ID"};if(!Sd())return{ok:!1,error:"当前环境不支持锁单"};const o=`${t}:${r}`;if(Vu.has(o))return{ok:!1,error:"该商品锁单正在进行"};Vu.add(o);try{const n=await mp({accountId:t,itemId:r,title:e?.title,price:e?.price,grabLog:{keyword:String(e?.keyword||"").slice(0,120),taskId:String(e?.taskId||"").slice(0,64),city:String(e?.city||"").slice(0,48),pic:String(e?.pic||"").slice(0,512)}}),i=xt(n?.error||n?.msg||"");return n?.ok?(console.info("[sxjkLockOrder] 钉钉锁单成功",r,n?.orderId||""),wy({r:{...n,msg:String(n?.orderId||"").trim()?`钉钉锁单成功，订单 ${String(n.orderId).trim()}`:"钉钉锁单成功"}}),qu(e,n),{ok:!0,orderId:String(n?.orderId||"").trim()}):(console.warn("[sxjkLockOrder] 钉钉锁单失败",r,i),yy({r:{...n,error:i}}),qu(e,{...n,ok:!1,itemId:r,error:i||"锁单未完成"}),{ok:!1,error:i||"锁单未完成"})}catch(n){const i=xt(n?.msg||n?.message||n)||"锁单异常";return console.warn("[sxjkLockOrder] 执行异常",r,i),qu(e,{ok:!1,itemId:r,title:e?.title,price:e?.price,orderId:"",error:i}),{ok:!1,error:i}}finally{Vu.delete(o)}}

export function ensureAppPresenceSocket(e,t=""){if(!e||typeof e!="string")return null;const r=e.trim().toUpperCase();if(!/^[0-9A-F]{32}$/.test(r))return console.warn("[AppSocket] 设备码格式异常，跳过连接"),null;if(Xr&&Gf===r&&Xr.connected)return Xr;Xr&&(Xr.removeAllListeners(),Xr.disconnect(),Xr=null,Cp(!1)),Gf=r,Wi=null,Na=0;const o=r4();return Xr=wc(o,{path:"/socket.io/",transports:["websocket","polling"],reconnection:!0,reconnectionAttempts:1/0,reconnectionDelay:1500,reconnectionDelayMax:2e4,auth:n=>{const i={device_code:r,app_product:si,app_version:String(t||"").trim(),token:String(import.meta.env.VITE_API_TOKEN||"").trim()},a="Rm8vXq2YwLcNzKgTeHsUdPb";if(String(a).trim()!==""){const s=String(Math.floor(Date.now()/1e3)),l=`SOCKET|${s}|${String(a).trim()}`;i.appReqTs=s,i.appReqSign=rl.MD5(l).toString()}n(i)}}),bindAppSocketHandlers(Xr,o),Xr}
