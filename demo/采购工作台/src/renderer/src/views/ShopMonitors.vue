<script setup>
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  watch,
}
 from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter }
 from 'vue-router'
import {
  NAlert,
  NAvatar,
  NButton,
  NButtonGroup,
  NCard,
  NCheckbox,
  NCheckboxGroup,
  NDataTable,
  NDrawer,
  NDrawerContent,
  NEmpty,
  NForm,
  NFormItem,
  NGrid,
  NGridItem,
  NIcon,
  NInput,
  NInputNumber,
  NModal,
  NPagination,
  NPopconfirm,
  NPopover,
  NProgress,
  NRadio,
  NRadioButton,
  NRadioGroup,
  NScrollbar,
  NSelect,
  NSpace,
  NSpin,
  NSwitch,
  NTabPane,
  NTabs,
  NTag,
  NTooltip,
  useDialog,
  useMessage,
  useThemeVars,
}
 from 'naive-ui'
import { useProcurementStore } from '@/stores/procurement.js'
import { getMinSafeShopPollMs, validateShopPollIntervalMs } from '@shared/poll-guardrail.js'
import { useSxjkShopListenStore }
 from '@/stores/sxjkShopListen.js'
import { useSxjkListenStore }
 from '@/stores/sxjkListen.js'
import { useSxjkClientPrefStore }
 from '@/stores/sxjkClientPref.js'
import {
  getEnablePrivacyMask,
  isAccountLoggedIn,
  maskPhone,
  normalizeAccountMeta,
  pickAccountMeta,
  renderAccountCell,
  renderAccountStatus,
  renderRemarkDecorated,
}
 from '@/utils/account.js'
import { normalizeErrorMsg, toBoolFlag, toBoolFlagAlias }
 from '@/utils/format.js'
import {
  buildLimitView,
  canEnableMore,
  fetchLimitState,
  formatLimitSummary,
  isLimitReached,
  summarizeUsage,
}
 from '@/utils/limit.js'
import { toggleListenEnabled }
 from '@/utils/listen.js'
import {
  MAX_POLL_MS,
  MIN_POLL_MS,
  clampPollIntervalMs,
  resolvePollIntervalMs,
}
 from '@/utils/schedule.js'
import {
  KEYWORD_SPLIT_RE,
  MAX_KEYWORD_COUNT,
  MAX_KEYWORD_LEN,
  MAX_KEYWORD_TOTAL,
  getPrimaryMiaopaiAccountId,
  mergeKeywords,
  normalizeImageUrl,
  normalizeKeywordInput,
  normalizeSellerIdsList,
}
 from '@/utils/keywords.js'
import {
  GUEST_NEED_LOGIN_TIP,
  GUEST_NO_ACCOUNT_TIP,
  GUEST_NO_COOKIE_TIP,
  GUEST_OPENED_TIP,
  ensureGuestCookie,
  isGuestCookieNeedAuthError,
  probeGuestCookie,
  runGuestCookieAuthInAppWindow,
  runGuestCookieAuthSilent,
  validateShopMonitorEnable,
}
 from '@/utils/guest-auth.js'
import { notifyListenStepResult }
 from '@/utils/notify.js'
import { getGlobalKeywords, generateMatchKeywords }
 from '@/api/xySxjk.js'
import { syncDingtalkRobots }
 from '@/utils/dingtalk-cloud-sync.js'
import { useGsapTableBodyRows }
 from '@/composables/useGsapTableBodyRows.js'
import {
  fetchAllGlobalGreetings,
  fetchImTestTargetSafe,
  formatGreetingTemplateLabel,
  normalizeGreetingDeliveryMode,
  normalizeMatchKeyword,
}
 from '@/utils/sxjk-im-test-config.js'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import RenderVnode from '@/components/RenderVnode.vue'
import DingtalkRobotCheckboxList from '@/components/sxjk-im-test/DingtalkRobotCheckboxList.vue'
import DingtalkRobotPickedList from '@/components/sxjk-im-test/DingtalkRobotPickedList.vue'
import MiaopaiDeliverAddressField from '@/components/sxjk-im-test/MiaopaiDeliverAddressField.vue'
import SxjkGreetingPickerModal from '@/components/sxjk-im-test/SxjkGreetingPickerModal.vue'

const vl = 1140
const fl = 'sxjk.shopMonitors.listViewMode'
const ml = 100

const InternalScrollbar = defineComponent({
  name: 'InternalScrollbar',
  inheritAttrs: false,
  setup(_, { slots, attrs }) {
    return () => h(NScrollbar, attrs, slots)
  },
})

const procurement=useProcurementStore();
const c=useMessage(),B=useDialog(),I=useThemeVars(),oe=useRouter(),b=useSxjkShopListenStore(),K=useSxjkListenStore(),L=useSxjkClientPrefStore(),{shopPollIntervalMs:z}
=storeToRefs(L);
function ue(){const a=U.value||{};for(const e of Object.keys(a))if(Y(a[e]))return e;return""}
const Z=ref(!0);
function de(a){return maskPhone(String(a||"").trim(),Z.value)}
function wl(a,e={}){const t=String(a||"").trim();return renderAccountCell({h:h,NAvatar:NAvatar,NTag:NTag,meta:U.value[t],id:t,opts:e,isMonitorAccountSelectable:Y,displayPhone:de})}
const Le=ref(null),he=ref(new Set),{shopMonitors:C,loading:Re}
=storeToRefs(b),De=ref(null),Ha=computed(()=>formatLimitSummary(De.value)),xl=computed(()=>isLimitReached(De.value));
async function pt(){De.value=await fetchLimitState({listenTasks:K.tasks,shopMonitors:C.value})}
const Sl=computed(()=>summarizeUsage(K.tasks,C.value));
watch(Sl,a=>{De.value&&(De.value=buildLimitView(De.value,a))});
const _e=ref("card"),qa=ref(Date.now());
let vt=null;
const Gt=ref(null),Bt=ref(!1),M=computed(()=>{const a=Gt.value;return a&&C.value.find(e=>String(e.id)===String(a))||null}),Il=computed(()=>typeof window>"u"?520:Math.min(520,Math.round(window.innerWidth*.92)));
function Cl(a){a?.id&&(Gt.value=a.id,Bt.value=!0,At())}
function Pl(){Gt.value=null}
watch(_e,a=>{try{localStorage.setItem(fl,a)}catch{}});
const ce=ref(1),Ce=ref(15),Kt=computed(()=>C.value.length),ft=computed(()=>Math.max(1,Math.ceil((Kt.value||0)/(Ce.value||15)))),Wt=computed(()=>{const a=Ce.value||15,t=((ce.value||1)-1)*a;return C.value.slice(t,t+a)});
function Al(){ce.value=1}
watch([Kt,ft],()=>{ce.value>ft.value&&(ce.value=ft.value)});
const le=ref([]);
watch([ce,Ce],()=>{le.value=[]});
function Ml(a,e){const t=String(a),s=new Set((le.value||[]).map(String));e?s.add(t):s.delete(t),le.value=Array.from(s)}
const Xa=ref(null);
useGsapTableBodyRows(Xa,()=>[Wt.value,ce.value,Ce.value,Re.value,_e.value],{skipWhen:()=>Re.value||_e.value!=="table"});
const pe=ref([]),U=ref({}),ve=ref([]),mt=ref(!1),q=ref(null),Vt=ref(null),$=ref(!1),X=ref(""),n=ref(b.defaultMonitor()),ke=ref(!1),ne=ref("basic"),Tl=[{label:"基础信息",value:"basic"},{label:"更多信息配置",value:"more"}],Nl=ref(null),Ya=computed(()=>{if(!n.value.dingtalk_push_enabled)return;const a=gt(n.value.dingtalk_robot_indices);if(!a.length&&!ve.value.length||q.value==="robot_unavailable"||a.some(e=>ve.value[e]?.available===!1))return"error"}),zl=computed(()=>{if(Ya.value!=="error")return;if(!gt(n.value.dingtalk_robot_indices).length)return"还没有可用的推送机器人"}),Ht=computed(()=>{if(!n.value.miaopai_enabled)return;const a=ye(n.value.miaopai_account_ids||[]);if(!a.length||a.some(e=>!Y(U.value[e])))return"error"}),Ul=computed(()=>Ht.value!=="error"?void 0:ye(n.value.miaopai_account_ids||[]).length?"所选秒拍账号中有登录已过期或未就绪的项":"请至少选择一个秒拍账号");
function Ye(a){const e=new Set,t=U.value||{};for(const s of Object.keys(t))Y(t[s])&&e.add(s);for(const s of ye(a?.miaopai_account_ids||[]))e.add(s);return e}
function gt(a){const e=Math.max(0,ve.value.length-1),t=Array.isArray(a)?a:[],s=new Set,o=[];for(const d of t){const v=Math.floor(Number(d));!Number.isFinite(v)||v<0||v>e||s.has(v)||(s.add(v),o.push(v))}return o}
function Ll(){oe.push({path:"/basic-config",query:{tab:"dingtalk"}})}
function Rl(){oe.push({path:"/logs",query:{tab:"shop"}})}
function Y(a){return isAccountLoggedIn(a)}
const activeShopAccCount=computed(()=>Object.keys(U.value||{}).filter(e=>Y(U.value[e])).length);
const minSafeShopPollMs=computed(()=>getMinSafeShopPollMs(Math.max(1,activeShopAccCount.value)));
watch(minSafeShopPollMs,minMs=>{activeShopAccCount.value>=1&&Number(z.value||0)<minMs&&L.saveShopPollIntervalMs(minMs)});
async function re(a){const count=Math.max(1,activeShopAccCount.value),check=validateShopPollIntervalMs(a,count);if(!check.ok){c.warning(check.error);return}const e=await L.saveShopPollIntervalMs(a);if(!e?.ok){c.warning(e?.error||"保存轮询间隔失败");return}b.restartShopZipper({immediate:!1})}
async function applyRecommendedShopPollMs(){const count=activeShopAccCount.value;if(count<1){c.warning("请先在账号管理登录至少一个闲鱼账号。");return}const minMs=minSafeShopPollMs.value,e=await L.saveShopPollIntervalMs(minMs);if(!e?.ok){c.warning(e?.error||"保存轮询间隔失败");return}b.restartShopZipper({immediate:!1}),c.success(`已填入安全下限：${minMs} 毫秒（${Math.round(minMs/1000)} 秒，当前 ${count} 个可用账号）。`)}
function qt(a){const e=String(a||"").trim();return e?Object.prototype.hasOwnProperty.call(U.value,e):!1}
function Dl(a){const e=Array.isArray(a)?a:[];for(const t of e){if(t?.disabled)continue;const s=String(t?.value??"").trim();if(s)return s}return""}
function Qa(a){const e=String(a?.value??""),t=U.value[e],s=normalizeAccountMeta(t,e,Z.value),o=h("span",{class:"inline-flex items-center gap-2 min-w-0 max-w-full align-middle"},[renderAccountStatus(t,{h:h,NTag:NTag}),h("span",{class:"truncate min-w-0"},s)]);return renderRemarkDecorated(h,o,t)}
function Ja({option:a,handleClose:e}){const t=String(a?.value??""),s=U.value[t],o=normalizeAccountMeta(s,t,Z.value),d=h("span",{class:"inline-flex items-center gap-2 min-w-0 max-w-full align-middle"},[renderAccountStatus(s,{h:h,NTag:NTag}),h("span",{class:"truncate min-w-0"},o)]);return typeof e!="function"?d:h(NTag,{size:"small",closable:!0,onClose:v=>{v?.stopPropagation?.(),e()}},{default:()=>d})}
function Za(a){return pe.value.map(t=>{const s=U.value[String(t.value)],o=Y(s);return{label:t.label,value:t.value,disabled:!o}}).filter(t=>qt(t.value))}
function $l(a){const e=String(a||"").trim();e&&(pe.value.some(t=>String(t.value)===e)||(pe.value=[{label:`已绑定 ${e.slice(0,8)}…（列表中暂无，可保留或重选）`,value:e},...pe.value]))}
function ye(a){return normalizeSellerIdsList(a,"")}
function Fl(a){return ye(a).filter(e=>qt(e)&&Y(U.value[e]))}
function es(a){n.value.miaopai_account_ids=ye(a),Ol()}
function Ol(){if(ke.value)return;const a=Ye(n.value),e=String(n.value.xianyu_account_id||"").trim();e&&!a.has(e)?(n.value.xianyu_account_id="",ms(),c.warning("监听或秒拍账号已变更，原私聊账号不在候选内，请重新选择私聊账号")):a.size||(n.value.xianyu_account_id="")}
function jl(){const a=Array.isArray(n.value.miaopai_account_ids)?n.value.miaopai_account_ids:[],e=pe.value,t=[],s=new Set;for(const o of a){const d=String(o||"").trim();!d||s.has(d)||e.length>0&&!e.some(v=>String(v.value)===d)||(s.add(d),t.push(d))}return t.sort((o,d)=>o.localeCompare(d)),t}
function El(a){if(!String(a?.webhook??"").trim())return"未填写 Webhook，不能作为推送目标；请在「全局配置 → 钉钉设置」中配置后再选。";if(a?.available===!1){const t=String(a?.lastDingtalkTestError??"").trim();return t?`该机器人不可用（连接测试未通过）：${t.slice(0,280)}`:"该机器人不可用：最近一次连接测试未通过，请到「全局配置 → 钉钉设置」对该机器人点击「发送测试消息」通过后再选。"}return""}
const Gl=computed(()=>ve.value.map((a,e)=>{const t=!String(a?.webhook??"").trim()||a?.available===!1;return{label:String(a?.name??"").trim()||`机器人 ${e+1}`,value:e,disabled:t,disableReason:t?El(a):""}}));
function ts(a){const e=Math.floor(Number(a)),t=ve.value[e];return t?String(t.name||`机器人${e+1}`):""}
function Xt(a){const e=String(a??"").trim();if(!e)return"";const t=o=>{try{const d=new URL(o);if(!/\/item\b/i.test(String(d.pathname||"")))return"";const v=d.searchParams.get("id")||d.searchParams.get("itemId");if(v){const h=String(v).replace(/\D/gu,"");if(h.length>=5)return h.slice(0,24)}}catch{}return""};let s=t(e);return s||!/^https?:\/\//i.test(e)&&(s=t(`https://${e.replace(/^\/+/u,"")}`),s||(s=t(`https://www.goofish.com${e.startsWith("/")?e:`/${e}`}`),s))?s:""}
function ht(a){const e=String(a??"").trim();if(!e)return"";const t=d=>{try{const v=new URL(d),h=/\/item\b/i.test(String(v.pathname||"")),S=v.searchParams.get("userId")||v.searchParams.get("user_id")||v.searchParams.get("sellerId")||(h?"":v.searchParams.get("id"));if(S){const P=String(S).replace(/\D/gu,"");if(P.length>=5)return P.slice(0,24)}}catch{}return""};let s=t(e);if(s||!/^https?:\/\//i.test(e)&&(/userId=/i.test(e)&&(s=t(`https://www.goofish.com/${e.replace(/^\/+/u,"")}`),s)||(s=t(`https://${e.replace(/^\/+/u,"")}`),s)||(s=t(`https://www.goofish.com${e.startsWith("/")?e:`/${e}`}`),s)))return s;const o=e.replace(/\D/gu,"");return o.length>=5?o.slice(0,24):""}
async function Yt(a,e){const t=String(a||"").trim(),s=String(e||"").trim(),o={ok:!1,sellerUserId:"",nick:"",avatar:"",shopName:"",error:"",fromItemLink:!1},d=ht(t),v=Xt(t);if(!v&&d)return{...o,ok:!0,sellerUserId:d};if(!v)return{...o,error:"请粘贴店铺链接（须含 userId）、商品链接或纯数字卖家 ID"};const h=await b.resolveShopSellerFromItemId(v,s);return!h.ok||!h.sellerUserId?{...o,fromItemLink:!0,error:h.error||"未能从商品链接解析卖家 ID"}:{ok:!0,sellerUserId:h.sellerUserId,nick:h.nick,avatar:h.avatar,shopName:h.shopName,error:"",fromItemLink:!0}}
function Qt(a){const e=String(a??"").replace(/\D/gu,"").trim().slice(0,24);return e?`https://www.goofish.com/personal?userId=${e}`:""}
function Jt(a){const e=String(a??"").replace(/\D/gu,"").trim().slice(0,24);return e?`https://api.goofish.com/m/userAvatar.action?id=${encodeURIComponent(e)}&needHttps=1&suffix=_120x120.jpg`:""}
function Qe(a){let e=String(a?.shop_display_avatar||"").trim().slice(0,512);return e.startsWith("//")&&(e=`https:${e}`),e||Jt(a?.seller_user_id)}
function fe(a){const e=String(a?.shop_display_name||"").trim();if(e)return e;const t=String(a?.shop_display_nick||"").trim();if(t)return t;const s=String(a?.seller_user_id||"").trim();return s?`店铺 ${s}`:"店铺"}
function Zt(a){const e=String(a?.shop_display_name||"").trim(),t=String(a?.shop_display_nick||"").trim();return e&&t&&e!==t?`昵称：${t}`:""}
function Bl(a){const e=String(a.seller_user_id||"").trim(),t=Zt(a),s=[];return t&&s.push(t),e&&fe(a)!==`店铺 ${e}`&&s.push(`ID ${e}`),s.join(" · ")}
function Kl(a){return fe(a)}
function $e(a){const e=String(a??"").trim();if(!e)return[];const t=[];for(const s of e.split(KEYWORD_SPLIT_RE)){const o=s.trim();if(!(!o||o.length>MAX_KEYWORD_LEN)&&(t.push(o),t.length>=MAX_KEYWORD_COUNT))break}return t}
function as(a){const e=[],t=String(a??""),s=t.trim();if(!s)return e;/｜/.test(t)&&e.push("全角｜会按竖线拆开；也可用逗号、顿号、分号或换行分隔");const o=s.split(KEYWORD_SPLIT_RE);o.length>1&&o.some(P=>P.trim()==="")&&e.push("有多余分隔符导致空段（空段会被忽略）");const d=o.map(P=>P.trim()).filter(Boolean),v=d.filter(P=>P.length>MAX_KEYWORD_LEN).length;v>0&&e.push(`有 ${v} 段超过 ${MAX_KEYWORD_LEN} 字，超出部分不生效`),d.length>MAX_KEYWORD_COUNT&&e.push(`共 ${d.length} 段，仅前 ${MAX_KEYWORD_COUNT} 段生效`);const h=new Set;let S=0;for(const P of d){const V=P.toLowerCase();h.has(V)?S++:h.add(V)}return S>0&&e.push("有重复词段，生效时会去重"),e}
const me=computed(()=>$e(n.value.match_sub)),ea=computed(()=>$e(n.value.exclude_keywords)),ss=computed(()=>String(n.value.match_sub||"").trim()),ls=computed(()=>String(n.value.exclude_keywords||"").trim()),ns=computed(()=>as(n.value.match_sub)),is=computed(()=>as(n.value.exclude_keywords));
function ta(a,e){const t=$e(n.value[a]);e<0||e>=t.length||(t.splice(e,1),n.value[a]=t.join("|"))}
const Wl=computed(()=>{const a=n.value.match_sub_price_ranges;return!a||typeof a!="object"?!1:Object.values(a).some(e=>e.min!==""||e.max!=="")}),_t=ref(!1),Je=ref(!1),Fe=ref("match_sub"),os=ref([]),Ze=ref([]);
async function rs(a){Fe.value=a==="exclude_keywords"?"exclude_keywords":"match_sub";let e="";try{const v=await getGlobalKeywords({custom:{silentError:!0}});v&&typeof v=="object"&&(e=Fe.value==="match_sub"?String(v.sxjkGlobalMatchSub??""):String(v.sxjkGlobalExcludeKeywords??""))}catch{e=""}if(!String(e||"").trim()&&typeof window.api?.getAppConfig=="function")try{const v=await window.api.getAppConfig();e=Fe.value==="match_sub"?String(v?.config?.sxjkGlobalMatchSub??""):String(v?.config?.sxjkGlobalExcludeKeywords??"")}catch(v){console.error(v),c.error("读取全局配置失败");return}const t=$e(String(e||"")),s=Fe.value,o=new Set($e(n.value[s]).map(v=>v.toLowerCase())),d=t.filter(v=>!o.has(v.toLowerCase()));if(os.value=d,Ze.value=[...d],!d.length){t.length?c.info("全局词库中的词已都在当前任务中"):c.info("全局词库里还没有词");return}Je.value=!0}
function Vl(){if(!Ze.value.length)return c.warning("请至少勾选一个词"),!1;const a=Fe.value,e=n.value[a]||"",t=Ze.value.join("|");return a==="match_sub"?n.value[a]=normalizeKeywordInput(e,t):n.value[a]=mergeKeywords(e,t),c.success("已应用到输入框"),!0}
function Hl(){Vl()&&(Je.value=!1)}
const kt=ref(!1),ql=[{value:"balanced",label:"精简高匹配"},{value:"strict",label:"极简·强区分"},{value:"expand",label:"略多写法（仍忌冗余）（推荐）"},{value:"deal",label:"精简·捡漏词"}],et=ref(!1),aa=ref("expand"),sa=ref(""),Pe=ref([]),Ae=ref([]),la=ref("");
async function Xl(){if(et.value)return;const a=String(la.value||"").trim();if(!a){c.warning("请先填写要生成用的关键词");return}et.value=!0;try{const e=await generateMatchKeywords({searchKeyword:a,style:aa.value,extraHint:sa.value},{custom:{silentError:!0}}),t=Array.isArray(e?.keywords)?e.keywords:[];Pe.value=t,Ae.value=[...t],t.length||c.warning("没有生成可用词，可换「生成倾向」或写补充说明再试")}catch(e){console.error(e),c.error(normalizeErrorMsg(e?.msg??e?.message??e)||"生成失败")}finally{et.value=!1}}
function Yl(){Ae.value=[...Pe.value]}
function Ql(){Ae.value=[]}
function Jl(){const a=new Set(Pe.value),e=(Ae.value||[]).filter(t=>a.has(t));return e.length?(n.value.match_sub=normalizeKeywordInput(n.value.match_sub||"",e.join("|")),c.success("已合并到「包含的关键词」"),!0):(c.warning("请至少勾选一个词"),!1)}
function Zl(){Jl()&&(kt.value=!1)}
const tt=ref(!1),Me=ref([]),na=ref(""),ia=ref("");
function Te(a){let e=String(a??"").replace(/[^\d.]/g,"");if(!e)return"";const t=e.indexOf(".");if(t===-1)return e.length>24?e.slice(0,24):e;const s=e.slice(0,t).replace(/\D/g,""),o=e.slice(t+1).replace(/\D/g,"").slice(0,2),d=s.length>24?s.slice(0,24):s;return o.length?`${d}.${o}`:d?`${d}.`:"."}
function us(a){const e=String(a??"").trim();return e&&/^\d+(\.\d{1,2})?$/.test(e)?e:""}function en(a){if(a==null||typeof a!="object"||Array.isArray(a))return{};const e={};for(const[t,s]of Object.entries(a)){const o=normalizeMatchKeyword(t);o&&(s==null||typeof s!="object"||(e[o]={min:String(s.min??s.price_from??"").trim(),max:String(s.max??s.price_to??"").trim()}))}return e}function ds(a,e,t){if(e!=="min"&&e!=="max")return;const s=normalizeMatchKeyword(a);n.value.match_sub_price_ranges||(n.value.match_sub_price_ranges={});const o=n.value.match_sub_price_ranges[s]||{min:"",max:""};n.value.match_sub_price_ranges={...n.value.match_sub_price_ranges,[s]:{...o,[e]:Te(t)}}}function tn(a,e){const t=new Set(Me.value);e?t.add(a):t.delete(a),Me.value=Array.from(t).sort((s,o)=>s-o)}function an(){const a=me.value.length;Me.value=a?Array.from({length:a},(e,t)=>t):[]}function sn(){Me.value=[]}function ln(a){na.value=Te(a)}function nn(a){ia.value=Te(a)}function on(){if(!me.value.length){c.warning("请先在上方填写包含的关键词");return}tt.value=!0}function rn(){const a=Me.value;if(!a.length){c.warning("请先勾选要设置的词段");return}const e=String(na.value??"").trim(),t=String(ia.value??"").trim();if(!e&&!t){c.warning("请填写批量最低价或最高价");return}let s="",o="";if(e){const S=Te(e);if(s=us(S),!s){c.warning("批量最低价请填有效数字，可带两位小数");return}}if(t){const S=Te(t);if(o=us(S),!o){c.warning("批量最高价请填有效数字，可带两位小数");return}}if(s&&o&&Number(s)>Number(o)){c.warning("批量最低价不能大于最高价");return}const d=$e(n.value.match_sub);let v=0;n.value.match_sub_price_ranges||(n.value.match_sub_price_ranges={});const h={...n.value.match_sub_price_ranges};for(const S of a){const P=d[S];if(!P)continue;const V=normalizeMatchKeyword(P),Be=h[V]||{min:"",max:""},ut=e!==""?s:Be.min,La=t!==""?o:Be.max;h[V]={min:Te(ut),max:Te(La)},v+=1}n.value.match_sub_price_ranges=h,c.success(`已应用到 ${v} 个词段`),tt.value=!1}function un(){const a=String(n.value.shop_link||"").trim();if(/^https?:\/\//i.test(a))return a;
const e=Xt(n.value.shop_link);
if(e)return`https://www.goofish.com/item?id=${encodeURIComponent(e)}`;
const t=ht(n.value.shop_link);
return t?Qt(t):""}async function dn(){const a=un();
if(!a){c.warning("请先填写店铺链接或卖家 ID");return}
if(typeof window.api?.openExternalUrl!="function"){c.warning("当前环境不支持打开系统浏览器");return}
try{await window.api.openExternalUrl(a)}
catch(e){c.warning(String(e?.message||e||"打开失败"))}
}const F=ref({sellerUserId:"",nick:"",avatar:"",shopName:"",loading:!1,error:""}
),O=ref(""),yt=ref(!1);let Oe=0,Ne=null,at=!1,oa=!1;function ra({quietOpen:a=!1,showSuccessToast:e=!0}
={}
){return{info:t=>{a||c.info(t)},warning:t=>{a?$.value&&(O.value=t):c.warning(t)},error:t=>{a?$.value&&(O.value=t):c.error(t)},success:t=>{e&&!a&&c.success(t)},hint:t=>{$.value&&(O.value=t)}}
}function ua(){return a=>{yt.value=!!a}
}function cn(){return new Promise(a=>{B.warning({title:GUEST_NEED_LOGIN_TIP,content:GUEST_NO_COOKIE_TIP,positiveText:"去获取",negativeText:"稍后再说",maskClosable:!1,onPositiveClick:()=>runGuestCookieAuthInAppWindow({force:!0,scope:"global",notify:ra({quietOpen:!1,showSuccessToast:!0}),onOpening:ua()}).then(e=>{const t=!!e?.ok;return t&&(O.value=""),a(t?e:{ok:!1}),t}),onNegativeClick:()=>{O.value="还没获取游客登录状态，店铺预览可能出不来",a({ok:!1})},onClose:()=>a({ok:!1})})})}async function pn({allowDialog:a=!0,actionLabel:e=""}
={}
){const t=await probeGuestCookie({scope:"global"});
if(t.ok)return O.value="",t;
const s=await runGuestCookieAuthSilent({scope:"global",force:!0});
if(s.ok)return O.value="",s;
if(!a||at||!$.value)return{ok:!1,msg:t.msg||s.msg||"暂无可用游客登录状态"}
;
at=!0;
const o=String(e||"").trim();
o?c.info(`${o}：${GUEST_OPENED_TIP}`,{duration:2800}):O.value=GUEST_OPENED_TIP;
const d=await cn();
return d?.ok?(O.value="",d):{ok:!1,msg:String(d?.msg||"").trim()||"游客授权未完成"}
}async function da(a,{allowDialog:e=!0,actionLabel:t=""}
={}
){return isGuestCookieNeedAuthError(a)?!!(await pn({allowDialog:e,actionLabel:t}))?.ok:!1}async function vn(){if(!$.value||oa||yt.value)return;
if(oa=!0,(await probeGuestCookie({scope:"global"})).ok){O.value="";return}
ensureGuestCookie({scope:"global",silentFirst:!0,autoOpenIfMissing:!1,notify:ra({quietOpen:!0,showSuccessToast:!1}),onOpening:ua()}).then(e=>{$.value&&e?.ok&&(O.value="")})}async function fn(){at=!0,(await runGuestCookieAuthInAppWindow({force:!0,scope:"global",notify:ra({quietOpen:!1,showSuccessToast:!0}),onOpening:ua()}))?.ok&&(O.value="",cs())}async function mn(){if(ke.value||!$.value)return;
const a=++Oe,e={sellerUserId:"",nick:"",avatar:"",shopName:"",loading:!1,error:""}
,t=String(n.value.shop_link||"").trim();
if(!t){F.value={...e};return}
const s=je(n.value.xianyu_listen_account_ids)[0]||"",o=ht(t),d=Xt(t);
if(!o&&!d){if(a!==Oe)return;F.value={...e};return}
F.value={sellerUserId:o,nick:"",avatar:"",shopName:"",loading:!0,error:""}
;
const v=await Yt(t,s);
if(a!==Oe)return;
if(!v.ok||!v.sellerUserId){const P=String(v.error||"").trim();if(await da(P)){const V=await Yt(t,s);if(a!==Oe)return;if(V.ok&&V.sellerUserId)Object.assign(v,V);else{F.value={...e,loading:!1,error:String(V.error||P).trim()||"未能识别卖家"};return}}else{F.value={...e,loading:!1,error:P};return}}
let h=await b.fetchShopDisplayMetaForSeller(v.sellerUserId,s);
if(a!==Oe)return;
if(!h.ok){const P=String(h.error||"").trim();if(await da(P)&&(h=await b.fetchShopDisplayMetaForSeller(v.sellerUserId,s),a!==Oe))return}
if(!h.ok){F.value={...e,sellerUserId:v.sellerUserId,loading:!1,error:String(h.error||"").trim()||"未能拉取店铺展示信息"};return}
let S=String(h.avatar||v.avatar||"").trim().slice(0,512);
S.startsWith("//")&&(S=`https:${S}`),S||(S=Jt(v.sellerUserId)),F.value={sellerUserId:v.sellerUserId,nick:String(h.nick||v.nick||"").trim().slice(0,120),avatar:S,shopName:String(h.shopName||v.shopName||"").trim().slice(0,120),loading:!1,error:h.ok?"":String(h.error||"").trim()||"未能拉取店铺展示信息"}
}function cs(){Ne&&clearTimeout(Ne),Ne=setTimeout(()=>{Ne=null,mn()},400)}const ps=computed(()=>{const a=F.value;if(a.avatar)return a.avatar;const e=a.sellerUserId||ht(n.value.shop_link)||String(n.value.seller_user_id||"").trim();return e?Qe({...n.value,seller_user_id:e}):""}
),ca=computed(()=>{const a=F.value;return String(a.nick||"").trim()?String(a.nick).trim():String(n.value.shop_display_nick||"").trim()}
),pa=computed(()=>{const a=F.value;return String(a.shopName||"").trim()?String(a.shopName).trim():String(n.value.shop_display_name||"").trim()}
);function je(a){const e=Array.isArray(a)?a:[],t=new Set,s=[];
for(const o of e){const d=String(o||"").trim();!d||t.has(d)||(t.add(d),s.push(d))}
return s.sort((o,d)=>o.localeCompare(d)),s}function gn(a){return je(a).filter(e=>qt(e)&&Y(U.value[e]))}const vs=computed(()=>{const a=je(n.value?.xianyu_listen_account_ids||[]),e=ye(n.value?.miaopai_account_ids||[]),t=new Set([...a,...e]);return t.size?Za().filter(s=>t.has(String(s.value))):[]}
),hn=computed(()=>!!n.value.greeting_enabled&&normalizeGreetingDeliveryMode(n.value.greeting_delivery_mode)!=="auto"),va=computed(()=>hn.value&&!toBoolFlag(n.value.dingtalk_push_enabled)),be=computed(()=>!je(n.value?.xianyu_listen_account_ids||[]).length),fa=ref(!1),st=ref([]);async function _n(){try{st.value=await fetchAllGlobalGreetings()}
catch{st.value=[]}
}function fs(){if(be.value){c.warning("请先在上方勾选至少一个监听账号。");return}
if(va.value){c.warning("当前为「钉钉点击发送」，须先开启「钉钉上新推送」。");return}
fa.value=!0}function kn(a){n.value.greeting_template_ids=Array.isArray(a)?a.map(e=>Math.floor(Number(e))).filter(e=>e>0):[]}const bt=computed(()=>Array.isArray(n.value.greeting_template_ids)?n.value.greeting_template_ids.length:0),yn=computed(()=>{const a=Array.isArray(n.value.greeting_template_ids)?n.value.greeting_template_ids:[];if(!a.length)return[];const e=st.value,t=new Map(e.map(s=>[Math.floor(Number(s.id)),s]));return a.map(s=>{const o=Math.floor(Number(s)),d=t.get(o);return d?formatGreetingTemplateLabel(d):`模板 id=${o}（未在列表中，请点编辑重新加载）`})}
),Ee=ref({peerUserId:"",itemId:"",imTestAccountEnabled:!0,imTestAccountDisabledReason:"暂未开放账号模式私聊测试"}
),wt=computed(()=>{const a=String(Ee.value?.peerUserId??"").trim();return/^\d+$/.test(a)?a:""}
),xt=computed(()=>{const a=String(Ee.value?.itemId??"").trim();return/^\d+$/.test(a)?a:""}
);async function bn(){const a=await fetchImTestTargetSafe();
Ee.value={peerUserId:a.peerUserId,itemId:a.itemId,imTestAccountEnabled:a.imTestAccountEnabled!==!1,imTestAccountDisabledReason:a.imTestAccountDisabledReason}
}function St(){const a=Ye(n.value),e=String(n.value.xianyu_account_id||"").trim();
return e&&a.has(e)?e:""}async function ma(){const a=St();
if(!a)return!1;
if(K.goofishImWarmupOkByAccountId[a])return!0;
if(typeof window.api?.sxjkGoofishImWarmup!="function")return c.warning("当前版本不支持私聊连接预热"),!1;
const e=++It,t=c.loading("正在连接闲鱼私聊…",{duration:0});
try{const s=await window.api.sxjkGoofishImWarmup({accountId:a,openImWindowDirect:!1});return e!==It?!1:s?.ok?(K.markGoofishImWarmupOk(a),c.success("已连上闲鱼私聊，请选好打招呼内容后再点测试",{duration:3200}),!0):(s?.sliderVerifyOpened||c.warning(String(s?.msg||"闲鱼私聊连接失败")),!1)}
catch(s){return e!==It||c.error(String(s?.message||s)),!1}
finally{try{t?.destroy?.()}catch{}}
}async function ms(a){ke.value||n.value.greeting_enabled&&await ma()}const wn=computed(()=>be.value||!n.value.greeting_enabled||bt.value<1||!wt.value||!xt.value||!Ee.value.imTestAccountEnabled?!0:!St()),xn=computed(()=>{if(!n.value.greeting_enabled)return!1;const a=St();return!!a&&!!K.goofishImWarmupOkByAccountId[a]}
);let It=0;async function Sn(a){if(!be.value){if(!a){It++,n.value.greeting_enabled=!1;return}n.value.greeting_enabled=!0,await ma()}
}async function In(){await _n();
const a=Array.isArray(n.value.greeting_template_ids)?n.value.greeting_template_ids.map(s=>Math.floor(Number(s))).filter(s=>s>0):[],e=new Map((st.value||[]).map(s=>[Math.floor(Number(s.id)),s])),t=[];
for(const s of a){const o=e.get(s);if(!o)return{ok:!1,msg:"有话术在列表里找不到，请点「选择打招呼内容」打开列表刷新后再试"};if(o.greetingType==="image"){const v=String(o.imageUrl??"").trim(),h=Number(o.imageWidth),S=Number(o.imageHeight);if(!v||!/^https:\/\//i.test(v)||!Number.isFinite(h)||h<1||!Number.isFinite(S)||S<1)return{ok:!1,msg:`话术 #${s} 图片信息不完整，请到「全局配置」→「打招呼」里检查该条`};t.push({kind:"image",imageUrl:v.slice(0,2048),imageWidth:Math.floor(h),imageHeight:Math.floor(S)});continue}const d=String(o.textContent??"").trim().replace(/\s+/g," ");if(!d)return{ok:!1,msg:`话术 #${s} 文字为空，请到「全局配置」→「打招呼」里编辑后再试`};t.push({kind:"text",text:d.slice(0,500)})}
return t.length?{ok:!0,steps:t}
:{ok:!1,msg:"没有可发送的打招呼内容"}
}async function Cn(){if(be.value){c.warning("请先在上方勾选至少一个监听账号。");return}
if(va.value){c.warning("当前为「钉钉点击发送」，须先开启「钉钉上新推送」。");return}
if(!n.value.greeting_enabled){c.warning("请先打开打招呼开关");return}
if(bt.value<1){c.warning("请先选择至少一条打招呼内容");return}
if(!Ee.value.imTestAccountEnabled){c.warning(Ee.value.imTestAccountDisabledReason||"账号模式私聊测试暂未开放");return}
const a=St();
if(!a){c.warning("请先在上方选择「私聊账号」，再点测试");return}
if(!wt.value||!xt.value){c.warning("私聊测试目标未配置，请联系管理员");return}
if(typeof window.api?.sxjkGoofishImTestSend!="function"){c.error("当前版本不支持该测试");return}
const e=await In();
if(!e.ok){c.warning(e.msg);return}
const{steps:t}
=e,s=c.loading(`正在发送测试 ${t.length} 条…`,{duration:0});
try{for(let o=0;o<t.length;o++){o>0&&await new Promise(S=>setTimeout(S,ml));const d=t[o],v=d.kind==="text"?{accountId:a,peerUserId:wt.value,itemId:xt.value,text:d.text}:{accountId:a,peerUserId:wt.value,itemId:xt.value,imageUrl:d.imageUrl,imageWidth:d.imageWidth,imageHeight:d.imageHeight},h=await window.api.sxjkGoofishImTestSend(v);if(!h?.ok){K.clearGoofishImWarmupOk(a),notifyListenStepResult({r:h,messageApi:c,stepIndex:o+1});return}}c.success(`已按勾选顺序发出 ${t.length} 条测试（间隔 ${ml}ms），请到闲鱼里确认`)}
catch(o){K.clearGoofishImWarmupOk(a),c.error(String(o?.message||o))}
finally{try{s?.destroy?.()}catch{}}
}const ga=computed(()=>{const a=ye(n.value?.miaopai_account_ids||[]);for(const e of a)$l(e);return a[0],Za()}
),gs=["#18a058","#2080f0","#f0a020","#d03050","#70c0e8","#a040f0","#f050a0"];function Pn(a){const e=String(fe(a)||"").trim();
return e?e.slice(0,1).toUpperCase():"店"}const Ct=ref(new Set);function An(a){const e=String(a||"").trim();
e&&(Ct.value.has(e)||(Ct.value=new Set([...Ct.value,e])))}function Mn(a){return!!(Qe(a)&&(!a?.id||!Ct.value.has(String(a.id))))}function Tn(a){const e=String(fe(a)||"").trim();
if(!e)return{background:"transparent",border:"1px solid var(--n-border-color)",color:"var(--n-text-color-3)"}
;
let t=0;
for(let o=0;o<e.length;o++)t+=e.charCodeAt(o);
const s=gs[t%gs.length];
return{background:"transparent",border:`1px solid ${s}`,color:s,fontWeight:"600",fontSize:"15px"}
}function hs(a){if(!a?.last_run_at)return"—";
try{return new Date(a.last_run_at).toLocaleString("zh-CN",{hour12:!1})}
catch{return"—"}
}function _s(a){const e=String(a?.price_from||"").trim(),t=String(a?.price_to||"").trim();
return!e&&!t?"不限制":e&&t?`${e} ~ ${t} 元`:e?`最低 ${e} 元`:`最高 ${t} 元`}function Nn(){return"与库中列表比新出现的商品；库中已有的不算上新；是否再推仍看推送日志"}function Pt(a){const e=Array.isArray(a?.miaopai_account_ids)?a.miaopai_account_ids:a?.miaopai_account_id?[a.miaopai_account_id]:[];
return ye(e)}function ks(a){if(!a?.enabled)return null;
try{const e=qa.value,t=b.getShopNextRunAtMs(a);if(t==null){if(!a.last_run_at)return null;const s=resolvePollIntervalMs(a),o=new Date(a.last_run_at);if(Number.isNaN(o.getTime()))return null;const d=o.getTime()+s;return Number.isFinite(d)?ys(e,d,a):null}return ys(e,t,a)}
catch{return null}
}function ys(a,e,t){try{if(useSxjkShopListenStore().isShopPollInFlight(t))return"正在检查…"}
catch{}
if(Number.isFinite(e)&&e<=a){const o=Math.floor((a-e)/1e3),d=String(t?.last_poll_error||"").trim();return o>=15&&d?d.length>40?`${d.slice(0,37)}…`:d:o>=15?"检查未成功，请到账号管理查看登录状态或稍后再试":"等待检查…"}
return new Date(e).toLocaleTimeString("zh-CN",{hour12:!1,hour:"2-digit",minute:"2-digit",second:"2-digit"})}function bs(a){const e=[`价格 ${_s(a)}`],t=String(a?.seller_user_id||"").trim();
return t&&e.push(`ID ${t}`),e.filter(Boolean).join(" · ")}async function zn(){Z.value=await getEnablePrivacyMask()}function Un(a){return a?Array.isArray(a)?a:Array.isArray(a.items)?a.items:[]:[]}async function At(){if(typeof window.api?.listAccounts!="function"){pe.value=[],U.value={};return}
try{const a=await window.api.listAccounts(),t=Un(a).filter(o=>o&&String(o.id||"").trim());if(!t.length){pe.value=[],U.value={};return}const s={};pe.value=t.map(o=>{const d=pickAccountMeta(o);return d?(s[d.id]=d.meta,{label:normalizeAccountMeta(d.meta,d.id,Z.value),value:d.id}):{label:"账号",value:""}}).filter(o=>String(o.value||"").trim()),U.value=s,K.hydrateGoofishImWarmupFromAccountList(t)}
catch(a){console.warn("[ShopMonitors] listAccounts failed",a),pe.value=[],U.value={}}
}function ha(a){ve.value=Array.isArray(a)?a:[]}async function Mt({silent:a=!0}
={}
){mt.value=!0;
try{const e=await syncDingtalkRobots();if(e?.ok){ha(e.list),a||c.success("已重新加载钉钉机器人");return}const t=await window.api.getAppConfig();ha(t?.ok?t.config?.dingtalkRobots:[]),a||c.warning(e?.error||"未拉到云端，已用本机列表")}
catch{try{const e=await window.api.getAppConfig();ha(e?.ok?e.config?.dingtalkRobots:[])}catch{ve.value=[]}a||c.error("重新加载失败")}
finally{mt.value=!1}
}function Ln(){X.value="",ne.value="basic",ke.value=!0,n.value=b.defaultMonitor(),$.value=!0,nextTick(()=>{ke.value=!1})}async function _a(a){if(ke.value=!0,ne.value="basic",X.value=String(a.id||""),n.value=JSON.parse(JSON.stringify(a)),Array.isArray(n.value.dingtalk_robot_indices)||(n.value.dingtalk_robot_indices=[]),Array.isArray(n.value.greeting_template_ids)||(n.value.greeting_template_ids=[]),n.value.match_sub_price_ranges=en(n.value.match_sub_price_ranges),n.value.greeting_delivery_mode=normalizeGreetingDeliveryMode(n.value.greeting_delivery_mode),Array.isArray(n.value.xianyu_listen_account_ids)||(n.value.xianyu_listen_account_ids=[]),!n.value.xianyu_listen_account_ids.length){const d=String(n.value.xianyu_account_id||"").trim();d&&(n.value.xianyu_listen_account_ids=[d])}
if(n.value.xianyu_listen_account_ids=gn(n.value.xianyu_listen_account_ids),Array.isArray(n.value.miaopai_account_ids)||(n.value.miaopai_account_ids=[]),!n.value.miaopai_account_ids.length){const d=String(n.value.miaopai_account_id||"").trim();d&&(n.value.miaopai_account_ids=[d])}
n.value.miaopai_account_ids=Fl(n.value.miaopai_account_ids),n.value.miaopai_deliver_id=String(n.value.miaopai_deliver_id||"").trim(),n.value.miaopai_deliver_label=String(n.value.miaopai_deliver_label||"").trim();
const e=String(n.value.shop_link||"").trim();
n.value.shop_link=e||Qt(n.value.seller_user_id);
let t=Number(n.value.poll_interval_ms);
if((!Number.isFinite(t)||t<MIN_POLL_MS)&&(t=resolvePollIntervalMs(n.value)),n.value.poll_interval_ms=clampPollIntervalMs(t),n.value.miaopai_enabled&&!n.value.miaopai_account_ids.length){const d=Dl(ga.value);n.value.miaopai_account_ids=d?[d]:[],d||(n.value.miaopai_enabled=!1)}
const s=Ye(n.value);
let o=String(n.value.xianyu_account_id||"").trim();
if(o&&!s.has(o)&&(o="",n.value.xianyu_account_id=""),n.value.greeting_enabled&&!o){const d=getPrimaryMiaopaiAccountId(n.value);d&&s.has(d)?(n.value.xianyu_account_id=d,o=d):n.value.greeting_enabled=!1}
o&&(n.value.greeting_enabled&&!Y(U.value[o])?(n.value.xianyu_account_id="",n.value.greeting_enabled=!1):n.value.greeting_enabled&&Y(U.value[o])&&K.markGoofishImWarmupOk(o)),$.value=!0,At(),Mt(),nextTick(()=>{ke.value=!1})}async function Rn(){let a=String(n.value.shop_link??"").trim();
const e=je(C.value.find(N=>String(N.id)===String(X.value))?.xianyu_listen_account_ids),t=ue()||e[0]||"";
if(!t){c.warning("请先在账号管理登录闲鱼账号");return}
const s=c.loading("正在识别卖家…",{duration:0});
let o={ok:!1,sellerUserId:"",nick:"",avatar:"",shopName:"",error:"",fromItemLink:!1}
;
try{o=await Yt(n.value.shop_link,t)}
finally{s.destroy()}
if(!o.ok||!o.sellerUserId){c.warning(String(o.error||"").trim()||"请粘贴店铺链接（须含 userId）、商品链接或纯数字卖家 ID");return}
const d=o.sellerUserId;
o.fromItemLink&&(a=Qt(d));
const v=jl(),h=!!n.value.miaopai_enabled;
if(h&&!v.length){c.warning("已打开秒拍开关时，请至少选择一个秒拍账号");return}
const S=String(n.value.miaopai_deliver_id||"").trim(),P=String(n.value.miaopai_deliver_label||"").trim();
if(h&&!S){ne.value="more",c.warning("已打开秒拍时，请获取并选择收货地址");return}
if(v.find(N=>!Y(U.value[N]))&&h){c.warning("所选秒拍账号中有登录已过期或未就绪的项，请先到账号管理重新登录或更换账号");return}
const Be=!!n.value.dingtalk_push_enabled,ut=gt(n.value.dingtalk_robot_indices);
if(Be&&!ut.length&&!ve.value.length){q.value="need_robot",ne.value="basic",c.warning("还没有可用的钉钉机器人，请先在「全局配置 → 钉钉设置」里添加。"),await nextTick(),await nextTick();try{Vt.value?.scrollIntoView?.({behavior:"smooth",block:"nearest"})}catch{}return}
if(Be&&ut.some(N=>ve.value[N]?.available===!1)){q.value="robot_unavailable",ne.value="basic",c.warning("所选机器人中包含「不可用」项，请到「全局配置 → 钉钉设置」修复连接测试或更换后再勾选保存"),await nextTick(),await nextTick();try{Vt.value?.scrollIntoView?.({behavior:"smooth",block:"nearest"})}catch{}return}
if(n.value.greeting_enabled){if(!Be){c.warning("打招呼仅在开启钉钉上新推送时可用：快捷链接随钉钉卡片下发。");return}const N=Ye(n.value),H=String(n.value.xianyu_account_id||"").trim();if(!H||!N.has(H)){c.warning("已打开打招呼时，请先选择「私聊账号」。");return}if(!Y(U.value[H])){c.warning("所选私聊账号登录已过期或未就绪，请先到账号管理重新登录或更换账号");return}if(!n.value.greeting_template_ids?.length){c.warning("已打开打招呼时，请至少选一条打招呼内容（侧栏「全局配置」→「打招呼」）");return}}
const La=Math.max(minSafeShopPollMs.value,clampPollIntervalMs(z.value)),ze=X.value?C.value.find(N=>String(N.id)===X.value):null,Xn=d.replace(/\D/gu,""),Ke=!!ze&&String(ze.seller_user_id||"").replace(/\D/gu,"").trim()===Xn;
let Rt=Ke?String(n.value.shop_display_nick||"").trim().slice(0,120):String(o.nick||"").trim().slice(0,120),Dt=Ke?String(n.value.shop_display_name||"").trim().slice(0,120):String(o.shopName||"").trim().slice(0,120),ie=Ke?String(n.value.shop_display_avatar||"").trim().slice(0,512):String(o.avatar||"").trim().slice(0,512);
ie.startsWith("//")&&(ie=`https:${ie}`);
let W={ok:!1,nick:"",avatar:"",shopName:"",error:"",listItems:void 0}
;
const Yn=c.loading("正在拉取店铺名称、头像与昵称…",{duration:0});
try{W=await b.fetchShopDisplayMetaForSeller(d,t),!W.ok&&await da(W.error,{actionLabel:"保存"})&&(W=await b.fetchShopDisplayMetaForSeller(d,t));const N=Jt(d);if(W.ok){if(W.shopName&&(Dt=String(W.shopName).trim().slice(0,120)),W.nick&&(Rt=String(W.nick).trim().slice(0,120)),W.avatar){let H=String(W.avatar).trim().slice(0,512);H.startsWith("//")&&(H=`https:${H}`),ie=H}else ie||(ie=N);!W.shopName&&Ke&&String(ze?.shop_display_name||"").trim()&&(Dt=String(ze.shop_display_name).trim().slice(0,120)),!W.nick&&Ke&&String(ze?.shop_display_nick||"").trim()&&(Rt=String(ze.shop_display_nick).trim().slice(0,120))}else Ke?ie||(ie=N):(Rt="",Dt="",ie=N),c.warning(String(W.error||"").trim()||"未能更新展示信息，其它内容仍会保存")}
finally{Yn.destroy()}
const Us=new Date().toISOString(),Qn=Ye({...n.value,miaopai_account_ids:v}),Ra=String(n.value.xianyu_account_id||"").trim(),We={...n.value,seller_user_id:d,shop_link:a.slice(0,512),shop_display_nick:Rt,shop_display_name:Dt,shop_display_avatar:ie,poll_interval_ms:La,interval_jitter_enabled:!1,xianyu_listen_account_ids:e,xianyu_account_id:Ra&&Qn.has(Ra)?Ra:"",dingtalk_robot_indices:ut,miaopai_account_ids:v,miaopai_account_id:v[0]||"",miaopai_deliver_id:h?S:"",miaopai_deliver_label:h?P:"",greeting_delivery_mode:n.value.greeting_enabled?normalizeGreetingDeliveryMode(n.value.greeting_delivery_mode):"dingtalk_click",updated_at:Us,created_at:String(n.value.created_at||Us)}
;
delete We.interval_minutes;
let Da;
if(X.value?Da=C.value.map(N=>String(N.id)===X.value?{...N,...We,id:X.value}:N):Da=[...C.value,{...We,id:We.id||n.value.id}],We.enabled&&!!!ze?.enabled){const H=await canEnableMore({delta:1,listenTasks:K.tasks,shopMonitors:C.value});if(!H.ok){c.warning(H.message);return}}
const $a=C.value,Jn=!X.value,Ls=await b.persistShopMonitors(Da);
if(Ls?.ok)if(q.value=null,c.success("已保存"),$.value=!1,pt(),Jn){const N=C.value.find(H=>String(H.id)===String(We.id));N?await Ta(N,{mode:"add",schedulesPrev:$a}):b.syncSchedulesByDiff($a,C.value)}
else b.syncSchedulesByDiff($a,C.value);
else c.error(Ls?.error||"保存失败")}function ka(){const a=Object.keys(U.value||{}).filter(e=>Y(U.value[e]));
return{globalUsableAccountIds:a,hasUsableGlobalAccount:a.length>0}
}async function ws(a,e){if(e){const v=validateShopMonitorEnable(a,ka());if(!v.ok){c.warning(String(v.message||"请先在账号管理登录闲鱼账号"));return}}
const t=C.value,s=C.value.map(v=>String(v.id)===String(a.id)?{...v,enabled:!!e,updated_at:new Date().toISOString()}:v);
C.value=s,b.syncSchedulesByDiff(t,C.value);
const o=()=>{C.value=t,b.syncSchedulesByDiff(s,t)}
,d=await toggleListenEnabled(a.id,e);
if(!d?.ok){o(),c.warning(d?.message||"更新失败");return}
pt()}async function xs(a,e){const t=C.value,s=C.value.map(d=>String(d.id)===String(a.id)?{...d,...e,updated_at:new Date().toISOString()}:d);
(await b.persistShopMonitors(s))?.ok?b.syncSchedulesByDiff(t,C.value):(c.error("更新失败"),await b.reloadFromDisk())}async function Ss(a){const e=(le.value||[]).filter(Boolean);
if(!e.length){c.info("请先勾选要操作的监听");return}
if(a)for(const h of e){const S=C.value.find(V=>String(V.id)===String(h)),P=validateShopMonitorEnable(S,ka());if(!P.ok){c.warning(String(P.message||"请先在账号管理登录闲鱼账号"));return}}
const t=new Set(e.map(String)),s=C.value,o=C.value.map(h=>t.has(String(h.id))?{...h,enabled:!!a,updated_at:new Date().toISOString()}:h);
C.value=o,b.syncSchedulesByDiff(s,C.value);
const d=()=>{C.value=s,b.syncSchedulesByDiff(o,s)}
;
for(const h of t){const S=await toggleListenEnabled(h,a);if(!S?.ok){d(),c.warning(S?.message||"更新失败");return}}
const v=e.length;
le.value=[],pt(),c.success(a?`已开启 ${v} 个监听`:`已暂停 ${v} 个监听`)}async function Dn(a){const e=await b.removeShopMonitor(String(a.id));
e?.ok?c.success("已删除"):(c.error(e?.error||"删除失败"),await b.reloadFromDisk())}function ya(a){const e=String(Kl(a)||a.seller_user_id||a.id||"").trim()||"该条";
B.warning({title:"删除监听",content:`确定删除店铺「${e}」的监听吗？`,positiveText:"删除",negativeText:"取消",onPositiveClick:async()=>{await Dn(a)}})}async function ba(a){const e=String(a?.id||"");
if(!e||Le.value)return;
const t=validateShopMonitorEnable(a,ka());
if(!t.ok){c.warning(String(t.message||GUEST_NO_ACCOUNT_TIP));return}
const s=String(a?.last_run_at||"");
Le.value=e;
try{const o=await b.executeShopPoll(a,{silentError:!1,allowStartWhilePaused:!0}),d=C.value.find(h=>String(h.id)===e),v=String(d?.last_run_at||"");(o!==void 0||v&&v!==s)&&c.success("已执行一轮检查")}
catch(o){c.warning(String(o?.message||o||"执行失败"))}
finally{Le.value=null}
}async function wa(a){const e=String(a?.id||"");
if(!(!e||he.value.has(e))){if(T.value==="running"){c.info("正在拉取店铺商品，请稍候");return}await Ta(a,{mode:"sync"})}
}const Tt=ref(!1),T=ref("idle"),Ge=ref(0),lt=ref(0),xa=ref(1),Nt=ref(""),Sa=ref(!1),Ia=ref("正在拉取店铺商品"),Ca=ref(""),Is=ref(""),zt=ref("sync"),Pa=ref(null),ge=ref(null);let nt=null;const Cs=computed(()=>T.value==="running"),$n=computed(()=>T.value!=="running"),Fn=computed(()=>{const a=T.value;return a==="running"?`正在拉取第 ${Math.max(1,Number(xa.value)||1)} 页…完成前请勿关闭`:a==="success"?Sa.value?"已到闲鱼可查看上限，大店可能未拉全":zt.value==="add"?"店铺商品已拉完，可以开始监听":"库中数据已更新":a==="error"?String(Nt.value||"").trim()||"拉取失败":""}
),On=computed(()=>{if(T.value==="success")return 100;if(T.value!=="running")return 0;const a=Number(Ge.value)||0;return Math.min(92,8+a*7)}
);function jn(){Ge.value=0,lt.value=0,xa.value=1,Nt.value="",Sa.value=!1}function Aa(){nt&&(clearTimeout(nt),nt=null)}function Ps(){T.value!=="running"&&(Aa(),Tt.value=!1,Pa.value=null,ge.value=null,T.value="idle")}function Ma(){T.value!=="running"&&(zt.value==="add"&&ge.value&&T.value==="error"&&(b.syncSchedulesByDiff(ge.value,C.value),ge.value=null),Ps())}function En(a){if(a){Tt.value=!0;return}
Ma()}async function Ta(a,{mode:e="sync",schedulesPrev:t=null}
={}
){const s=String(a?.id||"").trim();
if(s){if(Aa(),zt.value=e==="add"?"add":"sync",Pa.value=a,t!=null&&(ge.value=t),Is.value=fe(a),Ca.value=Qe(a),Ia.value=e==="add"?"正在拉取店铺商品":"正在同步库中数据",jn(),T.value="running",Tt.value=!0,e==="sync"){const o=new Set(he.value);o.add(s),he.value=o}try{const o=await b.syncShopListingSnapshotAllPages(a,{silentError:!0,onProgress:({pageCount:d,itemCount:v,pageNumber:h})=>{Ge.value=Number(d)||0,lt.value=Number(v)||0,xa.value=Number(h)||1}});if(!o?.ok){T.value="error",Nt.value=String(o?.error||"").trim()||"拉取失败，请确认监听账号已登录后重试，或稍后点「同步库中数据」";return}Ge.value=Number(o.pageCount)||Ge.value,lt.value=Number(o.itemCount)||lt.value,Sa.value=!!o.pageLimitReached,T.value="success",Ia.value=e==="add"?"拉取完成":"同步完成",e==="add"&&ge.value&&(b.syncSchedulesByDiff(ge.value,C.value),ge.value=null),nt=setTimeout(()=>{nt=null,Ps()},1200)}catch(o){T.value="error",Nt.value=String(o?.message||o||"").trim()||"拉取失败，请确认监听账号已登录后重试，或稍后点「同步库中数据」"}finally{if(e==="sync"){const o=new Set(he.value);o.delete(s),he.value=o}}}
}async function Gn(){const a=Pa.value;
!a||T.value==="running"||await Ta(a,{mode:zt.value,schedulesPrev:ge.value})}const it=ref(!1),we=ref(!1),As=ref(""),ot=ref(""),Ut=ref(""),Q=ref([]),ee=ref(""),Ms=ref(""),rt=ref(""),Na=ref(""),Lt=computed(()=>{const a=String(rt.value||"").trim().toLowerCase(),e=Array.isArray(Q.value)?Q.value:[];return a?e.filter(t=>Kn(t,a)):e}
),Bn=computed(()=>!!String(rt.value||"").trim());function Kn(a,e){const t=String(e||"").trim().toLowerCase();
if(!t)return!0;
const s=String(a?.itemId||"").trim().toLowerCase(),o=String(a?.title||"").trim().toLowerCase(),d=String(a?.price||"").trim();
return s.includes(t)||o.includes(t)||d.includes(t)}function Ts(a){return normalizeImageUrl(a)}function Ns(a){const e=String(a?.timeDisplay||"").trim(),t=e==="发布时间未知"?"":e,s=String(a?.publishLabel||"").trim();
return(t||s).trim()}function Wn(a){const e=String(a||"").trim();
return e?`https://www.goofish.com/item?id=${encodeURIComponent(e)}`:""}async function za(a){const e=Wn(a?.itemId);
if(e){if(typeof window.api?.openExternalUrl=="function"){try{await window.api.openExternalUrl(e),it.value=!1}catch(t){c.warning(String(t?.message||t||"打开失败"))}return}try{window.open(e,"_blank","noopener,noreferrer"),it.value=!1}catch{}}
}async function Vn(a){const e=String(a?.itemId||"").trim(),t=String(Ms.value||"").trim();
if(!(!e||!t)){Na.value=e;try{const s=await b.removeShopLibraryItems(t,e);if(!s?.ok){c.warning(String(s?.error||"删除失败"));return}Q.value=Q.value.filter(o=>String(o?.itemId||"").trim()!==e),s.savedAt&&(ot.value=String(s.savedAt)),c.success("已从库中列表移除，下次轮询将视为新商品")}catch(s){c.warning(normalizeErrorMsg(s)||"删除失败")}finally{Na.value=""}}
}async function zs(a){const e=String(a?.id||"").trim();
if(!e)return;
if(typeof window.api?.sxjkReadListingSnapshot!="function"){c.error("当前环境无法读取列表快照");return}
Ms.value=e,rt.value="",As.value=`库中列表 · ${fe(a)||e}`,it.value=!0,we.value=!0,Q.value=[],ot.value="",Ut.value="",ee.value="";
async function t(){const s=await window.api.sxjkReadListingSnapshot({kind:"shop",id:e});if(!s?.ok)return Q.value=[],s?.notFound?(ee.value="还没有快照，正在拉取店铺商品…",{notFound:!0,empty:!0}):(ee.value=String(s?.error||"读取失败"),{notFound:!1,empty:!0});const o=s.data&&typeof s.data=="object"?s.data:{};ot.value=String(o.savedAt||"").trim(),Ut.value=String(o.fingerprint||"").trim(),Q.value=Array.isArray(o.items)?o.items:[];const d=!Q.value.length;return ee.value=d?"快照里没有商品。正在尝试拉取店铺列表…":"",{notFound:!1,empty:d}}
try{let s=await t();if(s.empty){const o=await b.bootstrapShopListingSnapshot(a,{silentError:!0,baselineSeed:!0});if(o?.ok&&o.itemCount>0)s=await t();else if(s.notFound&&!o?.ok)ee.value=String(o?.error||"").trim()||"拉取失败，请点「立即检查」";else if(s.empty){const d=String(o?.error||"").trim();o?.rawCount>0&&(o?.itemCount??0)===0?ee.value=d||"接口返回了商品，但未能写入库中列表（多为商品编号未解析）。请重启后端服务后点「立即检查」。":d?ee.value=d:ee.value="未能拉到商品，请确认监听账号已登录后点「立即检查」"}}}
catch(s){ee.value=String(s?.message||s),Q.value=[]}
finally{we.value=!1}
}const Hn=[{title:"启用",key:"enabled",width:80,render(a){return h(NSwitch,{value:!!a.enabled,size:"small",onUpdateValue:e=>ws(a,e)})}}
,{title:"店铺",key:"seller_user_id",minWidth:220,ellipsis:!1,render(a){const e=Qe(a),t=fe(a),s=Bl(a);return h("div",{class:"flex items-center gap-2 min-w-0 py-0.5"},[h(NAvatar,{size:40,round:!0,src:e||void 0,style:{flexShrink:0}}),h("div",{class:"min-w-0 flex flex-col gap-0.5"},[h("span",{class:"font-medium text-sm truncate leading-snug",title:t},t),s?h("span",{class:"text-xs leading-snug truncate",style:{color:"var(--n-text-color-3)"},title:s},s):null])])}}
,{title:"推送机器人",key:"dingtalk_robot_indices",minWidth:200,ellipsis:{tooltip:!0},render(a){if(!toBoolFlagAlias(a.dingtalk_push_enabled))return h(NTag,{size:"small",bordered:!1},()=>"已关闭");const e=Array.isArray(a.dingtalk_robot_indices)?a.dingtalk_robot_indices:[];if(!e.length)return h(NTag,{size:"small",bordered:!1},()=>"默认全部");const t=e.map(d=>ts(d)).filter(Boolean),s=t.length?t.join("、"):"—";return e.some(d=>{const v=Math.floor(Number(d)),h=ve.value[v];return h&&h.available===!1})?h(NSpace,{size:6,wrap:!0,align:"center"},{default:()=>[h("span",{class:"text-xs"},s),h(NTag,{size:"small",type:"error",bordered:!1},()=>"含不可用机器人")]}):s}}
,{title:"上次自动检查",key:"last_run_at",minWidth:220,render(a){if(!a.last_run_at)return"—";try{return new Date(a.last_run_at).toLocaleString("zh-CN",{hour12:!1})}catch{return"—"}}}
,{title:"操作",key:"actions",width:360,fixed:"right",render(a){return h(NSpace,{size:"small"},{default:()=>[h(NButton,{size:"small",type:"primary",loading:Le.value===String(a.id),onClick:()=>ba(a)},{default:()=>"立即检查"}),h(NButton,{size:"small",tertiary:!0,onClick:()=>zs(a)},{default:()=>"库中数据"}),h(NButton,{size:"small",tertiary:!0,loading:he.value.has(String(a.id)),onClick:()=>wa(a)},{default:()=>"同步库中"}),h(NButton,{size:"small",type:"info",secondary:!0,onClick:()=>_a(a)},{default:()=>"编辑"}),h(NButton,{size:"small",type:"error",secondary:!0,onClick:()=>ya(a)},{default:()=>"删除"})]})}}
],qn=computed(()=>[{type:"selection",width:42},...Hn]);watch($,a=>{a?(At(),vn()):(q.value=null,at=!1,oa=!1,O.value="",yt.value=!1)}
),watch(()=>({en:!!n.value.dingtalk_push_enabled,indices:gt(n.value.dingtalk_robot_indices)}),({en:a,indices:e})=>{const t=q.value;if(t){if(!a){q.value=null;return}if(t==="need_robot"&&e.length>0){q.value=null;return}t==="robot_unavailable"&&(e.some(o=>ve.value[o]?.available===!1)||(q.value=null))}}
,{deep:!0}
),watch(()=>String(n.value.xianyu_account_id||"").trim(),()=>{ke.value||n.value.greeting_enabled&&ma()}
);let Ua="";watch(()=>({open:$.value,link:String(n.value.shop_link||"").trim(),listenId:je(n.value.xianyu_listen_account_ids)[0]||""}),({open:a,link:e})=>{if(!a){Ua="",Ne&&(clearTimeout(Ne),Ne=null),F.value={sellerUserId:"",nick:"",avatar:"",shopName:"",loading:!1,error:""};return}e!==Ua&&(Ua=e,at=!1),cs()}
),onMounted(async()=>{try{const a=localStorage.getItem(fl);(a==="card"||a==="table")&&(_e.value=a)}catch{}await zn(),await At(),await Mt(),bn();try{await b.ensureBootstrapped()}catch(a){console.warn("[ShopMonitors] ensureBootstrapped failed",a)}pt(),vt=window.setInterval(()=>{qa.value=Date.now()},1e3)}
),onUnmounted(()=>{vt!=null&&(clearInterval(vt),vt=null),Aa()}
)

</script>

<template>
<div class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden" :style='{height: "100%"}'>
  <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col" :style='{height: "100%"}'>
    <n-card size="small" segmented="" class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0" :style='{height: "100%", "min-height": "0"}' :content-style='{display: "flex", flexDirection: "column", height: "100%", minHeight: 0, flex: "1 1 auto", boxSizing: "border-box"}'>
      <div class="task-card-body flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col gap-3">
        <div v-show='_e === "table"' ref="Xa" class="task-table-scroll flex-1 min-h-0 w-full overflow-auto">
          <n-data-table class="task-data-table w-full min-w-0" :checked-row-keys='le' @update:checkedRowKeys='le = $event' :row-key='(t) => t.id' :columns='qn' :data='Wt' :loading='Re' :bordered='false' :single-line='false' size="small" :scroll-x='vl' :flex-height='true' :style='{height: "100%"}'>
            <template #empty>
            <div class="sxjk-list-empty-wrap flex w-full items-center justify-center min-h-[min(50vh,22rem)] py-6">
              <n-empty size="small" description="还没有店铺监听，请先点右上角「添加监听」。" />
            </div>
            </template>
          </n-data-table>
        </div>
        <div v-show='_e === "card"' class="task-card-scroll flex flex-1 min-h-0 w-full min-w-0 flex-col overflow-auto">
          <n-spin :show='Re' class="flex min-h-0 flex-1 flex-col">
            <div v-if='!Re && (Kt === 0)' class="flex flex-1 flex-col items-center justify-center py-6 min-h-[min(50vh,22rem)]">
              <n-empty size="small" description="还没有店铺监听，请先点右上角「添加监听」。" />
            </div>
            <div v-else class="task-card-grid pr-1 pb-1">
              <n-card v-for="t in Wt" :key='t.id' size="small" class="task-list-view-card task-list-view-card--compact min-w-0" :segmented='{content: true, footer: "soft"}' :header-style='{paddingTop: "8px", paddingBottom: "8px"}' :content-style='{paddingTop: "8px", paddingBottom: "6px"}' @click='Cl(t)'>
                <div class="task-list-card__body task-list-card__body--compact min-w-0">
                  <div class="task-list-card__switches-panel" @click.stop>
                    <div class="task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1">
                      <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="启用监听：是否按间隔自动检查（关闭=暂停）">
启用监听
                      </span>
                      <n-switch size="small" :value='!!t.enabled' @update:value='ws(t, $event)' />
                    </div>
                    <div class="h-4 w-[1px] bg-[var(--n-border-color)] opacity-40 shrink-0 self-center mx-0.5" />
                    <div class="task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1">
                      <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="钉钉推送：开启则向绑定的机器人发上新">
钉钉推送
                      </span>
                      <n-switch size="small" :value='toBoolFlagAlias(t.dingtalk_push_enabled)' @update:value='xs(t, {dingtalk_push_enabled: $event})' />
                    </div>
                    <div class="h-4 w-[1px] bg-[var(--n-border-color)] opacity-40 shrink-0 self-center mx-0.5" />
                    <div class="task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1">
                      <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="秒拍：开启且已绑定秒拍账号时，上新后会自动尝试锁单">
秒拍
                      </span>
                      <n-switch size="small" :disabled='!Pt(t).length' :value='toBoolFlag(t.miaopai_enabled)' @update:value='xs(t, {miaopai_enabled: $event})' />
                    </div>
                  </div>
                  <div class="task-list-card__check-meta">
                    <span class="task-list-card__field-label shrink-0">
上次检查
                    </span>
                    <span class="task-list-card__check-meta-value text-xs min-w-0 truncate">
{{ hs(t) }}
                    </span>
                    <template v-if='ks(t)'>
                      <span class="opacity-40 shrink-0">
·
                      </span>
                      <span class="task-list-card__field-label shrink-0">
下次
                      </span>
                      <span class="task-list-card__check-meta-value text-xs min-w-0 truncate">
{{ ks(t) }}
                      </span>
                    </template>
                  </div>
                  <p v-if='bs(t)' class="task-list-card__key-summary m-0 text-xs leading-snug text-[var(--n-text-color-2)]">
{{ bs(t) }}
                  </p>
                </div>
                <template #header>
                <div class="task-list-card__header shop-monitor-card-header min-w-0 w-full">
                  <div class="shop-monitor-card-header__main flex items-center gap-2 min-w-0 flex-1">
                    <n-checkbox class="task-list-card__check shrink-0" :checked='le.some((s) => String(s) === String(t.id))' @click.stop @update:checked='Ml(t.id, $event)' />
                    <n-avatar v-if='Mn(t)' round="" :size='32' :src='Qe(t)' class="task-list-card__avatar shrink-0 shop-monitor-card-avatar" :img-props='{alt: "", referrerPolicy: "no-referrer"}' @error='An(t.id)' />
                    <n-avatar v-else round="" :size='32' class="task-list-card__avatar shrink-0 shop-monitor-card-avatar font-semibold" :style='Tn(t)'>
                      {{ Pn(t) }}
                    </n-avatar>
                    <div class="flex-1 min-w-0 flex items-center gap-1.5">
                      <span class="task-list-card__title font-semibold leading-tight truncate text-sm">
{{ fe(t) }}
                      </span>
                      <span :class='[t.enabled ? "sxjk-status-pill sxjk-status-pill--run" : "sxjk-status-pill sxjk-status-pill--pause text-[var(--n-text-color-2)]", "shrink-0"]' :title='t.enabled ? "运行中：已启用监听（按间隔自动检查上新）" : "暂停中：未启用监听（不会自动检查上新）"' :style='{display: "flex", "align-items": "center", gap: "4px", "font-size": "11px", padding: "0 6px"}'>
                        <span class="sxjk-status-dot" aria-hidden="true" />
                        <span class="sxjk-status-label">
{{ t.enabled ? "运行中" : "暂停中" }}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div class="shop-monitor-card-sync" @click.stop>
                    <n-tooltip placement="top">
                       同步库中数据（每页 20 条；闲鱼对可翻页数有限制，大店可能无法一次拉全） 
                      <template #trigger>
                      <n-button quaternary="" circle="" size="small" class="shop-monitor-card-sync-btn" :loading='he.has(String(t.id))' aria-label="同步库中数据" @click='wa(t)'>
                        <template #icon>
                        <n-icon :size='16'>
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
                          </svg>
                        </n-icon>
                        </template>
                      </n-button>
                      </template>
                    </n-tooltip>
                  </div>
                </div>
                </template>
                <template #footer>
                <n-space justify="end" size="small" class="flex-wrap" @click.stop>
                  <n-button size="small" type="primary" :loading='Le === String(t.id)' @click='ba(t)'>
                     立即检查 
                  </n-button>
                  <n-button size="small" type="info" secondary="" @click='_a(t)'>
                    编辑
                  </n-button>
                  <n-button size="small" type="error" secondary="" @click='ya(t)'>
                    删除
                  </n-button>
                </n-space>
                </template>
              </n-card>
            </div>
          </n-spin>
          <n-drawer :show='Bt' @update:show='Bt = $event' :width='Il' placement="right" @after-leave='Pl'>
            <n-drawer-content v-if='M' class="task-detail-drawer" closable="" :native-scrollbar='false' body-content-style="padding: 8px 20px 20px;">
              <internal-scrollbar :style='{"max-height": "calc(100vh - 168px)"}'>
                <div class="task-list-card__body min-w-0 pr-1">
                  <div class="task-list-card__config-panel">
                    <div class="min-w-0 flex flex-col gap-1">
                      <div class="task-list-card__field-label">
秒拍
                      </div>
                      <div v-if='toBoolFlag(M.miaopai_enabled) && Pt(M).length' class="task-list-card__accounts flex flex-col gap-2.5">
                        <render-vnode v-for="(t, s) in Pt(M)" :key='`mp-${t}`' :render='() => wl(t, {roleLabel: "秒拍", index: s, total: Pt(M).length})' />
                      </div>
                      <n-tag v-else-if='toBoolFlag(M.miaopai_enabled) && !(Pt(M).length)' size="small" type="warning" :bordered='false' class="self-start">
                        未绑定账号
                      </n-tag>
                      <n-tag v-else size="small" :bordered='false' class="self-start">
                        已关闭
                      </n-tag>
                    </div>
                    <div class="min-w-0 flex flex-col gap-1">
                      <div class="task-list-card__field-label">
上新判定
                      </div>
                      <div class="task-list-card__field-value break-words">
{{ Nn() }}
                      </div>
                    </div>
                    <div class="min-w-0 flex flex-col gap-1">
                      <div class="task-list-card__field-label">
价格区间（选填）
                      </div>
                      <div class="task-list-card__summary">
{{ _s(M) }}
                      </div>
                    </div>
                  </div>
                  <div class="task-list-card__foot-meta">
                    <div class="task-list-card__foot-row flex flex-wrap items-center gap-2 min-w-0">
                      <span class="task-list-card__foot-label shrink-0">
推送机器人
                      </span>
                      <span v-if='toBoolFlagAlias(M.dingtalk_push_enabled) && Array.isArray(M.dingtalk_robot_indices) && M.dingtalk_robot_indices.length' class="task-list-card__foot-value text-xs min-w-0 break-words">
{{ M.dingtalk_robot_indices.map((t) => ts(t)).filter(Boolean).join("、") || "—" }}
                      </span>
                      <n-tag v-else-if='toBoolFlagAlias(M.dingtalk_push_enabled) && !(Array.isArray(M.dingtalk_robot_indices) && M.dingtalk_robot_indices.length)' size="small" :bordered='false'>
                        默认全部
                      </n-tag>
                      <n-tag v-else size="small" :bordered='false'>
                        已关闭
                      </n-tag>
                    </div>
                    <div class="task-list-card__foot-row flex flex-wrap gap-x-2 gap-y-0.5 min-w-0">
                      <span class="task-list-card__foot-label shrink-0">
上次自动检查
                      </span>
                      <span class="task-list-card__foot-value text-xs min-w-0 break-words">
{{ hs(M) }}
                      </span>
                    </div>
                  </div>
                </div>
              </internal-scrollbar>
              <template #header>
              <div class="task-drawer-header min-w-0">
                <div class="task-drawer-header__title font-semibold text-base leading-snug break-words">
{{ fe(M) }}
                </div>
                <span v-if='Zt(M)' class="text-xs text-[var(--n-text-color-3)] mt-1 block break-words">
{{ Zt(M) }}
                </span>
                <span :class='[M.enabled ? "sxjk-status-pill sxjk-status-pill--run" : "sxjk-status-pill sxjk-status-pill--pause text-[var(--n-text-color-2)]", "task-drawer-header__status mt-2"]'>
                  <span class="sxjk-status-dot" aria-hidden="true" />
                  <span class="sxjk-status-label">
{{ M.enabled ? "运行中" : "暂停中" }}
                  </span>
                </span>
              </div>
              </template>
              <template #footer>
              <n-space justify="end" size="small" class="flex-wrap">
                <n-button size="small" type="primary" :loading='Le === String(M.id)' @click='ba(M)'>
                   立即检查 
                </n-button>
                <n-button size="small" tertiary="" @click='zs(M)'>
                  库中数据
                </n-button>
                <n-button size="small" tertiary="" :loading='he.has(String(M.id))' @click='wa(M)'>
                   同步库中 
                </n-button>
                <n-button size="small" type="info" secondary="" @click='_a(M)'>
                  编辑
                </n-button>
                <n-button size="small" type="error" secondary="" @click='ya(M)'>
                  删除
                </n-button>
              </n-space>
              </template>
            </n-drawer-content>
          </n-drawer>
        </div>
        <div class="mt-3 flex justify-end flex-shrink-0">
          <n-pagination :page='ce' @update:page='ce = $event' :page-size='Ce' @update:pageSize='Ce = $event; Al()' :page-count='ft' :disabled='Re' show-size-picker="" :page-sizes='[10, 15, 20, 50]' show-quick-jumper="" />
        </div>
      </div>
      <template #header>
      <div class="tasks-page-header w-full min-w-0">
        <div class="tasks-page-header__toolbar">
          <div class="flex items-center gap-2 min-w-0 flex-shrink-0">
            <span class="font-medium flex-shrink-0">
店铺监听
            </span>
            <span v-if='Ha' class="text-12px text-[var(--n-text-color-3)] hidden sm:inline whitespace-nowrap">
{{ Ha }}
            </span>
          </div>
          <n-space size="small" class="tasks-header-actions flex-shrink-0 flex-wrap" align="center">
            <n-radio-group :value='_e' @update:value='_e = $event' size="small">
              <n-radio-button value="table">
                表格
              </n-radio-button>
              <n-radio-button value="card">
                卡片
              </n-radio-button>
            </n-radio-group>
            <div class="h-4 w-[1px] bg-[var(--n-border-color)] hidden sm:block mx-1" />
            <n-popover trigger="hover" placement="bottom-end" :show-arrow='true' scrollable="" :style='{"max-width": "min(440px, 94vw)"}' :content-style='{padding: "12px 14px", maxHeight: "min(72vh, 520px)", overflowY: "auto"}'>
              <div class="text-sm leading-relaxed space-y-2.5">
                <p class="m-0 mb-1 text-[11px] leading-snug text-[var(--n-text-color-3)]">
 标题颜色：主题色=步骤 · 绿色=推送说明 · 蓝色=操作（与全域监听一致） 
                </p>
                <p class="m-0 mb-1 text-[11px] leading-snug text-[var(--n-text-color-3)]">
 本页只盯「店铺最新」第 1 页，与全域监听数据完全分开。 
                </p>
                <section class="m-0">
                  <div class="font-medium mb-1" :style='{color: I.primaryColor}'>
1. 店铺链接
                  </div>
                  <p class="m-0 text-[var(--n-text-color-2)]">
 在表单最上方粘贴浏览器地址栏里的店铺页链接（含 userId）即可，无需再填分组 ID。可点「在浏览器中打开店铺页」对照核对。 
                  </p>
                  <p class="m-0 text-[var(--n-text-color-2)] mt-1">
 保存时会用当前第一个监听账号：先请求店铺「最新」列表，再请求个人页「头部」接口补全昵称、店铺名与头像；列表无商品时主要依赖头部接口。接口未单独下发店铺名时主标题会用昵称。 
                  </p>
                </section>
                <section class="m-0">
                  <div class="font-medium mb-1" :style='{color: I.successColor}'>
2. 推送去重
                  </div>
                  <p class="m-0 text-[var(--n-text-color-2)]">
 是否推送过，只看「日志 → 店铺推送」里记过的商品 ID；清空该日志后同一商品可再次推送。 
                  </p>
                </section>
                <section class="m-0">
                  <div class="font-medium mb-1" :style='{color: I.infoColor}'>
3. 检查
                  </div>
                  <p class="m-0 text-[var(--n-text-color-2)]">
 开启后会按间隔自动拉取；也可点「立即检查」马上执行一轮。 
                  </p>
                </section>
                <section class="m-0">
                  <div class="font-medium mb-1" :style='{color: I.warningColor}'>
4. 网络环境（重要）
                  </div>
                  <p class="m-0 text-[var(--n-text-color-2)]">
                    <span :style='{color: I.warningColor}'>
禁止使用 VPN
                    </span>
                     ，与全域监听相同，否则接口容易不稳定。 
                  </p>
                </section>
                <div class="pt-2 border-t border-[var(--n-border-color)] flex flex-wrap gap-2">
                  <n-button size="tiny" type="primary" @click="procurement.openVideoTutorial('XY-N04')">
                    ▶ 看本页实操短片 (XY-N04)
                  </n-button>
                  <n-button size="tiny" secondary @click="procurement.openHelpDrawer('xyShopMonitors', 'XY-N04')">
                    打开完整图文指南
                  </n-button>
                </div>
              </div>
              <template #trigger>
              <n-button size="small" secondary="">
                使用教程
              </n-button>
              </template>
            </n-popover>
            <n-button size="small" secondary="" @click='Rl'>
               日志查询 
              <template #icon>
              <n-icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm1 7V3.5L19.5 9H15zM8 13h8v2H8v-2zm0 4h8v2H8v-2zm0-8h5v2H8V9z" />
                </svg>
              </n-icon>
              </template>
            </n-button>
            <div class="h-4 w-[1px] bg-[var(--n-border-color)] hidden sm:block mx-1" />
            <n-button-group size="small">
              <n-button secondary="" :disabled='(le.length === 0) || xl' @click='Ss(true)'>
                 批量开启 
                <template #icon>
                <n-icon>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </n-icon>
                </template>
              </n-button>
              <n-button secondary="" :disabled='le.length === 0' @click='Ss(false)'>
                 批量暂停 
                <template #icon>
                <n-icon>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                  </svg>
                </n-icon>
                </template>
              </n-button>
            </n-button-group>
            <n-button type="primary" size="small" @click='Ln'>
               添加监听 
              <template #icon>
              <n-icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                </svg>
              </n-icon>
              </template>
            </n-button>
          </n-space>
        </div>
        <sxjk-page-notice-banner page-key="shop-monitors" />
        <div class="flex flex-col gap-1 mt-2 w-full min-w-0">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1 w-full min-w-0">
            <span class="text-sm shrink-0">
轮询间隔
            </span>
            <n-input-number :value='z' class="w-36" :min='minSafeShopPollMs' :max='MAX_POLL_MS' :step='1000' :precision='0' @update:value='re' />
            <span class="text-sm opacity-80 shrink-0">
毫秒
            </span>
            <n-button quaternary size="tiny" type="primary" class="shrink-0" @click="applyRecommendedShopPollMs">
              按当前账号数填入安全下限
            </n-button>
          </div>
          <p class="text-xs opacity-70 m-0 leading-snug">
 防风控硬围栏（只可设慢、不可设快）：多账号轮流检查，当前 {{ activeShopAccCount || 1 }} 个可用账号安全下限 {{ minSafeShopPollMs }} 毫秒（{{ Math.round(minSafeShopPollMs / 1000) }} 秒），严禁调快。 
          </p>
        </div>
      </div>
      </template>
    </n-card>
  </div>
  <n-modal :show='it' @update:show='it = $event' preset="card" :title='As' class="shop-snapshot-preview-modal" :style='{width: "min(960px, 96vw)"}' :content-style='{paddingTop: "12px"}'>
    <n-spin :show='we'>
      <n-alert v-if='!we && ee' type="info" :bordered='false' class="mb-3">
        {{ ee }}
      </n-alert>
      <div v-if='!we && Q.length' class="shop-snapshot-toolbar mb-3">
        <n-input :value='rt' @update:value='rt = $event' clearable="" placeholder="搜索标题或商品 ID" :style='{width: "min(360px, 100%)"}' />
        <p v-if='Bn' class="shop-snapshot-toolbar__meta mb-0">
 共 {{ Q.length }} 条 · 匹配 {{ Lt.length }} 条 
        </p>
      </div>
      <div v-if='(!we && Q.length) && !Lt.length' class="shop-snapshot-empty-filter text-sm opacity-70 py-6 text-center">
 没有匹配的商品 
      </div>
      <div v-if='!we && Lt.length' class="shop-snapshot-grid">
        <div v-for="t in Lt" :key='t.itemId' class="shop-snapshot-card" :style='{backgroundColor: I.cardColor}'>
          <n-popconfirm positive-text="移除" negative-text="取消" @positive-click='Vn(t)'>
             从库中列表移除？下次轮询将视为新商品，可再次推送。 
            <template #trigger>
            <n-button class="shop-snapshot-card__delete" size="tiny" tertiary="" type="error" :loading='Na === String(t.itemId || "")' @click.stop>
               删除 
            </n-button>
            </template>
          </n-popconfirm>
          <div class="shop-snapshot-card__link" role="button" tabindex="0" title="点击查看闲鱼商品页" :style='{backgroundColor: I.cardColor, color: I.textColor1}' @click='za(t)' @keydown.enter.prevent='za(t)' @keydown.space.prevent='za(t)'>
            <div class="shop-snapshot-card__img-wrap">
              <img v-if='Ts(t.pics?.[0])' :src='Ts(t.pics?.[0])' alt="" class="shop-snapshot-card__img" loading="lazy" referrerpolicy="no-referrer" />
              <div v-else class="shop-snapshot-card__img shop-snapshot-card__img--placeholder">
无图
              </div>
            </div>
            <div class="shop-snapshot-card__body" :style='{backgroundColor: I.cardColor, color: I.textColor1}'>
              <div class="shop-snapshot-card__title">
{{ t.title || "—" }}
              </div>
              <div v-if='Ns(t)' class="shop-snapshot-card__sub">
{{ Ns(t) }}
              </div>
              <div class="shop-snapshot-card__price-row">
                <span class="shop-snapshot-card__price">
{{ t.price ? `¥${t.price}` : "—" }}
                </span>
              </div>
              <div class="shop-snapshot-card__id">
商品 ID {{ t.itemId }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p v-if='!we && (ot || Ut)' class="text-xs opacity-60 mt-4 mb-0 leading-snug">
 保存时间 {{ ot || "—" }} · 指纹 {{ Ut || "—" }}
      </p>
    </n-spin>
  </n-modal>
  <n-modal :show='Tt' preset="card" :title='Ia' class="shop-pull-progress-modal" :style='{width: "min(440px, 92vw)"}' :bordered='false' :closable='$n' :mask-closable='false' :close-on-esc='false' @update:show='En'>
    <div class="shop-pull-progress">
      <div class="shop-pull-progress__shop">
        <n-avatar v-if='Ca' round="" :size='44' :src='Ca' class="shop-pull-progress__avatar" :img-props='{alt: ""}' />
        <div v-else class="shop-pull-progress__avatar shop-pull-progress__avatar--placeholder">
店
        </div>
        <div class="shop-pull-progress__shop-meta min-w-0">
          <div class="shop-pull-progress__shop-name truncate">
{{ Is || "店铺" }}
          </div>
          <div class="shop-pull-progress__hint">
{{ Cs ? "正在写入库中列表" : T === "success" ? "可以关闭" : "可重试或稍后同步" }}
          </div>
        </div>
      </div>
      <div class="shop-pull-progress__stats">
        <div class="shop-pull-progress__stat">
          <div class="shop-pull-progress__stat-value">
{{ Ge }}
          </div>
          <div class="shop-pull-progress__stat-label">
已拉页数
          </div>
        </div>
        <div class="shop-pull-progress__stat-divider" />
        <div class="shop-pull-progress__stat">
          <div class="shop-pull-progress__stat-value">
{{ lt }}
          </div>
          <div class="shop-pull-progress__stat-label">
已入库条数
          </div>
        </div>
      </div>
      <div v-if='Cs' class="shop-pull-progress__bar-wrap">
        <n-progress type="line" :percentage='On' :processing='true' :show-indicator='false' :height='8' status="success" rail-color="rgba(46, 204, 113, 0.18)" />
      </div>
      <div v-else-if='!(Cs) && T === "success"' class="shop-pull-progress__bar-wrap">
        <n-progress type="line" :percentage='100' :show-indicator='false' :height='8' status="success" />
      </div>
      <p :class='["shop-pull-progress__status", {"shop-pull-progress__status--error": T === "error", "shop-pull-progress__status--ok": T === "success"}]'>
{{ Fn }}
      </p>
    </div>
    <template v-if='T === "error"' #footer>
    <n-space justify="end">
      <n-button @click='Ma'>
        稍后手动同步
      </n-button>
      <n-button type="primary" @click='Gn'>
        重试
      </n-button>
    </n-space>
    </template>
    <template v-else-if='T === "success"' #footer>
    <n-space justify="end">
      <n-button type="primary" @click='Ma'>
        完成
      </n-button>
    </n-space>
    </template>
  </n-modal>
  <n-modal :show='$' @update:show='$ = $event' preset="card" :title='X ? "编辑监听" : "添加监听"' class="task-edit-modal" :style='{width: ne === "more" ? "min(1280px, 96vw)" : "min(820px, 94vw)"}' :mask-closable='false' :auto-focus='!X'>
    <n-form label-placement="top" label-width="auto" class="add-task-form task-edit-form w-full">
      <div class="task-edit-form-nav">
        <n-tabs :value='ne' @update:value='ne = $event' type="line" size="medium" class="task-edit-form-nav-tabs">
          <n-tab-pane v-for="t in Tl" :key='t.value' :name='t.value' :tab='t.label' />
        </n-tabs>
      </div>
      <div ref="Nl" class="task-edit-form-body">
        <div v-show='ne === "basic"' class="task-edit-form-pane">
          <n-grid cols="2" :x-gap='20' :y-gap='16'>
            <n-grid-item :span='2'>
              <n-form-item label="店铺链接" required="">
                <div class="w-full min-w-0">
                  <n-input :value='n.shop_link' @update:value='n.shop_link = $event' class="w-full" placeholder="例如：https://www.goofish.com/personal?userId=2217678073179" clearable="" />
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                    <n-button size="small" secondary="" @click='dn'>
                      在浏览器中打开店铺页
                    </n-button>
                    <n-avatar v-if='ps' round="" :size='40' :src='ps' class="shop-monitor-form-preview-avatar" :img-props='{alt: ""}' />
                    <n-spin v-else-if='!(ps) && F.loading' :size='18' />
                    <div v-if='pa || ca' class="flex flex-col min-w-0 gap-0.5 max-w-[min(100%,320px)]">
                      <span v-if='pa' class="text-sm font-medium text-[var(--n-text-color-1)] truncate leading-snug">
{{ pa }}
                      </span>
                      <span v-if='ca' class="text-xs text-[var(--n-text-color-3)] truncate leading-snug">
昵称 {{ ca }}
                      </span>
                    </div>
                  </div>
                  <p v-if='F.error' class="text-xs text-[var(--n-warning-color)] mt-1 mb-0 leading-snug">
                    {{ F.error }} 
                    <n-button v-if='isGuestCookieNeedAuthError(F.error)' text="" type="primary" size="tiny" class="ml-1 align-baseline" :loading='yt' @click='fn'>
                       获取游客登录 
                    </n-button>
                  </p>
                  <p v-else-if='!(F.error) && O' class="text-xs text-[var(--n-text-color-3)] mt-1 mb-0 leading-snug">
{{ O }}
                  </p>
                  <p class="text-xs opacity-70 mt-1 mb-0 leading-snug">
 可粘贴店铺页、个人页或商品页链接，也可填纯数字卖家 ID。填写后会自动拉取店铺名称、昵称与头像。 
                  </p>
                </div>
              </n-form-item>
            </n-grid-item>
            <n-grid-item>
              <n-form-item label="启用监听">
                <div class="w-full min-w-0">
                  <n-switch :value='n.enabled' @update:value='n.enabled = $event' />
                </div>
              </n-form-item>
            </n-grid-item>
            <n-grid-item>
              <n-form-item label="价格区间（元，选填）">
                <div class="w-full">
                  <n-space class="w-full" align="center" :wrap='false'>
                    <n-input :value='n.price_from' @update:value='n.price_from = $event' class="flex-1 min-w-0" placeholder="最低" clearable="" />
                    <span class="shrink-0 opacity-60">
~
                    </span>
                    <n-input :value='n.price_to' @update:value='n.price_to = $event' class="flex-1 min-w-0" placeholder="最高" clearable="" />
                  </n-space>
                  <p class="text-xs opacity-70 mt-1 mb-0 leading-snug">
 留空不限制；解析不出价格的条目不会拦截。 
                  </p>
                </div>
              </n-form-item>
            </n-grid-item>
            <n-grid-item :span='2' class="min-w-0">
              <div ref="Vt" class="task-form-dingtalk-anchor">
                <n-alert v-if='q' type="error" :show-icon='true' :bordered='false' closable="" class="mb-2" @close='q = null'>
                  <span v-if='q === "need_robot"'>
 请先勾选推送机器人；在「全局配置 → 钉钉设置」里添加后，下拉中才会有选项。 
                  </span>
                  <span v-else>
 所选中有「不可用」机器人，请到「全局配置 → 钉钉设置」里通过连接测试后再勾选保存。 
                  </span>
                </n-alert>
                <n-form-item :required='!!n.dingtalk_push_enabled' :validation-status='Ya' :feedback='zl'>
                  <div class="w-full min-w-0 flex flex-col gap-2 items-start">
                    <n-switch :value='n.dingtalk_push_enabled' @update:value='n.dingtalk_push_enabled = $event' class="shrink-0 self-start" />
                    <div v-if='n.dingtalk_push_enabled' class="min-w-0 w-full flex flex-col gap-1.5">
                      <dingtalk-robot-checkbox-list :model-value='n.dingtalk_robot_indices' @update:modelValue='n.dingtalk_robot_indices = $event' :options='Gl' :reloading='mt' @add='Ll' @reload='Mt({silent: false})' />
                    </div>
                    <p class="text-xs m-0 w-full leading-snug font-medium" :style='{color: I.errorColor}'>
 尽量多添加几个机器人，避免发送超限。 
                    </p>
                  </div>
                  <template #label>
                  <span class="inline-flex items-center gap-1">
                     钉钉上新推送 
                    <n-tooltip placement="top">
                       重新加载钉钉机器人 
                      <template #trigger>
                      <n-button text="" size="tiny" :loading='mt' class="!px-0.5" @click.stop='Mt({silent: false})'>
                        <template #icon>
                        <n-icon :size='16'>
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M17.65 6.35A7.95 7.95 0 0 0 12 4V1L7 6l5 5V7c2.76 0 5 2.24 5 5a5 5 0 0 1-8.9 3.1L6.24 17.9A7 7 0 0 0 19 13c0-3.87-3.13-7-7-7zM6.35 17.65A7.95 7.95 0 0 0 12 20v3l5-5-5-5v3a5 5 0 0 1-5-5c0-1.07.34-2.06.92-2.88L6.11 8.24A7.96 7.96 0 0 0 4 13c0 3.87 3.13 7 7 7 .17 0 .33 0 .5-.02a8 8 0 0 1-5.15-2.33z" />
                          </svg>
                        </n-icon>
                        </template>
                      </n-button>
                      </template>
                    </n-tooltip>
                  </span>
                  </template>
                </n-form-item>
              </div>
            </n-grid-item>
          </n-grid>
        </div>
        <div v-show='ne === "more"' class="task-edit-form-pane task-form-more-pane w-full min-w-0 flex flex-col">
          <n-grid cols="2" :x-gap='20' :y-gap='16'>
            <n-grid-item class="min-w-0">
              <n-form-item class="pipe-kw-form-item w-full min-w-0" label-align="left">
                <div class="w-full min-w-0">
                  <n-input :value='n.match_sub' @update:value='n.match_sub = $event' type="textarea" class="w-full" placeholder="例：iPhone15|14Pro|苹果13mini|SE" :autosize='{minRows: 2, maxRows: 5}' :maxlength='MAX_KEYWORD_TOTAL' show-count="" />
                  <div v-if='me.length || ss' class="mt-2 pipe-kw-preview">
                    <div v-if='me.length' class="pipe-kw-pills flex flex-wrap gap-1.5">
                      <div v-for="(t, s) in me" :key='"ms-" + s' class="pipe-kw-pill pipe-kw-pill--info">
                        <span class="pipe-kw-pill__text">
{{ t }}
                        </span>
                        <span class="pipe-kw-pill__del-slot">
                          <button type="button" class="pipe-kw-pill__del" title="删除" aria-label="删除该关键词" @click='ta("match_sub", s)'>
                            <span class="pipe-kw-pill__del-icon" aria-hidden="true">
×
                            </span>
                          </button>
                        </span>
                      </div>
                    </div>
                    <p v-else-if='!(me.length) && ss' class="text-xs text-[var(--n-warning-color)] mb-0 leading-snug">
 无法拆成有效词：请检查分隔符两侧是否有内容（支持 |、中英文逗号）。 
                    </p>
                  </div>
                  <p v-if='ns.length' class="text-xs m-0 mt-1 leading-snug text-[var(--n-warning-color)]">
{{ ns.join("；") }}
                  </p>
                  <p class="text-xs mt-1 mb-0 leading-snug font-medium" :style='{color: I.errorColor}'>
                     使用 
                    <code class="text-[11px]">
|
                    </code>
                     分割，例：
                    <code class="text-[11px]">
iPhone15|14Pro|苹果13mini|SE
                    </code>
                    ；标题命中任意一段即会推送；匹配时忽略大小写与标题/词中的空格。必须严格按 
                    <code class="text-[11px]">
|
                    </code>
                     分割符填写，否则不会出数据。 
                  </p>
                </div>
                <template #label>
                <div class="pipe-kw-label-bar">
                  <span class="pipe-kw-label-bar__title">
包含的关键词
                  </span>
                  <div class="pipe-kw-label-bar__actions">
                    <n-button size="tiny" tertiary="" @click='rs("match_sub")'>
                       从全局词库添加 
                    </n-button>
                  </div>
                </div>
                </template>
              </n-form-item>
            </n-grid-item>
            <n-grid-item class="min-w-0">
              <n-form-item class="pipe-kw-form-item w-full min-w-0" label-align="left">
                <div class="w-full min-w-0">
                  <n-input :value='n.exclude_keywords' @update:value='n.exclude_keywords = $event' type="textarea" class="w-full" placeholder="例：翻新|组装 或 翻新，组装（只盯标题；不过滤卖家昵称）" :autosize='{minRows: 2, maxRows: 5}' :maxlength='MAX_KEYWORD_TOTAL' show-count="" />
                  <div v-if='ea.length || ls' class="mt-2 pipe-kw-preview">
                    <div v-if='ea.length' class="pipe-kw-pills flex flex-wrap gap-1.5">
                      <div v-for="(t, s) in ea" :key='"ex-" + s' class="pipe-kw-pill pipe-kw-pill--warn">
                        <span class="pipe-kw-pill__text">
{{ t }}
                        </span>
                        <span class="pipe-kw-pill__del-slot">
                          <button type="button" class="pipe-kw-pill__del" title="删除" aria-label="删除该排除词" @click='ta("exclude_keywords", s)'>
                            <span class="pipe-kw-pill__del-icon" aria-hidden="true">
×
                            </span>
                          </button>
                        </span>
                      </div>
                    </div>
                    <p v-else-if='!(ea.length) && ls' class="text-xs text-[var(--n-warning-color)] mb-0 leading-snug">
 无法拆成有效词：请检查分隔符两侧是否有内容（支持 |、中英文逗号）。 
                    </p>
                  </div>
                  <p v-if='is.length' class="text-xs m-0 mt-1 leading-snug text-[var(--n-warning-color)]">
{{ is.join("；") }}
                  </p>
                  <p class="text-xs opacity-70 mt-1 mb-0 leading-snug">
                     使用 
                    <code class="text-[11px]">
|
                    </code>
                     分割，例：
                    <code class="text-[11px]">
翻新|组装|山寨
                    </code>
                    ；
                    <span class="pipe-kw-hint-em">
标题含任一段则不推送；与包含词相同，忽略大小写与空格。
                    </span>
                  </p>
                </div>
                <template #label>
                <div class="pipe-kw-label-bar">
                  <span class="pipe-kw-label-bar__title">
排除关键词（可不填）
                  </span>
                  <n-button size="tiny" tertiary="" class="pipe-kw-label-bar__action" @click='rs("exclude_keywords")'>
                     从全局词库添加 
                  </n-button>
                </div>
                </template>
              </n-form-item>
            </n-grid-item>
            <n-grid-item v-if='me.length' :span='2' class="min-w-0">
              <div class="w-full min-w-0 space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <n-button size="tiny" tertiary="" class="px-1" @click='_t = !_t'>
                    {{ _t ? "收起" : "展开" }}各词段价格（可选） 
                    <span v-if='Wl' class="opacity-70">
·已填
                    </span>
                  </n-button>
                  <n-button size="tiny" tertiary="" :disabled='!me.length' @click='on'>
                     批量设置价格 
                  </n-button>
                </div>
                <div v-show='_t' class="rounded border border-[var(--n-border-color)] overflow-hidden">
                  <div class="grid grid-cols-2 gap-2">
                    <div v-for="(t, s) in me" :key='"mspr-" + s + "-" + normalizeMatchKeyword(t)' class="rounded border border-[var(--n-border-color)] space-y-2 min-w-0 bg-[var(--n-color-modal)]">
                      <div class="flex items-start justify-between gap-2">
                        <span class="text-xs font-medium break-all flex-1 min-w-0 leading-snug">
{{ t }}
                        </span>
                        <n-button size="tiny" tertiary="" type="error" class="shrink-0" @click='ta("match_sub", s)'>
                           删除 
                        </n-button>
                      </div>
                      <div class="grid grid-cols-2 gap-2">
                        <div class="min-w-0">
                          <div class="text-[11px] opacity-70 mb-0.5">
最低价（元）
                          </div>
                          <n-input size="small" :value='n.match_sub_price_ranges[normalizeMatchKeyword(t)]?.min ?? ""' placeholder="不限" :input-props='{inputmode: "decimal", autocomplete: "off", spellcheck: false}' @update:value='ds(t, "min", $event)' />
                        </div>
                        <div class="min-w-0">
                          <div class="text-[11px] opacity-70 mb-0.5">
最高价（元）
                          </div>
                          <n-input size="small" :value='n.match_sub_price_ranges[normalizeMatchKeyword(t)]?.max ?? ""' placeholder="不限" :input-props='{inputmode: "decimal", autocomplete: "off", spellcheck: false}' @update:value='ds(t, "max", $event)' />
                        </div>
                      </div>
                    </div>
                  </div>
                  <p class="text-xs opacity-70 px-2 py-1.5 mb-0 border-t border-[var(--n-border-color)] leading-snug">
 需要一次改多个词段价格时，点「批量设置价格」在弹窗里勾选并填写。仅对填了价格的词段生效。下方「价格区间」仍可限制整页商品。 
                  </p>
                </div>
              </div>
            </n-grid-item>
          </n-grid>
          <n-grid cols="3" :x-gap='32' :y-gap='8' class="task-form-more-auto-row min-w-0">
            <n-grid-item class="min-w-0">
              <n-form-item label="秒拍账号" :required='!!n.miaopai_enabled' :validation-status='Ht' :feedback='Ul'>
                <div class="w-full min-w-0 flex flex-col gap-2 items-start">
                  <n-switch :value='n.miaopai_enabled' @update:value='n.miaopai_enabled = $event' class="shrink-0 self-start" />
                  <div v-if='n.miaopai_enabled' class="min-w-0 w-full flex flex-col gap-1.5">
                    <n-select :value='n.miaopai_account_ids' class="w-full" multiple="" filterable="" clearable="" :max-tag-count='0' :options='ga' :render-label='Qa' :render-tag='Ja' :status='Ht' placeholder="勾选用于秒拍的闲鱼账号（可多选）" @update:value='es' />
                    <dingtalk-robot-picked-list :model-value='n.miaopai_account_ids' :options='ga' @update:modelValue='es' />
                    <miaopai-deliver-address-field :account-id='(n.miaopai_account_ids && n.miaopai_account_ids[0]) || n.miaopai_account_id' :deliver-id='n.miaopai_deliver_id' :deliver-label='n.miaopai_deliver_label' @update:deliverId='n.miaopai_deliver_id = $event' @update:deliverLabel='n.miaopai_deliver_label = $event' />
                  </div>
                  <div v-if='n.miaopai_enabled' class="text-xs leading-snug space-y-1 font-medium" :style='{color: I.errorColor}'>
                    <p class="m-0 opacity-95">
 温馨提示：请勿用于随意测试；若短时间内命中较多商品，可能连续触发大量下单尝试，请谨慎使用。 
                    </p>
                  </div>
                </div>
              </n-form-item>
            </n-grid-item>
            <n-grid-item class="min-w-0">
              <div ref="shopFormGreetingSectionEl" class="task-form-greeting-anchor w-full min-w-0 shrink-0">
                <div class="task-form-more-section-title">
打招呼与私聊
                </div>
                <div class="task-form-greeting-fields w-full min-w-0 flex flex-col gap-2 items-start">
                  <p v-if='va' class="text-xs text-[var(--n-text-color-2)] m-0 leading-snug">
 当前为「钉钉点击发送」，须先开启上方「钉钉上新推送」，快捷链接才会随钉钉卡片下发。 
                  </p>
                  <div class="flex flex-wrap items-center gap-3">
                    <n-switch :value='n.greeting_enabled' class="shrink-0 self-start" :disabled='be' @update:value='Sn' />
                    <span v-if='n.greeting_enabled && xn' class="inline-flex items-center gap-1.5 text-xs shrink-0" :style='{color: I.successColor}'>
                      <span class="rounded-full shrink-0" :style='{width: "10px", height: "10px", backgroundColor: I.successColor}' title="WS 已连上；发测试会再建会话，失败可重试" />
                       私聊就绪 
                    </span>
                  </div>
                  <div :class='["w-full min-w-0 flex flex-col gap-2", be ? "pointer-events-none opacity-50 select-none" : ""]'>
                    <div v-if='n.greeting_enabled' class="flex flex-col gap-2">
                      <n-form-item label="私聊账号" label-placement="top" required="" :show-feedback='false' class="m-0 w-full min-w-0">
                        <div class="w-full min-w-0 space-y-1">
                          <n-select :value='n.xianyu_account_id' @update:value='n.xianyu_account_id = $event; ms()' :options='vs' :render-label='Qa' :render-tag='Ja' :disabled='!vs.length' placeholder="先在上方勾选监听账号或秒拍账号，再选择用于私聊的账号" filterable="" clearable="" class="w-full" />
                        </div>
                      </n-form-item>
                      <n-form-item v-if='n.greeting_enabled && String(n.xianyu_account_id || "").trim()' label="发送方式" label-placement="top" class="m-0">
                        <n-radio-group :value='n.greeting_delivery_mode' @update:value='n.greeting_delivery_mode = $event' size="small">
                          <n-space vertical="" :size='8'>
                            <n-radio value="dingtalk_click">
                              钉钉点击发送
                            </n-radio>
                            <p class="text-xs opacity-70 text-[var(--n-text-color-2)] m-0 leading-snug pl-6">
 推送里带链接，点一下再发私聊。 
                            </p>
                            <n-radio value="auto">
                              全自动发送
                            </n-radio>
                            <p class="text-xs opacity-70 text-[var(--n-text-color-2)] m-0 leading-snug pl-6">
 发现新宝贝后自动发话术，不阻塞检查；钉钉链接仍保留，可手动再发。 
                            </p>
                          </n-space>
                        </n-radio-group>
                      </n-form-item>
                      <p class="text-xs opacity-70 text-[var(--n-text-color-2)] m-0 leading-relaxed">
                        <template v-if='n.greeting_delivery_mode === "auto"'>
                           上新后会自动发打招呼；钉钉里仍带「给商家发消息」链接，需要时可再点一次。 
                        </template>
                        <template v-else>
                           钉钉推送里会带「给商家发消息」链接，点一下可在闲鱼打开与该卖家的私聊。 
                        </template>
                         打招呼与测试均须账号模式，使用上方所选「私聊账号」。 
                      </p>
                      <n-form-item v-if='n.greeting_enabled' label="打招呼内容" label-placement="top" required="" :show-feedback='false' class="m-0 w-full min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <n-button size="small" tertiary="" :disabled='be || !n.greeting_enabled' @click='fs'>
                             选择打招呼内容 
                          </n-button>
                          <n-button size="small" secondary="" :disabled='be || !n.greeting_enabled' @click='fs'>
                             编辑 
                          </n-button>
                          <n-tooltip placement="top-start" :show-arrow='true'>
                            <div class="text-xs max-w-xs leading-relaxed">
 须已打开打招呼开关并至少选一条话术。使用上方所选「私聊账号」发测试。勾选几条就按顺序发几条，每条间隔约 100ms（含文字与图片话术）。 
                            </div>
                            <template #trigger>
                            <span class="inline-flex">
                              <n-button size="small" type="primary" :disabled='wn' @click='Cn'>
                                 点击测试 
                              </n-button>
                            </span>
                            </template>
                          </n-tooltip>
                          <n-tooltip v-if='bt > 0' trigger="hover" placement="top-start" :show-arrow='true'>
                            <div class="text-xs whitespace-pre-wrap max-w-[min(90vw,22rem)] leading-relaxed">
                              <div v-for="(t, s) in yn" :key='"shop-gt-" + s'>
{{ t }}
                              </div>
                            </div>
                            <template #trigger>
                            <span class="text-xs cursor-default text-[var(--n-text-color-2)] underline decoration-dotted underline-offset-2">
 已选 {{ bt }} 条 
                            </span>
                            </template>
                          </n-tooltip>
                          <span v-else class="text-xs text-[var(--n-text-color-3)]">
尚未选择
                          </span>
                        </div>
                      </n-form-item>
                    </div>
                    <p class="text-xs opacity-70 text-[var(--n-text-color-2)] m-0 leading-relaxed">
                      <template v-if='n.greeting_delivery_mode === "auto"'>
                         全自动发送：发现新宝贝后由本机私聊账号直接发话术，可不开启钉钉推送。 
                      </template>
                      <template v-else>
                         钉钉点击发送：仅在钉钉推送成功时附带快捷链接，群内点开后再由本机闲鱼账号发送。 
                      </template>
                    </p>
                  </div>
                </div>
              </div>
            </n-grid-item>
          </n-grid>
        </div>
      </div>
    </n-form>
    <template #footer>
    <n-space justify="end">
      <n-button @click='$ = false'>
        取消
      </n-button>
      <n-button type="primary" @click='Rn'>
        保存
      </n-button>
    </n-space>
    </template>
  </n-modal>
  <sxjk-greeting-picker-modal :show='fa' @update:show='fa = $event' :initial-checked-ids='n.greeting_template_ids ?? []' save-hint="保存店铺监听后，勾选结果会写入本条。" :upload-account-id='String(n.xianyu_account_id || "").trim()' @confirmed='kn' @catalog-updated='st = $event' />
  <n-modal :show='kt' @update:show='kt = $event' preset="card" title="AI 生成包含关键词" :bordered='false' :segmented='{content: true, footer: "soft"}' :style='{width: "min(520px, 94vw)"}'>
    <n-spin :show='et'>
      <div class="space-y-3">
        <p class="text-xs opacity-70 m-0 leading-snug">
 参考店铺名生成包含词：标题里出现任意一段即符合（多段是「或」；匹配时忽略大小写与空格）。 
        </p>
        <n-form-item label="参考关键词（可修改）" label-placement="top" :show-feedback='false'>
          <n-input :value='la' @update:value='la = $event' placeholder="例如：相机、镜头" />
        </n-form-item>
        <n-form-item label="生成倾向（提示词）" label-placement="top" :show-feedback='false'>
          <n-select :value='aa' @update:value='aa = $event' :options='ql' class="w-full" />
        </n-form-item>
        <n-form-item label="补充说明（可选）" label-placement="top" :show-feedback='false'>
          <n-input :value='sa' @update:value='sa = $event' type="textarea" placeholder="例如：只要国行；不要配件" :autosize='{minRows: 2, maxRows: 4}' />
        </n-form-item>
        <n-space>
          <n-button type="primary" :loading='et' @click='Xl'>
            生成
          </n-button>
          <n-button tertiary="" :disabled='!Pe.length' @click='Yl'>
            全选
          </n-button>
          <n-button tertiary="" :disabled='!Pe.length' @click='Ql'>
            清空勾选
          </n-button>
        </n-space>
        <template v-if='Pe.length'>
          <p class="text-xs font-medium m-0 mb-1">
候选词（可多选）
          </p>
          <n-checkbox-group :value='Ae' @update:value='Ae = $event' class="grid grid-cols-2 gap-x-4 gap-y-1 max-h-[min(260px,45vh)] overflow-y-auto">
            <n-checkbox v-for="t in Pe" :key='t' :value='t' :label='t' class="min-w-0 break-words" />
          </n-checkbox-group>
        </template>
      </div>
    </n-spin>
    <template #footer>
    <n-space justify="end">
      <n-button @click='kt = false'>
        关闭
      </n-button>
      <n-button type="primary" :disabled='!Ae.length' @click='Zl'>
         填入包含的关键词 
      </n-button>
    </n-space>
    </template>
  </n-modal>
  <n-modal :show='tt' @update:show='tt = $event' preset="card" title="批量设置词段价格" :bordered='false' :segmented='{content: true, footer: "soft"}' :style='{width: "min(440px, 94vw)"}'>
    <div class="space-y-3">
      <p class="text-xs opacity-70 m-0 leading-relaxed">
 勾选要修改的词段，填写最低价或最高价（可只填一侧），确定后写入。未填的那一侧保持各词段当前输入框里的值。 
      </p>
      <n-space size="small" wrap="">
        <n-button size="tiny" tertiary="" @click='an'>
          全选
        </n-button>
        <n-button size="tiny" tertiary="" :disabled='!Me.length' @click='sn'>
           取消勾选 
        </n-button>
      </n-space>
      <internal-scrollbar :style='{"max-height": "min(36vh, 260px)"}'>
        <div class="flex flex-col gap-2 pr-2">
          <n-checkbox v-for="(t, s) in me" :key='(("msbatch-" + s) + "-") + normalizeMatchKeyword(t)' :checked='Me.includes(s)' @update:checked='tn(s, !!$event)'>
            <span class="text-sm break-all">
{{ t }}
            </span>
          </n-checkbox>
        </div>
      </internal-scrollbar>
      <n-grid cols="2" :x-gap='16' :y-gap='0'>
        <n-grid-item>
          <n-form-item label="最低价（元）" label-placement="top" :show-feedback='false'>
            <n-input size="small" :value='na' placeholder="选填" :input-props='{inputmode: "decimal", autocomplete: "off", spellcheck: false}' @update:value='ln' />
          </n-form-item>
        </n-grid-item>
        <n-grid-item>
          <n-form-item label="最高价（元）" label-placement="top" :show-feedback='false'>
            <n-input size="small" :value='ia' placeholder="选填" :input-props='{inputmode: "decimal", autocomplete: "off", spellcheck: false}' @update:value='nn' />
          </n-form-item>
        </n-grid-item>
      </n-grid>
    </div>
    <template #footer>
    <n-space justify="end">
      <n-button @click='tt = false'>
        取消
      </n-button>
      <n-button type="primary" @click='rn'>
        确定
      </n-button>
    </n-space>
    </template>
  </n-modal>
  <n-modal :show='Je' @update:show='Je = $event' preset="card" :title='Fe === "exclude_keywords" ? "从全局排除词库添加" : "从全局包含词库添加"' :bordered='false' :segmented='{content: true, footer: "soft"}' :style='{width: "min(480px, 92vw)"}'>
    <p class="text-xs opacity-70 mt-0 mb-2">
 勾选要追加的词（已出现在本任务中的不会出现）。保存任务后生效。 
    </p>
    <n-checkbox-group :value='Ze' @update:value='Ze = $event' class="flex flex-col gap-1">
      <n-checkbox v-for="t in os" :key='t' :value='t' :label='t' />
    </n-checkbox-group>
    <template #footer>
    <n-space justify="end">
      <n-button @click='Je = false'>
        取消
      </n-button>
      <n-button type="primary" @click='Hl'>
        追加到本任务
      </n-button>
    </n-space>
    </template>
  </n-modal>
</div>

</template>
