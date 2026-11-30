import { getSellerBlacklistKeys as _A } from '@/api/xySxjk.js'

let ii={sellerKeys:[],sellerKeyRows:[],loadedAt:0},Nh=new Set,Zs=0,Ca=null;
const L0=new Set;

function cC(){for(const e of L0)try{e()}catch{}}

function dC(e,t){const r=Array.isArray(e)?e.map(o=>String(o||"").trim()).filter(Boolean):[];return Array.isArray(t)&&t.length?t.map(o=>{const n=String(o?.sellerKey??"").trim();if(!n)return null;const i=String(o?.nick??"").trim();return i?{sellerKey:n,nick:i}:{sellerKey:n}}).filter(Boolean):r.map(o=>({sellerKey:o}))}

function MH(e){if(!Array.isArray(e))return[];const t=[],r=new Set;for(const o of e){const n=String(o?.userId??"").trim();!n||r.has(n)||(r.add(n),t.push(n))}return t}

function NH(e){Nh=new Set((Array.isArray(e)?e:[]).map(t=>String(t||"").trim()).filter(Boolean))}

function Bc(e={}){const t=Array.isArray(e.sellerKeys)?e.sellerKeys.map(o=>String(o||"").trim()).filter(Boolean):[],r=dC(t,e.sellerKeyRows);ii={sellerKeys:[...t],sellerKeyRows:[...r],loadedAt:Date.now()},NH(t),cC()}

export function getCachedSellerKeys(){return Nh}

async function UH(){let e=[],t=[];try{const r=await _A({custom:{silentError:!0}});e=Array.isArray(r?.sellerKeys)?r.sellerKeys.map(o=>String(o||"").trim()).filter(Boolean):[],t=dC(e,r?.sellerKeyRows)}catch{e=[],t=[]}if(!e.length&&typeof window.api?.getAppConfig=="function")try{const r=await window.api.getAppConfig();r?.ok&&r.config&&(e=MH(r.config.sxjkSellerBlacklist),t=e.map(o=>({sellerKey:o})))}catch{}return{sellerKeys:e,sellerKeyRows:t}}

export async function loadSellerBlacklist(e={}){if(Ca)return Ca;const t=Zs;return Ca=(async()=>{try{for(let r=0;r<5;r+=1){if(t!==Zs&&!e.force)return;const{sellerKeys:o,sellerKeyRows:n}=await UH();if(!(t!==Zs&&!e.force)){Bc({sellerKeys:o,sellerKeyRows:n});break}}}finally{Ca=null}})(),Ca}
function fC(){Zs+=1,loadSellerBlacklist({force:!0})}

export function applySellerBlacklistPatch(e={}){if(!e||typeof e!="object")return;const t=String(e.patch||"").trim();if(!t&&Array.isArray(e.sellerKeys)){Bc(e);return}if(t==="refresh"){fC();return}if(t==="full"){Array.isArray(e.sellerKeys)&&Bc(e);return}if(t==="delta"){const r=new Set((Array.isArray(e.removed)?e.removed:[]).map(s=>String(s||"").trim()).filter(Boolean));let o=[...ii.sellerKeys],n=[...ii.sellerKeyRows];r.size&&(o=o.filter(s=>!r.has(s)),n=n.filter(s=>!r.has(String(s?.sellerKey||"").trim())));const i=Array.isArray(e.added)?e.added:[],a=new Set(o);for(const s of i){const l=String(s?.sellerKey??"").trim();if(!l||a.has(l))continue;a.add(l),o.push(l);const c=String(s?.nick??"").trim();n.push(c?{sellerKey:l,nick:c}:{sellerKey:l})}Bc({sellerKeys:o,sellerKeyRows:n})}}

function qf(e){const t=String(e??"").trim();return!t||t.length>20?!1:/^\d{6,20}$/.test(t)}
function Il(e){const t=String(e?.sellerPlainUserId??"").trim();if(qf(t))return t;const r=String(e?.sellerUserId??"").trim();return qf(r)?r:""}

export function pickSellerBlacklistId(e){if(Il(e))return"";const t=String(e?.sellerBlacklistId||e?.sellerUserId||"").trim().slice(0,256);return!t||/^\d{6,20}$/.test(t)?"":t}
