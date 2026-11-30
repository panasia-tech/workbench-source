import { normalizeErrorMsg as xt } from '@/utils/format.js'
import { classifyListenError as Sp } from '@/utils/error.js'
import { getGlobalMessage as An } from '@/api/client.js'

const Qn="已打开闲鱼验证窗口：请把滑块拖到最右边完成验证，然后关闭该窗口。";
const QA="sxjk-grab-log-appended";

function ZA(e){return Array.isArray(e)?e.map(t=>({...t,error:t?.ok?"":xt(t?.error||t?.msg||"")})):[]}

function JA(e,{itemId:t,body:r}){return{ok:!!e.ok,itemId:String(e.itemId||t),title:String(e.title||r?.title||r?.item?.title||"").trim(),price:String(e.price||r?.price||r?.item?.price||"").trim(),orderId:String(e.orderId||"").trim(),multiSku:!!e.multiSku,skuResults:ZA(e.skuResults),error:e.ok?"":xt(e.error||e.msg||""),msg:xt(e.msg||""),sliderVerifyOpened:e.sliderVerifyOpened===!0,itemPageOpened:e.itemPageOpened===!0,failedStep:String(e.failedStep||"").trim(),failedApi:String(e.failedApi||"").trim(),riskStepLabel:String(e.riskStepLabel||"").trim(),captchaTried:e.captchaTried===!0,captchaOk:e.captchaOk===!0,captchaScope:String(e.captchaScope||"").trim(),debugSteps:Array.isArray(e.debugSteps)?e.debugSteps:[]}}

async function sm(e,t){if(t.ok||!t.error||t.sliderVerifyOpened||t.itemPageOpened||typeof window>"u"||typeof window.api?.sxjkAssistLockOrderRiskVerify!="function")return t;const r=String(e?.accountId||"").trim(),o=String(e?.itemId||t?.itemId||"").trim();if(!r||!o)return t;try{const n=await window.api.sxjkAssistLockOrderRiskVerify({accountId:r,itemId:o,errText:t.error});if(n?.sliderVerifyOpened||n?.itemPageOpened){const i=String(t.riskStepLabel||"").trim(),a=i?`（风控接口：${i}）`:"";return{...t,sliderVerifyOpened:!0,itemPageOpened:!0,error:n.hint||`已打开闲鱼验证窗口${a}：请拖动滑块完成验证后关闭窗口，再重新锁单。`}}}catch(n){console.warn("[sxjkBackendMiaopai] lock order risk assist",n?.message||n)}return t}
function eE(){try{window.dispatchEvent(new CustomEvent(QA,{detail:{}}))}catch{}}

export function canConfirmBuyMiaopai(){return typeof window<"u"&&typeof window.api?.goofishMiaopaiConfirmBuy=="function"}

export async function confirmBuyMiaopai(e){const t=String(e?.accountId||"").trim(),r=String(e?.itemId||"").trim(),o=e?.grabLog&&typeof e.grabLog=="object"?e.grabLog:{};if(!canConfirmBuyMiaopai())return{ok:!1,itemId:r,title:String(e?.title||e?.item?.title||"").trim(),price:String(e?.price||e?.item?.price||"").trim(),orderId:"",multiSku:!1,skuResults:[],error:"当前环境不支持锁单"};let n;try{n=await window.api.goofishMiaopaiConfirmBuy({accountId:t,itemId:r,title:e?.title||e?.item?.title,price:e?.price||e?.item?.price,item:e?.item,taskId:String(e?.taskId||o.taskId||"").trim(),keyword:String(e?.keyword||o.keyword||"").trim(),city:String(e?.city||o.city||e?.item?.city||"").trim(),pic:String(e?.pic||o.pic||e?.item?.pic||(Array.isArray(e?.item?.pics)?e.item.pics[0]:"")||"").trim(),skipGrabLog:e?.skipGrabLog===!0,deliverId:String(e?.deliverId||e?.deliver_id||"").trim()})}catch(a){const s={ok:!1,itemId:r,title:String(e?.title||e?.item?.title||"").trim(),price:String(e?.price||e?.item?.price||"").trim(),orderId:"",multiSku:!1,skuResults:[],error:xt(a?.message||a)};return sm(e,s)}const i=await sm(e,JA(n||{},{itemId:r,body:e}));return e?.skipGrabLog!==!0&&eE(),i}

export function canSendDingtalkMarkdown(){return typeof window.api?.sendDingtalkMarkdown=="function"}
export async function sendDingtalkMarkdown(e){const t=window.api?.sendDingtalkMarkdown;return typeof t!="function"?{success:!1,error:"当前环境无法发钉钉"}:t(e)}

export function notifyListenStepResult(e={}){const t=e.r&&typeof e.r=="object"?e.r:{},r=Math.floor(Number(e.stepIndex))||0,o=String(e.prefix||"").trim(),n=e.messageApi??An();if(t.imPageOpened||t.sliderVerifyOpened){const l=`${Qn} 完成后可在钉钉再点一次打招呼。`;return n?.warning?.(l,{duration:8e3}),"verify_opened"}const i=r>0?`第 ${r} 条`:"打招呼",a=Sp(t.msg)||String(t.msg||"未知错误"),s=o?`${o}${i}发送失败：${a}`:`${i}发送失败：${a}`;return n?.warning?.(s,{duration:5e3}),"failed"}

export function notifyLockOrderResult(e={}){const t=e.r&&typeof e.r=="object"?e.r:{},r=e.messageApi??An(),o=String(t.orderId||"").trim(),n=!!t.captchaTried;let i=o?`锁单成功，订单 ${o}`:String(t.msg||"锁单成功").trim()||"锁单成功";n&&(i+="（已自动过滑块）"),r?.success?.(i,{duration:4e3})}
export function notifyListenStatus(e={}){const t=e.r&&typeof e.r=="object"?e.r:{},r=String(e.prefix||"").trim(),o=e.messageApi??An();if(t.itemPageOpened||t.sliderVerifyOpened){const u=String(t.riskStepLabel||"").trim(),p=u?`（风控接口：${u}）`:"",g=`${Qn}${p} 验证通过后请再点一次锁单。`;return o?.warning?.(g,{duration:8e3}),"verify_opened"}let n=xt(t.error||t.msg)||"锁单未完成";/FAIL_SYS_TOKEN|TOKEN_EXOIRED|TOKEN_EXPIRED|TOKEN_EMPTY|令牌过期/i.test(n)&&(n="闲鱼登录已过期，请到「账号管理」重新登录后再锁单");const i=String(t.riskStepLabel||"").trim(),a=String(t.failedApi||"").trim(),s=!!t.captchaTried,l=!!t.captchaOk,c=[];r&&c.push(r.replace(/[:：]\s*$/,"")),c.push(n);const d=[];return i?d.push(`风控接口：${i}`):String(t.failedStep||"").trim()&&d.push(`失败步骤：${String(t.failedStep).trim()}`),a&&d.push(`接口：${a}`),s&&d.push(l?"已自动过滑块仍失败":"自动过滑块未成功"),d.length&&c.push(`（${d.join("；")}）`),o?.warning?.(c.join(""),{duration:6e3}),"failed"}
