import { http } from "@/api/client.js";

function kA(e){return http.get("/app/xy-sxjk/deviceTaskLimit",{_t:Date.now()},e)}

const D0=24;
function Ta(e){if(typeof e=="number"&&Number.isInteger(e)&&e>0)return e;if(typeof e=="string"&&/^\d+$/.test(e.trim())){const t=parseInt(e.trim(),10);if(Number.isInteger(t)&&t>0)return t}return null}
function VW(e){if(!Array.isArray(e)||!e.length)return null;const t=new Map,r=new Map,o=new Map,n=new Map;for(const i of e){const a=Ta(i?.value);if(a==null)continue;const s=i.children;if(!Array.isArray(s)||s.length<2)continue;const l=s[0]?.value;if(typeof l!="string"||!/^p:\d+$/.test(l.trim()))continue;const c=l.trim(),d=new Set;for(let u=1;u<s.length;u++){const p=s[u],g=Ta(p?.value);if(g==null)continue;d.add(g),r.set(g,a);const f=p.children;if(!Array.isArray(f)||f.length<1)continue;const h=new Set;for(let m=1;m<f.length;m++){const v=Ta(f[m]?.value);v!=null&&(h.add(v),t.set(v,g))}o.set(g,h)}n.set(a,{pKey:c,pKeyLabel:String(s[0]?.label||""),cityIds:d})}return!t.size&&!n.size?null:{areaToCity:t,cityToProv:r,cityToAreas:o,provToData:n}}
function Q9(e){return typeof e=="number"&&Number.isInteger(e)?e:typeof e=="string"&&/^\d+$/.test(e.trim())?parseInt(e.trim(),10):null}
function Dh(e){if(!Array.isArray(e))return[];const t=[],r=new Set;for(const o of e){if(typeof o=="string"){const i=o.trim();if(/^p:\d+$/.test(i)||/^c:\d+$/.test(i)){if(r.has(i))continue;if(r.add(i),t.push(i),t.length>=D0)break}continue}const n=typeof o=="number"&&Number.isInteger(o)?o:parseInt(o,10);if(!(!Number.isFinite(n)||n<=0)&&!r.has(n)&&(r.add(n),t.push(n),t.length>=D0))break}return t}
function eH(e,t){const r=Dh(e);if(!r.length||!t)return{provId:null,scope:null,cityId:null,areaIds:[]};const o=r[0];if(typeof o=="string"&&/^p:\d+$/.test(o))return{provId:parseInt(o.slice(2),10),scope:"province",cityId:null,areaIds:[]};if(typeof o=="string"&&/^c:\d+$/.test(o)){const s=parseInt(o.slice(2),10);return{provId:t.cityToProv.get(s)??null,scope:"city",cityId:s,areaIds:[]}}const n=[];let i=null;for(const s of r){const l=Q9(s);if(l==null||!t.areaToCity.has(l))continue;const c=t.areaToCity.get(l);if(i==null)i=c;else if(i!==c){n.length=0;break}n.push(l)}return!n.length||i==null?{provId:null,scope:null,cityId:null,areaIds:[]}:{provId:t.cityToProv.get(i)??null,scope:"areas",cityId:i,areaIds:n}}
function qW(e,t){if(!e||!t)return[];const{scope:r,provId:o,cityId:n,areaIds:i}=e;if(r==="province"&&o!=null){const a=t.provToData.get(o);return a?[a.pKey]:[]}return r==="city"&&n!=null?[`c:${n}`]:r==="areas"&&Array.isArray(i)&&i.length?i.slice(0,D0):[]}
function tH(e,t){return!Array.isArray(e)||t==null?null:e.find(r=>Ta(r?.value)===t)||null}
function rH(e){if(!e||!Array.isArray(e.children))return[];const t=[];for(let r=1;r<e.children.length;r++){const o=e.children[r],n=Ta(o?.value);if(n==null)continue;const i=o.children,a=Array.isArray(i)&&i[0]?.value!=null?String(i[0].label||`全${o.label}`):`全${o.label}`,s=[];if(Array.isArray(i))for(let l=1;l<i.length;l++){const c=Ta(i[l]?.value);c!=null&&s.push({id:c,label:String(i[l].label||"")})}t.push({id:n,label:String(o.label||""),cityAllLabel:a,areas:s})}return t}
function GW(e,t,r){const o=Dh(t);if(!o.length)return"";const n=eH(o,r),i=tH(e,n.provId),a=i?.label||"";if(!a)return"";if(n.scope==="province")return r?.provToData?.get(n.provId)?.pKeyLabel||`全省·${a}`;const l=rH(i).find(d=>d.id===n.cityId),c=l?.label||"";if(n.scope==="city")return l?.cityAllLabel||`全${c}`||`${c}·${a}`;if(n.scope==="areas"&&n.areaIds.length){const d=n.areaIds.map(u=>l?.areas?.find(p=>p.id===u)?.label||"").filter(Boolean);if(n.areaIds.length===1){const u=d[0]||"";return u?`${u}·${c}·${a}`:`${c}·${a}`}if(d.length){const u=d.join("、");return c&&a?`${u}·${c}·${a}`:c?`${u}·${c}`:u}return`${c}·${a}（${n.areaIds.length}个区县）`}return""}
const RC=Object.freeze({limited:!1,maxEnabledTotal:null,policyExpiresAt:null,remark:"",enabledListenCount:0,enabledShopCount:0,enabledTotal:0,overLimit:!1});
function yb(e){return e?.enabled===!0||e?.enabled===1||e?.enabled==="1"}function I7(e,t){const r=Array.isArray(e)?e:[],o=Array.isArray(t)?t:[],n=r.filter(yb).length,i=o.filter(yb).length;return{enabledListenCount:n,enabledShopCount:i,enabledTotal:n+i}}function P7(e,t){const r=e&&typeof e=="object"?e:{...RC},o=t&&typeof t=="object"?t:{enabledListenCount:0,enabledShopCount:0},n=!0,i=n?o.enabledListenCount:Math.max(Number(r.enabledListenCount)||0,Number(o.enabledListenCount)||0),a=n?o.enabledShopCount:Math.max(Number(r.enabledShopCount)||0,Number(o.enabledShopCount)||0),s=i+a,l=r.maxEnabledTotal!=null&&Number.isFinite(Number(r.maxEnabledTotal))?Number(r.maxEnabledTotal):null;return{...r,enabledListenCount:i,enabledShopCount:a,enabledTotal:s,overLimit:r.limited&&l!=null?s>l:!!r.overLimit}}async function B7(e={}){const t=await $7(),r=I7(e.listenTasks,e.shopMonitors);return P7(t,r)}async function $7(){try{const e=await kA({custom:{silentError:!0}});return{limited:e?.limited===!0,maxEnabledTotal:e?.maxEnabledTotal!=null&&Number.isFinite(Number(e.maxEnabledTotal))?Number(e.maxEnabledTotal):null,policyExpiresAt:e?.policyExpiresAt||null,remark:String(e?.remark||"").trim(),enabledListenCount:Number(e?.enabledListenCount)||0,enabledShopCount:Number(e?.enabledShopCount)||0,enabledTotal:Number(e?.enabledTotal)||0,overLimit:e?.overLimit===!0,isSystemDefault:e?.isSystemDefault===!0}}catch{return{...RC}}}async function U0({delta:e=1,listenTasks:t,shopMonitors:r}={}){const o=await B7({listenTasks:t,shopMonitors:r});return!o.limited||o.maxEnabledTotal==null?{ok:!0}:o.enabledTotal+(Number(e)||0)>o.maxEnabledTotal?{ok:!1,bizCode:"TASK_LIMIT_EXCEEDED",message:`同时运行已达上限（${o.enabledTotal}/${o.maxEnabledTotal}），请先暂停其它任务；暂停中的任务点「立即检查」也占名额`}:{ok:!0}}
function cV(e){if(!e?.limited||e.maxEnabledTotal==null)return"";let t=`运行中 ${e.enabledTotal}/${e.maxEnabledTotal}`;if(e.isSystemDefault&&(t+="（默认上限）"),e.policyExpiresAt){const r=new Date(e.policyExpiresAt);if(!Number.isNaN(r.getTime())){const o=r.getFullYear(),n=String(r.getMonth()+1).padStart(2,"0"),i=String(r.getDate()).padStart(2,"0");t+=`（上限至 ${o}-${n}-${i}）`}}return e.overLimit&&(t+=" · 已超出，请暂停部分任务"),t}function dV(e){return!e?.limited||e.maxEnabledTotal==null?!1:e.enabledTotal>=e.maxEnabledTotal}
export {
  D0 as MAX_AREA_TOKENS,
  VW as buildDivisionIndex,
  Dh as normalizeAreaTokens,
  eH as parseAreaSelection,
  qW as resolveAreaKeys,
  tH as findAreaNode,
  rH as collectAreaChildren,
  GW as resolveAreaLabel,
  I7 as summarizeUsage,
  P7 as buildLimitView,
  B7 as fetchLimitState,
  U0 as canEnableMore,
  cV as formatLimitSummary,
  dV as isLimitReached
};
