const oC=120,Vd=80,ub=1600,nC=/[|｜，,、；;\r\n]+/u;
function bo(e){let t=String(e??"");try{t=t.normalize("NFKC")}catch{}return t.toLowerCase().replace(/\s+/gu,"")}
function lC(e){const t=String(e??"").trim();if(!t)return[];const r=new Set,o=[];for(const n of t.split(nC)){const i=n.trim();if(!i||i.length>oC)continue;const a=OH(i);if(!(!a||r.has(a))&&(r.add(a),o.push(i),o.length>=Vd))break}return o}
function OH(e){return bo(e)}
function rd(e){return e.length?e.join("|"):""}
function YW(e,t){const r=new Set,o=[];for(const n of[e,t])for(const i of lC(n)){const a=i.toLowerCase();if(!r.has(a)&&(r.add(a),o.push(i),o.length>=Vd))return rd(o)}return rd(o)}
function QW(e,t){const r=new Set,o=[];for(const n of[e,t])for(const i of lC(n)){const a=i.toLowerCase();if(!r.has(a)&&(r.add(a),o.push(i),o.length>=Vd))return rd(o)}return rd(o)}
const q7=16;
function W0(e,t){const r=[],o=new Set;if(Array.isArray(e))for(const n of e){const i=String(n??"").trim().slice(0,64);if(!(!i||o.has(i))&&(o.add(i),r.push(i),r.length>=q7))break}if(!r.length){const n=String(t??"").trim().slice(0,64);n&&r.push(n)}return r.sort((n,i)=>n.localeCompare(i)),r}
function MC(e){const t=W0(e?.miaopai_account_ids,"");return t.length?t:W0([],e?.miaopai_account_id)}
function fV(e){return MC(e)[0]||""}
function rE(e){let t=String(e||"").trim().slice(0,512);return t?(t.startsWith("//")&&(t=`https:${t}`),t.startsWith("http://")&&!/^http:\/\/(127\.0\.0\.1|localhost)/i.test(t)&&(t=`https://${t.slice(7)}`),t):""}
function Vf(e){return rE(e)}
function oE(e){const t=String(e||"").trim().toLowerCase();return t.startsWith("/evidence/")||t.startsWith("/media/")?!0:!/^https?:\/\//.test(t)||t.includes("//gw.alicdn.com/")||t.startsWith("https://gw.alicdn.com/")?!1:!!(t.includes("img.alicdn.com/bao/uploaded/")||t.includes("/bao/uploaded/"))}
function lm(e){const t=[],r=new Set;for(const o of e){const n=Vf(o);!n||!oE(n)||r.has(n)||(r.add(n),t.push(n))}return t}
function ta(e){const t=[],r=new Set;if(Array.isArray(e?.pics))for(const n of e.pics){const i=Vf(n);!i||r.has(i)||(r.add(i),t.push(i))}const o=Vf(e?.pic);if(o){const n=t.filter(i=>i!==o);return lm([o,...n])}return lm(t)}
export {
  oC as MAX_KEYWORD_LEN,
  Vd as MAX_KEYWORD_COUNT,
  ub as MAX_KEYWORD_TOTAL,
  nC as KEYWORD_SPLIT_RE,
  YW as normalizeKeywordInput,
  QW as mergeKeywords,
  W0 as normalizeSellerIdsList,
  fV as getPrimaryMiaopaiAccountId,
  Vf as normalizeImageUrl,
  ta as collectItemImages
};
