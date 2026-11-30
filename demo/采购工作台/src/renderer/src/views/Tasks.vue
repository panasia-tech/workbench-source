<script setup>
import SxjkDivisionPicker from './tasks/SxjkDivisionPicker.vue'
import { generateMatchKeywords as Go, getAppConfig as Wo, getDivisionCascaderOptions as Vo, getGlobalKeywords as jo, getPollIntervalGuide as Ko, getDeviceListenPolicy as po } from '@/api/xySxjk.js'
import RenderVnode from '@/components/RenderVnode.vue'
import SxjkPageNoticeBanner from '@/components/SxjkPageNoticeBanner.vue'
import DingtalkRobotCheckboxList from '@/components/sxjk-im-test/DingtalkRobotCheckboxList.vue'
import DingtalkRobotPickedList from '@/components/sxjk-im-test/DingtalkRobotPickedList.vue'
import MiaopaiDeliverAddressField from '@/components/sxjk-im-test/MiaopaiDeliverAddressField.vue'
import SxjkGreetingPickerModal from '@/components/sxjk-im-test/SxjkGreetingPickerModal.vue'
import { useGsapTableBodyRows as vr } from '@/composables/useGsapTableBodyRows.js'
import { useProcurementStore } from '@/stores/procurement.js'
import { getMinSafePollSec, validatePollIntervalSec } from '@shared/poll-guardrail.js'
import { useSxjkClientPrefStore as yo } from '@/stores/sxjkClientPref.js'
import { useSxjkListenStore as Aa } from '@/stores/sxjkListen.js'
import { useSxjkShopListenStore as ho } from '@/stores/sxjkShopListen.js'
import { getEnablePrivacyMask as No, isAccountLoggedIn as Ho, maskPhone as Jo, normalizeAccountMeta as Pa, pickAccountMeta as Lo, renderAccountCell as Oo, renderAccountStatus as Ma, renderRemarkDecorated as $o } from '@/utils/account.js'
import { syncDingtalkRobots as br } from '@/utils/dingtalk-cloud-sync.js'
import { classifyListenError as Yo } from '@/utils/error.js'
import { hasDingtalkRobotWebhook as Vs, normalizeErrorMsg as nl, toBoolFlag as ll, toBoolFlagAlias as tl } from '@/utils/format.js'
import { GUEST_AUTH_GUIDE_TIP as Io, GUEST_AUTH_STEPS as Ao, GUEST_OPENED_TIP as Gs, ensureGuestCookie as Hs, isGuestCookieExpired as Zo, probeGuestCookie as qs, runGuestCookieAuthInAppWindow as qo } from '@/utils/guest-auth.js'
import { KEYWORD_SPLIT_RE as Na, MAX_KEYWORD_COUNT as $l, MAX_KEYWORD_LEN as zl, MAX_KEYWORD_TOTAL as Ct, mergeKeywords as Xo, normalizeKeywordInput as Ys } from '@/utils/keywords.js'
import { buildDivisionIndex as un, buildLimitView as lr, canEnableMore as Do, fetchLimitState as Eo, formatLimitSummary as er, isLimitReached as tr, normalizeAreaTokens as Et, resolveAreaLabel as dn, summarizeUsage as ar } from '@/utils/limit.js'
import { getExcludedAccountIds as sr, getTaskListenAccountIds as Fo, normalizeListenAccountIds as sl, normalizeListenTaskIds as At, resolveListenCookie as Qo } from '@/utils/listen.js'
import { SESSION_CHECKED_FLAG as zs, uuidv4 as Bo } from '@/utils/monitor.js'
import { notifyListenStepResult as Uo } from '@/utils/notify.js'
import { MAX_INTERVAL_SEC as To, MIN_INTERVAL_SEC as Co, formatTimeRange as Ol, isScheduleEnabled as Ds, isTaskCurrentlyEnabled as Ks, normalizeTimeHM as Ws, resolveScheduleStart as Ro } from '@/utils/schedule.js'
import { loadSellerBlacklist as zo } from '@/utils/seller-blacklist.js'
import { fetchAllGlobalGreetings as cr, fetchImTestTargetSafe as dr, formatGreetingTemplateLabel as fr, normalizeGreetingDeliveryMode as Qs, normalizeMatchKeyword as Oe } from '@/utils/sxjk-im-test-config.js'
import { NAlert, NAutoComplete, NAvatar, NAvatar as en, NButton, NButtonGroup, NCard, NCheckbox, NCheckboxGroup, NDataTable, NDrawer, NDrawerContent, NEmpty, NForm, NFormItem, NGrid, NGridItem, NIcon, NInput, NInputNumber, NModal, NPagination, NPopover, NRadio, NRadioButton, NRadioGroup, NScrollbar, NSelect, NSpace, NSpin, NSwitch, NTabPane, NTabs, NTag, NTooltip, useDialog as hr, useMessage as rn, useNotification as Tr, useThemeVars as cn } from 'naive-ui'
import { storeToRefs as Fs } from 'pinia'
import { computed as h, createBlock as D, createElementBlock as p, createElementVNode as n, createVNode as r, h as b, nextTick as Se, normalizeClass as it, normalizeStyle as ee, onMounted as qi, onUnmounted as Yi, ref as k, toDisplayString as T, unref as s, watch as ae, withModifiers as Pt } from 'vue'
import { useRouter as Hi } from 'vue-router'

defineOptions({ name: 'Tasks' })

const Cr=Object.freeze({allowListenAccountMultiTasks:!1,allowPollIntervalBelowGuide:!1});
async function Ar(){try{const y=await po({custom:{silentError:!0}});return{allowListenAccountMultiTasks:y?.allowListenAccountMultiTasks===!0,allowPollIntervalBelowGuide:y?.allowPollIntervalBelowGuide===!0}}catch{return{...Cr}}};

const Kl=Object.freeze([[1,30],[2,15],[3,10],[4,8],[5,6],[6,5],[7,4],[10,3]]);
function Jr(y){if(!Array.isArray(y))return[];const f=[];for(const C of y){if(!C||typeof C!="object"||String(C.xianyuMode??C.xianyu_mode??"").toLowerCase()!=="account")continue;const x=Math.floor(Number(C.listenAccountCount??C.listen_account_count??0)),E=Number(C.intervalSeconds??C.interval_seconds);x<1||!Number.isFinite(E)||E<3||f.push({count:x,sec:E})}f.sort((C,N)=>C.count-N.count);const S=new Map;for(const{count:C,sec:N}of f)S.set(C,N);return[...S.entries()].sort((C,N)=>C[0]-N[0])}function Gl(y){const f=Number(y);return Number.isFinite(f)?Math.abs(f-Math.round(f))<1e-6?String(Math.round(f)):String(Math.round(f*100)/100):"?"}function Ra(y,f){let S=Array.isArray(f)&&f.length?f.map(([x,E])=>[Math.floor(Number(x)),Number(E)]).filter(([x,E])=>x>=1&&Number.isFinite(E)&&E>=3):[];S.length||(S=Kl.map(x=>[...x]));const C=Math.max(1,Math.floor(Number(y)||1)),N=S[S.length-1][0];if(C>=N)return S[S.length-1][1];for(let x=0;x<S.length;x++)if(C===S[x][0])return S[x][1];for(let x=0;x<S.length-1;x++){const[E,j]=S[x],[z,$]=S[x+1];if(C>E&&C<z){const G=(C-E)/(z-E);return Math.round((j+G*($-j))*10)/10}}return S[S.length-1][1]}function eu(y){const f=Array.isArray(y)&&y.length?y:[...Kl],S="可用账号越多，单次轮询摊到每个号上的压力相对小一些，间隔可适当缩短。以下为经验参考（整段检查间隔，单位秒），进页时会向服务器拉取最新：",C=f.map(([x,E])=>{const j=Gl(E);return x===1?`· 1 个账号：建议约 ${j} 秒`:`· ${x} 个：约 ${j} 秒`});return[S,...C,"介于上表相邻两行之间时可大致按比例估算。实际以闲鱼策略为准；多账号遇风控自动拉长间隔时，界面上可能出现小数秒。游客模式请用整数秒。"]}function tn(y,f,S){const C=Math.max(1,Math.floor(Number(f)||0));if(C<1)return null;const N=Ra(C,S),x=Number(y);if(!Number.isFinite(x)||!Number.isFinite(N))return null;if(x+1e-9<N){const E=Gl(N);return`当前 ${Gl(x)} 秒过短，${C} 个账号建议至少 ${E} 秒`}return null}function tu(y,f,S,C){const N=f.length,x=Array.from({length:N},()=>({})),E=Math.max(0,Math.floor(Number(S)||0));if(E<1)return x;const j=Array.isArray(C)&&C.length?C:[...Kl];if(!j.length)return x;const z=j.map(te=>te[0]),$=1,G=N-2;if(G<$)return x;let Y=[];if(E<=z[0])Y=[$];else if(E>=z[z.length-1])Y=[G];else{let te=!1;for(let H=0;H<z.length;H++)if(E===z[H]){Y=[$+H],te=!0;break}if(!te){for(let H=0;H<z.length-1;H++)if(E>z[H]&&E<z[H+1]){Y=[$+H,$+H+1],te=!0;break}}te||(Y=[G])}const Me={color:y.primaryColor,fontWeight:"600"};for(const te of Y)te>=0&&te<N&&(x[te]=Me);return x}
const lu={class:"task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden",style:{height:"100%"}},
au={class:"task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col",style:{height:"100%"}},
su={class:"tasks-page-header w-full min-w-0"},
nu={class:"tasks-page-header__toolbar"},
iu={class:"flex items-center gap-2 min-w-0 flex-shrink-0"},
ou={key:0,class:"text-12px text-[var(--n-text-color-3)] hidden sm:inline whitespace-nowrap"},
ru={class:"task-usage-tutorial text-sm leading-relaxed space-y-2.5"},
uu={class:"m-0"},
du={class:"m-0"},
cu={class:"m-0"},
fu={class:"m-0"},
vu={class:"m-0 text-[var(--n-text-color-2)]"},
pu={class:"flex flex-col gap-1 mt-2 w-full min-w-0"},
mu={class:"flex flex-wrap items-center gap-x-3 gap-y-1 w-full min-w-0"},
gu={class:"text-xs leading-relaxed space-y-1.5"},
_u={class:"text-xs opacity-70 m-0 leading-snug"},
ku={key:0,class:"poll-interval-below-hint m-0 text-xs leading-snug"},
bu={class:"task-card-body flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col gap-3"},
hu={class:"sxjk-list-empty-wrap flex w-full items-center justify-center min-h-[min(50vh,22rem)] py-6"},
yu={key:0,class:"flex flex-1 flex-col items-center justify-center py-6 min-h-[min(50vh,22rem)]"},
wu={key:1,class:"task-card-grid pr-1 pb-1"},
xu={class:"task-list-card__header flex items-center gap-2 min-w-0 w-full"},
Su={class:"flex-1 min-w-0 flex flex-col gap-0.5"},
Tu={class:"flex items-center gap-1.5 min-w-0"},
Cu={class:"task-list-card__title font-semibold leading-tight truncate text-sm"},
Au=["title"],
Iu={class:"sxjk-status-label"},
Mu={key:0,class:"text-[10px] leading-none text-[var(--n-text-color-3)]"},
Pu={class:"task-list-card__body task-list-card__body--compact min-w-0"},
Nu={class:"task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1"},
Eu={class:"task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1"},
Lu={class:"task-listen-block flex flex-col items-center gap-0.5 shrink-0 flex-1"},
Ru={class:"task-list-card__check-meta"},
Fu={class:"task-list-card__check-meta-value text-xs min-w-0 truncate"},
Ou={class:"task-list-card__check-meta-value text-xs min-w-0 truncate"},
ju={key:0,class:"task-list-card__key-summary m-0 text-xs leading-snug text-[var(--n-text-color-2)]"},
zu={class:"task-drawer-header min-w-0"},
$u={class:"task-drawer-header__title font-semibold text-base leading-snug break-words"},
Uu=["title"],
Du={class:"sxjk-status-label"},
Bu={class:"task-list-card__body min-w-0 pr-1"},
Gu={class:"task-list-card__config-panel"},
Ku={class:"min-w-0 flex flex-col gap-1"},
Vu={class:"task-list-card__price-time flex flex-col gap-1 min-w-0"},
Wu={class:"task-list-card__summary text-xs"},
Hu={class:"task-list-card__rules-panel"},
qu={class:"task-list-card__pipe-group"},
Yu={key:1,class:"task-list-card__pipe-empty mt-1.5"},
Xu={class:"task-list-card__pipe-group"},
Qu={key:1,class:"task-list-card__pipe-empty mt-1.5"},
Zu={class:"task-list-card__pipe-group"},
Ju={key:1,class:"task-list-card__pipe-empty mt-1.5"},
ed={class:"task-list-card__foot-meta"},
td={class:"task-list-card__foot-value text-xs min-w-0 break-words"},
ld={class:"task-list-card__foot-row flex flex-wrap gap-x-2 gap-y-0.5 min-w-0"},
ad={class:"task-list-card__foot-value text-xs min-w-0 break-words"},
sd={key:0,class:"task-list-card__foot-row flex flex-wrap gap-x-2 gap-y-0.5 min-w-0"},
nd={class:"task-list-card__foot-value text-xs min-w-0 break-words"},
id={class:"mt-3 flex justify-end flex-shrink-0"},
od={key:0,class:"m-0 mb-3 text-[13px] text-[var(--n-text-color-2)]"},
rd={key:0,class:"mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-[var(--n-text-color-3)]"},
ud={class:"text-xs leading-relaxed"},
dd={key:2,class:"text-xs opacity-90 mb-2 leading-relaxed text-[var(--n-text-color-3)]"},
cd={class:"mb-3 flex flex-wrap items-center gap-2"},
fd={key:5,class:"mt-2 flex items-start gap-2 text-xs leading-snug text-[var(--n-text-color-3)]"},
vd={class:"cursor-default border-b border-dotted border-[var(--n-border-color)] text-[var(--n-text-color)]"},
pd={class:"task-edit-form-nav"},
md={class:"task-edit-form-pane"},
gd={class:"w-full min-w-0"},
_d={key:0,class:"text-xs m-0 mt-1 leading-snug text-[var(--n-warning-color)]"},
kd={key:1,class:"text-xs mt-1 mb-0 leading-snug"},
bd={class:"text-xs leading-relaxed whitespace-pre-wrap"},
hd={class:"w-full"},
yd={class:"w-full min-w-0"},
wd={key:0,class:"text-xs opacity-70 mt-1 mb-0 leading-snug text-[var(--n-text-color-2)]"},
xd={class:"w-full min-w-0"},
Sd={class:"quick-filter-grid"},
Td={class:"text-xs mt-1 mb-0 leading-snug"},
Cd={class:"w-full min-w-0"},
Ad={key:0,class:"text-xs opacity-80 m-0 mb-1 leading-snug text-[var(--n-text-color-2)]"},
Id={class:"task-edit-form-pane task-form-more-pane w-full min-w-0 flex flex-col"},
Md={class:"pipe-kw-label-bar"},
Pd={class:"pipe-kw-label-bar__actions"},
Nd={class:"w-full min-w-0"},
Ed={key:0,class:"mt-2 pipe-kw-preview"},
Ld={key:0,class:"pipe-kw-pills flex flex-wrap gap-1.5"},
Rd={class:"pipe-kw-pill__text"},
Fd={class:"pipe-kw-pill__del-slot"},
Od=["onClick"],
jd={key:1,class:"text-xs text-[var(--n-warning-color)] mb-0 leading-snug"},
zd={key:1,class:"text-xs m-0 mt-1 leading-snug text-[var(--n-warning-color)]"},
$d={class:"pipe-kw-label-bar"},
Ud={class:"w-full min-w-0"},
Dd={key:0,class:"mt-2 pipe-kw-preview"},
Bd={key:0,class:"pipe-kw-pills flex flex-wrap gap-1.5"},
Gd={class:"pipe-kw-pill__text"},
Kd={class:"pipe-kw-pill__del-slot"},
Vd=["onClick"],
Wd={key:1,class:"text-xs text-[var(--n-warning-color)] mb-0 leading-snug"},
Hd={key:1,class:"text-xs m-0 mt-1 leading-snug text-[var(--n-warning-color)]"},
qd={class:"w-full min-w-0 space-y-2"},
Yd={class:"flex flex-wrap items-center gap-2"},
Xd={key:0,class:"opacity-70"},
Qd={class:"rounded border border-[var(--n-border-color)] overflow-hidden"},
Zd={class:"grid grid-cols-2 gap-2"},
Jd={class:"flex items-start justify-between gap-2"},
ec={class:"text-xs font-medium break-all flex-1 min-w-0 leading-snug"},
tc={class:"grid grid-cols-2 gap-2"},
lc={class:"min-w-0"},
ac={class:"min-w-0"},
sc={class:"w-full min-w-0"},
nc={key:0,class:"mt-2 pipe-kw-preview"},
ic={key:0,class:"pipe-kw-pills flex flex-wrap gap-1.5"},
oc={class:"pipe-kw-pill__text"},
rc={class:"pipe-kw-pill__del-slot"},
uc=["onClick"],
dc={key:1,class:"text-xs text-[var(--n-warning-color)] mb-0 leading-snug"},
cc={class:"text-xs opacity-70 mt-1 mb-0 leading-snug"},
fc={class:"text-xs max-h-56 overflow-y-auto break-all leading-relaxed pr-1 space-y-1.5"},
vc={key:1,class:"opacity-80"},
pc={key:0},
mc={key:1},
gc={class:"inline-flex items-center gap-1"},
_c={class:"w-full min-w-0 flex flex-col gap-2 items-start"},
kc={key:0,class:"min-w-0 w-full flex flex-col gap-1.5"},
bc={class:"w-full min-w-0 flex flex-col gap-2 items-start"},
hc={key:0,class:"min-w-0 w-full flex flex-col gap-1.5"},
yc={class:"task-form-greeting-fields w-full min-w-0 flex flex-col gap-2 items-start"},
wc={class:"flex flex-wrap items-center gap-3"},
xc={key:0,class:"w-full min-w-0 flex flex-col gap-2"},
Sc={class:"flex flex-col gap-2"},
Tc={class:"w-full min-w-0 space-y-1"},
Cc={class:"text-xs opacity-70 text-[var(--n-text-color-2)] m-0 leading-relaxed"},
Ac={class:"flex flex-wrap items-center gap-2"},
Ic={class:"inline-flex"},
Mc={class:"text-xs cursor-default text-[var(--n-text-color-2)] underline decoration-dotted underline-offset-2"},
Pc={class:"text-xs whitespace-pre-wrap max-w-[min(90vw,22rem)] leading-relaxed"},
Nc={key:1,class:"text-xs text-[var(--n-text-color-3)]"},
Ec={class:"space-y-3"},
Lc={class:"flex flex-col gap-2 pr-2"},
Rc={class:"text-sm break-all"},
Fc={class:"space-y-3"},
il="filterAny",
Oc=5,
ln="sxjk.tasks.listViewMode",
an=3,
sn=100,
jc=60,
nn=3540

const f=rn(),S=Tr(),C=hr(),N=Hi(),x=cn(),E=k(!0),j=["#18a058","#2080f0","#f0a020","#d03050","#70c0e8","#a040f0","#f050a0"];
function z(t){const e=String(t?.keyword||"").trim();return e?e.slice(0,1).toUpperCase():"监"}
function $(t){const e=String(t?.keyword||"").trim();if(!e)return{background:"transparent",border:"1px solid var(--n-border-color)",color:"var(--n-text-color-3)"};let l=0;for(let u=0;u<e.length;u++)l+=e.charCodeAt(u);const a=j[l%j.length];return{background:"transparent",border:`1px solid ${a}`,color:a,fontWeight:"600",fontSize:"15px"}}
const G=k(Date.now());
let Y=null;
function Me(t){return Jo(String(t||"").trim(),E.value)}
function te(t,e={}){const l=String(t||"").trim();return Oo({h:b,NAvatar:en,NTag:NTag,meta:le.value[l],id:l,opts:e,isMonitorAccountSelectable:ve,displayPhone:Me})}
async function H(){E.value=await No()}
const ue=[1,2,3,4,5,10,15,30,45,60].map(t=>({label:`${t} 分钟`,value:t}));
function Pe(t){const e=Number(t);return!Number.isFinite(e)||e<3||e>86400?NaN:Math.round(e*100)/100}
function Ne(t){const e=Number(t),l=Math.min(60,Math.max(1,Math.ceil((Number.isFinite(e)?e:300)/60))),a=ue.map(v=>v.value);if(a.includes(l))return l;let u=5,d=1/0;for(const v of a){const m=Math.abs(v-l);m<d&&(d=m,u=v)}return u}
const Ee=k([]),pe=h(()=>{const t=Jr(Ee.value);return t.length?t:[...Kl]});
async function Lt(){try{const t=await Ko({custom:{silentError:!0}});Ee.value=Array.isArray(t?.list)?t.list:[]}catch{Ee.value=[]}}
function Ke(){Lt(),Cn(),ct(),Ql(),ri(),Jn()}
const Le=[{label:"不限",value:""},{label:"最新（优先新上架）",value:"latest"},{label:"1 天内",value:"1"},{label:"3 天内",value:"3"},{label:"7 天内",value:"7"},{label:"14 天内",value:"14"}],ot={publish_latest:"latest",publish_1:"1",publish_3:"3",publish_7:"7",publish_14:"14"},Ve=[{type:"group",label:"新发布",key:"sxjk-sort-grp-xf",children:[{label:"最新",value:"publish_latest"},{label:"1天内",value:"publish_1"},{label:"3天内",value:"publish_3"},{label:"7天内",value:"publish_7"},{label:"14天内",value:"publish_14"}]},{type:"group",label:"综合",key:"sxjk-sort-grp-zh",children:[{label:"综合",value:""},{label:"最近活跃",value:"modify_desc"},{label:"距离最近",value:"pos_asc"},{label:"信用排序",value:"credit_desc"}]},{type:"group",label:"新降价",key:"sxjk-sort-grp-jj",children:[{label:"新降价",value:"reduce_desc"}]},{type:"group",label:"价格",key:"sxjk-sort-grp-jg",children:[{label:"价格从低到高",value:"price_asc"},{label:"价格从高到低",value:"price_desc"}]}];
function Rt(t){const e=[];for(const l of t)if(l?.type==="group"&&Array.isArray(l.children))for(const a of l.children)a&&Object.prototype.hasOwnProperty.call(a,"value")&&e.push(a);return e}
const rt=Rt(Ve),We=["publish_latest"];
function ke(t){const e=String(t||"").trim();return e==="create_desc"?"publish_latest":e}
function He(t){if(String(t||"").trim()==="create_desc")return!0;const l=ke(t);return rt.some(a=>String(a.value)===l)}
const Re=rt.reduce((t,e)=>(t[e.value]=e.label,t),{}),ut=[{label:"不限",value:il},{label:"个人闲置",value:"filterPersonal"},{label:"验货宝",value:"filterAppraise"},{label:"验号担保",value:"gameAccountInsurance"},{label:"包邮",value:"filterFreePostage"},{label:"超赞鱼小铺",value:"filterHighLevelYxpSeller"},{label:"全新",value:"filterNew"},{label:"严选",value:"inspectedPhone"},{label:"转卖",value:"filterOneKeyResell"}],Ft=ut.reduce((t,e)=>(t[e.value]=e.label,t),{});
function de(t){const e=String(t??"").trim();if(!e)return[];const l=[];for(const a of e.split(Na)){const u=a.trim();if(!(!u||u.length>zl)&&(l.push(u),l.length>=$l))break}return l}
function qe(t){const e=String(t??"").trim();if(!e)return[];const l=new Set,a=[];for(const u of e.split(Na)){const d=u.trim();if(!d||d.length>zl)continue;const v=d.toLowerCase();if(!l.has(v)&&(l.add(v),a.push(d),a.length>=$l))break}return a}
function Ye(t){const e=[],l=String(t??""),a=l.trim();if(!a)return e;/｜/.test(l)&&e.push("全角｜会按竖线拆开；也可用逗号、顿号、分号或换行分隔");const u=a.split(Na);u.length>1&&u.some(L=>L.trim()==="")&&e.push("有多余分隔符导致空段（空段会被忽略）");const d=u.map(L=>L.trim()).filter(Boolean),v=d.filter(L=>L.length>zl).length;v>0&&e.push(`有 ${v} 段超过 ${zl} 字，超出部分不生效`),d.length>$l&&e.push(`共 ${d.length} 段，仅前 ${$l} 段生效`);const m=new Set;let M=0;for(const L of d){const U=L.toLowerCase();m.has(U)?M++:m.add(U)}return M>0&&e.push("有重复词段，生效时会去重"),e}
function Xe(t){return t.length?b(NSpace,{size:4,wrap:!0,class:"pipe-kw-tag-row"},{default:()=>t.map(e=>b(NTag,{size:"small",type:"info",bordered:!1},{default:()=>e}))}):null}
const Qe=k(!1),be=k(!1),je=k(!1);
function R(t,e,l){try{if(Aa().isTaskPollInFlight(l))return"正在检查…"}catch{}if(Number.isFinite(e)&&e<=t){const a=Math.floor((t-e)/1e3),u=String(l?.last_poll_error||"").trim();return a>=15&&u?u.length>40?`${u.slice(0,37)}…`:u:a>=60?"检查未成功，请查看搜索记录":"等待检查…"}return new Date(e).toLocaleTimeString("zh-CN",{hour12:!1,hour:"2-digit",minute:"2-digit",second:"2-digit"})}
function g(t){if(!t?.enabled)return null;if(Ks(t)){const e=Ol(t.schedule_start,t.schedule_stop),l=G.value,a=Ro(t,new Date(l));if(a!=null&&Number.isFinite(a)&&a>0){const d=new Date(l+a).toLocaleTimeString("zh-CN",{hour12:!1,hour:"2-digit",minute:"2-digit",second:"2-digit"});return e?`静默中，约 ${d} 恢复（不执行 ${e}）`:`静默中，约 ${d} 恢复`}return e?`静默中（不执行 ${e}）`:"静默中"}try{const e=G.value,l=Aa().getTaskNextRunAtMs(t);if(l==null){if(!t.last_run_at)return null;const a=Math.min(86400,Math.max(3,Number(ul.value)||300)),u=new Date(t.last_run_at);if(Number.isNaN(u.getTime()))return null;const d=u.getTime()+a*1e3;return Number.isFinite(d)?R(e,d,t):null}return R(e,l,t)}catch{return null}}
function w(t){return ma(t)||""}
const X=k(null),ne=k(!1),F=h(()=>{const t=X.value;return t&&ce.value.find(e=>e.id===t)||null}),dt=h(()=>typeof window>"u"?520:Math.min(520,Math.round(window.innerWidth*.92)));
function vn(t){t?.id&&(X.value=t.id,ne.value=!0,ct())}
function pn(){X.value=null}
function mn(t){return b("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 20 20",width:14,height:14,fill:"currentColor",style:t?void 0:"transform: rotate(-90deg)","aria-hidden":"true"},[b("path",{"fill-rule":"evenodd",d:"M5.23 7.21a.75.75 0 011.06.02L10 11.084l3.71-3.853a.75.75 0 111.08 1.04l-4.24 4.397a.75.75 0 01-1.08 0L5.25 8.27a.75.75 0 01.02-1.06z","clip-rule":"evenodd"})])}
function Vl(t){const{headerText:e,expanded:l,expandedRef:a,tooltipIfExpanded:u,tooltipIfCollapsed:d}=t,v=l?"收起":"展开";return b("div",{class:"flex items-center gap-0 min-w-0"},[b("span",{class:"min-w-0 truncate"},e),b(NTooltip,{placement:"top",showArrow:!1},{trigger:()=>b(NButton,{text:!0,size:"tiny",class:"!px-0.5 !h-[22px] shrink-0 text-[var(--n-text-color-2)] inline-flex items-center gap-0.5",onClick:m=>{m.preventDefault(),m.stopPropagation(),a.value=!a.value},"aria-label":`${v}：${e}`},{default:()=>[mn(l),b("span",{class:"text-[11px] leading-none whitespace-nowrap"},v)]}),default:()=>l?u:d})])}
function Wl(t,e,l,a){const u=qe(t[e]);if(!u.length)return b(NTag,{size:"small",bordered:!1},()=>a);if(!l){const d=Oc,v=u.slice(0,Math.min(u.length,d)),m=u.length-v.length;return b("div",{class:"task-table-pipe-kw-collapsed min-w-0 max-w-full overflow-hidden",title:u.join(" | ")},b(NSpace,{size:4,wrap:!1,class:"min-w-0"},{default:()=>[...v.map(M=>b(NTag,{size:"small",type:"info",bordered:!1},{default:()=>M})),m>0?b(NTag,{size:"small",bordered:!1},{default:()=>`+${m}`}):null].filter(Boolean)}))}return Xe(u)}
const rl=k([]),he=k([]),le=k({});
async function ct(){try{const t=await window.api.listAccounts();if(t?.ok&&Array.isArray(t.items)){const e={};he.value=t.items.map(l=>{const a=Lo(l);return a?(e[a.id]=a.meta,{label:gn(a.meta,a.id),value:a.id}):{label:"账号",value:""}}).filter(l=>String(l.value||"").trim()),le.value=e,K.hydrateGoofishImWarmupFromAccountList(t.items)}else he.value=[],le.value={}}catch{he.value=[],le.value={}}}
function gn(t,e){return Pa(t,e,E.value)}
function ve(t){return Ho(t)}
function Ot(t){const e=String(t||"").trim();return e?Object.prototype.hasOwnProperty.call(le.value,e):!1}
function _n(t,{boundByOther:e=!1}={}){return e?"该账号已绑在其它任务，请先解绑或换账号":t?ve(t)?"":"闲鱼登录已过期，请到「账号管理」重新登录":"账号不存在或已删除"}
function Fa(t,{usedByOthers:e=null,currentListen:l=new Set}={}){const a=String(t?.value??"").trim(),u=le.value[a],d=ve(u),v=e!=null&&d&&e.has(a)&&!l.has(a),m=!d||v,M=v?"bound":d?"":"expired",L=m?_n(u,{boundByOther:v}):"";return{label:t.label,value:t.value,disabled:m,disableReason:L,disableKind:M}}
function kn(t){const e=Array.isArray(t)?t:[];for(const l of e){if(l?.disabled)continue;const a=String(l?.value??"").trim();if(a)return a}return""}
function Oa(t){const e=String(t?.value??""),l=le.value[e],a=String(t?.disableKind??"").trim(),u=a!=="expired"&&a!=="bound"&&ve(l),d=u&&l?.goofishImRealtimeOk===!0,v=[];a==="bound"?v.push(b(NTag,{size:"small",bordered:!1,type:"info"},{default:()=>"已占用"})):a==="expired"||!u?v.push(Ma(l,{h:b,NTag:NTag})):(v.push(Ma(l,{h:b,NTag:NTag})),d&&v.push(b(NTag,{size:"small",bordered:!1,type:"success"},{default:()=>"实时已连"})));const m=b("span",{class:"inline-flex items-center gap-2 min-w-0 max-w-full align-middle"},[...v,b("span",{class:"truncate min-w-0"},Pa(l,e,E.value))]),M=String(t?.disableReason??"").trim();let L=m;return t?.disabled&&M&&(L=b(NTooltip,{placement:"left",style:{maxWidth:"min(400px, 92vw)"}},{trigger:()=>b("span",{class:"inline-flex items-center gap-1 min-w-0 max-w-full align-middle",style:{cursor:"help"}},[m,b("span",{class:"shrink-0 text-xs",style:{color:"var(--n-text-color-3)"}},"不可选")]),default:()=>b("div",{style:{whiteSpace:"pre-wrap",wordBreak:"break-word",lineHeight:"1.55",fontSize:"13px"}},M)})),$o(b,L,l)}
function ja({option:t,handleClose:e}){const l=String(t?.value??""),a=le.value[l],u=b("span",{class:"inline-flex items-center gap-2 min-w-0 max-w-full align-middle"},[Ma(a,{h:b,NTag:NTag}),b("span",{class:"truncate min-w-0"},Pa(a,l,E.value))]);return typeof e!="function"?u:b(NTag,{size:"small",closable:!0,onClose:d=>{d?.stopPropagation?.(),e()}},{default:()=>u})}
function za(t){const e=String(t||"").trim(),l=he.value.map(a=>Fa(a)).filter(a=>Ot(a.value));return!e||!Ot(e)||l.some(a=>String(a.value)===e),l}
function bn(t){return sl(t).filter(e=>Ot(e)&&ve(le.value[e]))}
const hn=h(()=>{const t=Array.isArray(i.value?.xianyu_listen_account_ids)?i.value.xianyu_listen_account_ids:[],e=sl(t),l=new Set(e),a=Zl.value?new Set:sr(ce.value,ie.value,{onlyEnabledOthers:!1,allowListenAccountMultiTasks:Zl.value});return he.value.map(u=>Fa(u,{usedByOthers:a,currentListen:l})).filter(u=>Ot(u.value))}),yn=h(()=>za(i.value?.xianyu_account_id)),Hl=h(()=>za(i.value?.miaopai_account_id));
function wn(t){const e=String(t||"").trim();e&&(he.value.some(l=>String(l.value)===e)||(he.value=[{label:`已绑定 ${e.slice(0,8)}…（列表中暂无，可保留或重选）`,value:e},...he.value]))}
function xn(t){const e=String(t||"").trim();e&&(he.value.some(l=>String(l.value)===e)||(he.value=[{label:`监控账号 ${e.slice(0,8)}…（列表中暂无，可重选）`,value:e},...he.value]))}
function $a(){i.value.miaopai_account_id=null}
function Sn(t){const e=Array.isArray(t)&&t.length?String(t[0]||"").trim():"";if(!e){$a();return}i.value.miaopai_account_id=e}
function Tn(){const t=i.value.miaopai_account_id;let e=t==null||t===""?"":String(t).trim();return!e||!Ot(e)?"":e}
async function Cn(){if(!rl.value.length)try{const t=await Vo({custom:{silentError:!0}});t?.options?.length&&(rl.value=t.options)}catch(t){console.warn("[Tasks] 行政区选项加载失败",t)}}
const procurement=useProcurementStore();
const K=Aa(),ql=ho(),Yl=yo(),{listenPollIntervalSec:ul}=Fs(Yl),Ze=h(()=>Object.keys(le.value||{}).filter(t=>ve(le.value[t])).length),minSafePollSec=h(()=>getMinSafePollSec(Math.max(1,Ze.value),pe.value)),Ua=h(()=>{const t=Ze.value;return t<1?null:getMinSafePollSec(t,pe.value)}),Da=h(()=>{const t=Ze.value;if(t<1)return null;const c=validatePollIntervalSec(ul.value,t,pe.value);return c.ok?null:c.error});
ae(minSafePollSec,t=>{Ze.value>=1&&Number(ul.value||0)<t&&Yl.saveListenPollIntervalSec(t)});
async function An(t){const e=Math.max(1,Ze.value),c=validatePollIntervalSec(t,e,pe.value);if(!c.ok){f.warning(c.error);return}const l=await Yl.saveListenPollIntervalSec(t);if(!l?.ok){f.warning(l?.error||"保存轮询间隔失败");return}K.restartListenZipper({immediate:!1})}
async function In(){const t=Ze.value;if(t<1){f.warning("请先在账号管理登录至少一个闲鱼账号。");return}const e=getMinSafePollSec(t,pe.value),l=await Yl.saveListenPollIntervalSec(e);if(!l?.ok){f.warning(l?.error||"保存轮询间隔失败");return}K.restartListenZipper({immediate:!1}),f.success(`已填入安全下限：${e} 秒（当前 ${t} 个可用账号，只可设慢不可设快）。`)}
const{tasks:ce,loading:ft,sellerBlacklistUserIds:Mn,sellerBlacklistEntries:Pn}=Fs(K),Ba=h(()=>{const t=Pn.value||[];return t.length?t.map(e=>{const l=String(e?.sellerKey||"").trim(),a=String(e?.nick||"").trim();return a&&l?`${a} · ${l}`:l||""}).filter(Boolean):(Mn.value||[]).map(e=>String(e||"").trim()).filter(Boolean)});
function Nn(t){t&&zo()}
const Ce=k([]),dl=k(!1);
function Xl(t){Ce.value=Array.isArray(t)?t:[]}
async function Ql({silent:t=!0}={}){dl.value=!0;try{const e=await br();if(e?.ok){Xl(e.list),t||f.success("已重新加载钉钉机器人");return}const l=await window.api.getAppConfig();Xl(l?.config?.dingtalkRobots),t||f.warning(e?.error||"未拉到云端，已用本机列表")}catch{try{const e=await window.api.getAppConfig();Xl(e?.config?.dingtalkRobots)}catch{Ce.value=[]}t||f.error("重新加载失败")}finally{dl.value=!1}}
function Ga(t){const e=Math.floor(Number(t));if(!Number.isFinite(e)||e<0)return"";const l=Ce.value[e];return String(l?.name??"").trim()||`机器人 ${e+1}`}
function Ka(){const t=Object.keys(le.value||{}).filter(e=>ve(le.value[e]));return{globalUsableAccountIds:t,hasUsableGlobalAccount:t.length>0}}
function vt(t,e){const l=qe(t);return l.length?{head:l,rest:0}:{head:[],rest:0}}
function En(t){if(!tl(t.dingtalk_push_enabled))return{mode:"off"};const e=Array.isArray(t.dingtalk_robot_indices)?t.dingtalk_robot_indices:[];if(!e.length)return{mode:"unbound"};const l=e.map(d=>Ga(d)).filter(Boolean),a=l.length?l.join("、"):"—",u=e.some(d=>{const v=Math.floor(Number(d)),m=Ce.value[v];return m&&m.available===!1});return{mode:"ok",text:a,hasUnavailable:u}}
function Va(t){if(!t.last_run_at)return"—";try{return new Date(t.last_run_at).toLocaleString("zh-CN",{hour12:!1})}catch{return"—"}}
function Ln(t){if(!String(t?.webhook??"").trim())return"未填写 Webhook，不能作为推送目标；请在「全局配置 → 钉钉设置」中配置后再选。";if(t?.available===!1){const l=String(t?.lastDingtalkTestError??"").trim();return l?`该机器人不可用（连接测试未通过）：${l.slice(0,280)}`:"该机器人不可用：最近一次连接测试未通过，请到「全局配置 → 钉钉设置」对该机器人点击「发送测试消息」通过后再选。"}return""}
const Rn=h(()=>Ce.value.map((t,e)=>{const l=!String(t?.webhook??"").trim()||t?.available===!1;return{label:String(t?.name??"").trim()||`机器人 ${e+1}`,value:e,disabled:l,disableReason:l?Ln(t):""}}));
function pt(t){const e=Math.max(0,Ce.value.length-1),l=Array.isArray(t)?t:[],a=new Set,u=[];for(const d of l){const v=Math.floor(Number(d));!Number.isFinite(v)||v<0||v>e||a.has(v)||(a.add(v),u.push(v))}return u}
const ze=k(1),mt=k(15),Wa=h(()=>ce.value.length),cl=h(()=>Math.max(1,Math.ceil((Wa.value||0)/(mt.value||15)))),fl=h(()=>{const t=mt.value||15,l=((ze.value||1)-1)*t;return ce.value.slice(l,l+t)});
function Fn(){ze.value=1}
ae([Wa,cl],()=>{ze.value>cl.value&&(ze.value=cl.value)});
const me=k([]);
ae([ze,mt],()=>{me.value=[]});
const $e=k("card");
ae($e,t=>{try{localStorage.setItem(ln,t)}catch{}});
function On(t,e){const l=String(t),a=new Set((me.value||[]).map(String));e?a.add(l):a.delete(l),me.value=Array.from(a)}
const Ha=k(null),jn=k(null);
vr(Ha,()=>[fl.value,ze.value,mt.value,ft.value,$e.value],{skipWhen:()=>ft.value||$e.value!=="table"});
const O=k(!1),Zl=k(!1),qa=k(!1),gt=k(null),Ya=h(()=>er(gt.value)),zn=h(()=>tr(gt.value));
async function vl(){gt.value=await Eo({listenTasks:ce.value,shopMonitors:ql.shopMonitors})}
const $n=h(()=>ar(ce.value,ql.shopMonitors));
ae($n,t=>{gt.value&&(gt.value=lr(gt.value,t))});
const ie=k(null),ge=k("basic"),Un=[{label:"基础信息",value:"basic"},{label:"更多信息配置",value:"more"}],pl=k(null),Dn=k(null),_e=k(null);
function Bn(){N.push({path:"/basic-config",query:{tab:"dingtalk"}})}
function Gn(){N.push({path:"/logs"})}
const _t=k(!1),i=k({keyword:"",match_sub:"",match_sub_price_ranges:{},exclude_keywords:"回收",exclude_seller_keywords:"",price_from:"",price_to:"",publish_days:"",sort_mode:"publish_latest",sort_latest_within_minutes:30,quick_filters:[il],division_nationwide:!1,division_leaf_ids:[],interval_minutes:5,guest_poll_interval_sec:300,guest_cookie_header:"",guest_cookie_updated_at:"",account_poll_interval_sec:300,interval_jitter_enabled:!1,enabled:!0,xianyu_mode:"account",xianyu_listen_account_ids:[],xianyu_account_id:null,miaopai_account_id:null,miaopai_enabled:!1,miaopai_deliver_id:"",miaopai_deliver_label:"",filter_pushed_enabled:!0,dingtalk_push_enabled:!1,dingtalk_robot_indices:[],greeting_enabled:!1,greeting_template_ids:[],greeting_delivery_mode:"dingtalk_click"}),Xa=h(()=>{if(!i.value.dingtalk_push_enabled)return;const t=pt(i.value.dingtalk_robot_indices);if(!t.length&&!Ce.value.length||_e.value==="robot_unavailable"||t.some(e=>Ce.value[e]?.available===!1))return"error"}),Kn=h(()=>{if(Xa.value!=="error")return;if(!pt(i.value.dingtalk_robot_indices).length)return"还没有可用的推送机器人"}),Jl=h(()=>{if(!i.value.miaopai_enabled)return;const t=String(i.value.miaopai_account_id||"").trim();if(!t||!ve(le.value[t]))return"error"}),Vn=h(()=>Jl.value!=="error"?void 0:String(i.value.miaopai_account_id||"").trim()?"所选秒拍账号登录已过期或未就绪":"请选择一个秒拍账号");
ae(()=>i.value.xianyu_mode,(t,e)=>{if(!_t.value){if(t==="guest"&&e==="account"){const l=Pe(i.value.account_poll_interval_sec);i.value.guest_poll_interval_sec=Number.isFinite(l)&&l>=3&&l<=86400?Math.floor(l):300}if(t==="guest"&&We.includes(ke(i.value.sort_mode))&&(i.value.sort_mode="publish_3"),t==="account"&&e==="guest"){const l=Math.floor(Number(i.value.guest_poll_interval_sec));i.value.account_poll_interval_sec=Number.isFinite(l)&&l>=3&&l<=86400?Pe(l):300,i.value.sort_mode="publish_latest",i.value.sort_latest_within_minutes=30}}});
const ea=k(null),Wn=h(()=>String(i.value.xianyu_mode||"").trim()!=="account"?Ve.map(e=>e?.type!=="group"||!Array.isArray(e.children)?e:{...e,children:e.children.map(l=>We.includes(String(l?.value??""))?{...l,disabled:!0}:l)}):Ve),Qa=h(()=>eu(pe.value)),Hn=h(()=>tu(x.value,Qa.value,Ze.value,pe.value)),jt=k(!1),zt=k(!1);
function qn(t){if(jt.value){i.value.quick_filters=Array.isArray(t)?[...t]:[];return}const e=Array.isArray(i.value.quick_filters)?[...i.value.quick_filters]:[],l=Array.isArray(t)?[...t]:[],a=il,u=l.includes(a),d=At(l);if(u&&d.length>0){l.filter(m=>!e.includes(m)).includes(a)?i.value.quick_filters=[a]:i.value.quick_filters=d;return}if(d.length===0&&!u){i.value.quick_filters=[a];return}i.value.quick_filters=l}
ae(()=>At(i.value.quick_filters).length,(t,e)=>{if(!O.value)return;const l=e??0;t>=an&&t>l&&f.warning(`已选 ${t} 项快速筛选，须同时满足全部条件，结果可能很少或没有。可适当减少勾选。`)});
const Yn=h(()=>At(i.value.quick_filters).length),Za=h(()=>Yn.value>=an),Ae=h(()=>de(i.value.match_sub)),Ue=k(!0),Xn=h(()=>{const t=i.value.match_sub_price_ranges||{};for(const e of Object.values(t))if(!(!e||typeof e!="object")&&(String(e.min??"").trim()||String(e.max??"").trim()))return!0;return!1}),ye=k([]),$t=k(""),Ut=k(""),kt=k(!1);
ae(O,t=>{t?Ja():kt.value=!1});
async function Ja(){const t=await Ar();Zl.value=t.allowListenAccountMultiTasks,qa.value=t.allowPollIntervalBelowGuide}
ae(Ae,(t,e)=>{const l=new Set(t.map(d=>Oe(d))),a={...i.value.match_sub_price_ranges||{}};for(const d of Object.keys(a))l.has(d)||delete a[d];for(const d of l)a[d]||(a[d]={min:"",max:""});i.value.match_sub_price_ranges=a;const u=t.length;ye.value=ye.value.filter(d=>d>=0&&d<u),t.length?(Array.isArray(e)?e.length:0)===0&&t.length>0&&(Ue.value=!0):Ue.value=!1},{deep:!0});
const ta=h(()=>de(i.value.exclude_keywords)),la=h(()=>de(i.value.exclude_seller_keywords)),es=h(()=>String(i.value.match_sub??"").trim()),ts=h(()=>String(i.value.exclude_keywords??"").trim()),ls=h(()=>String(i.value.exclude_seller_keywords??"").trim()),as=h(()=>Ye(i.value.match_sub)),ss=h(()=>Ye(i.value.exclude_keywords));
function ml(t,e){const l=t==="match_sub"?"match_sub":t==="exclude_seller_keywords"?"exclude_seller_keywords":"exclude_keywords",a=de(i.value[l]);e<0||e>=a.length||(a.splice(e,1),i.value[l]=a.join("|"))}
const Dt=k(!1),bt=k("match_sub"),aa=k([]),gl=k([]);
async function ns(t){bt.value=t==="exclude_keywords"?"exclude_keywords":"match_sub";let e="";try{const v=await jo({custom:{silentError:!0}});v&&typeof v=="object"&&(e=bt.value==="match_sub"?String(v.sxjkGlobalMatchSub??""):String(v.sxjkGlobalExcludeKeywords??""))}catch{e=""}if(!String(e||"").trim()&&typeof window.api?.getAppConfig=="function")try{const v=await window.api.getAppConfig();e=bt.value==="match_sub"?String(v?.config?.sxjkGlobalMatchSub??""):String(v?.config?.sxjkGlobalExcludeKeywords??"")}catch(v){console.error(v),f.error("读取全局配置失败");return}const l=de(String(e||"")),a=bt.value,u=new Set(de(i.value[a]).map(v=>v.toLowerCase())),d=l.filter(v=>!u.has(v.toLowerCase()));if(aa.value=d,gl.value=[...d],!d.length){l.length?f.info("全局词库中的词已都在当前任务中"):f.info("全局词库里还没有词");return}Dt.value=!0}
function Qn(){const t=bt.value,e=new Set(aa.value),l=(gl.value||[]).filter(u=>e.has(u));if(!l.length)return f.warning("请至少勾选一个词"),!1;const a=l.join("|");return t==="exclude_keywords"?i.value.exclude_keywords=Xo(i.value.exclude_keywords||"",a):i.value.match_sub=Ys(i.value.match_sub||"",a),f.success("已从全局词库追加到本任务"),!0}
function Zn(){Qn()&&(Dt.value=!1)}
const sa=k("小技巧"),_l=k("");
async function Jn(){try{const t=await Wo({custom:{silentError:!0}});sa.value=String(t?.taskKeywordTipLabel??"").trim()||"小技巧",_l.value=String(t?.taskKeywordTipBody??"").trim()}catch{sa.value="小技巧",_l.value=""}}
const ei=[{value:"balanced",label:"精简高匹配"},{value:"strict",label:"极简·强区分"},{value:"expand",label:"略多写法（仍忌冗余）（推荐）"},{value:"deal",label:"精简·捡漏词"}],kl=k(!1),Bt=k(!1),na=k("expand"),ia=k(""),Je=k([]),et=k([]),oa=k("");
async function ti(){if(Bt.value)return;const t=String(oa.value||"").trim();if(!t){f.warning("请先填写要生成用的搜索关键词");return}Bt.value=!0;try{const e=await Go({searchKeyword:t,style:na.value,extraHint:ia.value},{custom:{silentError:!0}}),l=Array.isArray(e?.keywords)?e.keywords:[];Je.value=l,et.value=[...l],l.length||f.warning("没有生成可用词，可换「生成倾向」或写补充说明再试")}catch(e){console.error(e),f.error(nl(e?.msg??e?.message??e)||"生成失败")}finally{Bt.value=!1}}
function li(){et.value=[...Je.value]}
function ai(){et.value=[]}
function si(){const t=new Set(Je.value),e=(et.value||[]).filter(a=>t.has(a));if(!e.length)return f.warning("请至少勾选一个词"),!1;const l=e.join("|");return i.value.match_sub=Ys(i.value.match_sub||"",l),f.success("已合并到「包含的关键词」"),!0}
function ni(){si()&&(kl.value=!1)}
const ra=k(!1),Gt=k([]);
async function is(){try{Gt.value=await cr()}catch{Gt.value=[]}}
function os(){ra.value=!0}
function ii(t){i.value.greeting_template_ids=Array.isArray(t)?t.map(e=>Math.floor(Number(e))).filter(e=>e>0):[]}
const bl=h(()=>Array.isArray(i.value.greeting_template_ids)?i.value.greeting_template_ids.length:0),oi=h(()=>{const t=Array.isArray(i.value.greeting_template_ids)?i.value.greeting_template_ids:[];if(!t.length)return[];const e=Gt.value,l=new Map(e.map(a=>[Math.floor(Number(a.id)),a]));return t.map(a=>{const u=Math.floor(Number(a)),d=l.get(u);return d?fr(d):`模板 id=${u}（未在列表中，请点编辑重新加载）`})}),ht=k({peerUserId:"",itemId:"",imTestAccountEnabled:!0,imTestAccountDisabledReason:"暂未开放账号模式私聊测试"}),hl=h(()=>{const t=String(ht.value?.peerUserId??"").trim();return/^\d+$/.test(t)?t:""}),yl=h(()=>{const t=String(ht.value?.itemId??"").trim();return/^\d+$/.test(t)?t:""});
async function ri(){const t=await dr();ht.value={peerUserId:t.peerUserId,itemId:t.itemId,imTestAccountEnabled:t.imTestAccountEnabled!==!1,imTestAccountDisabledReason:t.imTestAccountDisabledReason}}
function wl(){return String(i.value.xianyu_account_id||"").trim()}
const ui=h(()=>!i.value.greeting_enabled||bl.value<1||!hl.value||!yl.value||!ht.value.imTestAccountEnabled?!0:!wl()),di=h(()=>{if(!i.value.greeting_enabled)return!1;const t=wl();return!!t&&!!K.goofishImWarmupOkByAccountId[t]});
let xl=0;
async function rs(){const t=wl();if(!t)return!1;if(K.goofishImWarmupOkByAccountId[t])return!0;if(typeof window.api?.sxjkGoofishImWarmup!="function")return f.warning("当前版本不支持私聊连接预热"),!1;const e=++xl,l=f.loading("正在连接闲鱼私聊…",{duration:0});try{const a=await window.api.sxjkGoofishImWarmup({accountId:t,openImWindowDirect:!1});return e!==xl?!1:a?.ok?(K.markGoofishImWarmupOk(t),f.success("已连上闲鱼私聊，请选好打招呼内容后再点测试",{duration:3200}),!0):(a?.sliderVerifyOpened||f.warning(Yo(a?.sliderVerifyHint||a?.msg||"闲鱼私聊连接失败")),!1)}catch(a){return e!==xl||f.error(String(a?.message||a)),!1}finally{try{l?.destroy?.()}catch{}}}
async function ci(t){if(!t){xl++,i.value.greeting_enabled=!1;return}i.value.greeting_enabled=!0,await rs()}
async function fi(t){i.value.greeting_enabled&&await rs()}
async function vi(){await is();const t=Array.isArray(i.value.greeting_template_ids)?i.value.greeting_template_ids.map(a=>Math.floor(Number(a))).filter(a=>a>0):[],e=new Map((Gt.value||[]).map(a=>[Math.floor(Number(a.id)),a])),l=[];for(const a of t){const u=e.get(a);if(!u)return{ok:!1,msg:"有话术在列表里找不到，请点「选择打招呼内容」打开列表刷新后再试"};if(u.greetingType==="image"){const v=String(u.imageUrl??"").trim(),m=Number(u.imageWidth),M=Number(u.imageHeight);if(!v||!/^https:\/\//i.test(v)||!Number.isFinite(m)||m<1||!Number.isFinite(M)||M<1)return{ok:!1,msg:`话术 #${a} 图片信息不完整，请到「全局配置」→「打招呼」里检查该条`};l.push({kind:"image",imageUrl:v.slice(0,2048),imageWidth:Math.floor(m),imageHeight:Math.floor(M)});continue}const d=String(u.textContent??"").trim().replace(/\s+/g," ");if(!d)return{ok:!1,msg:`话术 #${a} 文字为空，请到「全局配置」→「打招呼」里编辑后再试`};l.push({kind:"text",text:d.slice(0,500)})}return l.length?{ok:!0,steps:l}:{ok:!1,msg:"没有可发送的打招呼内容"}}
async function pi(){if(!i.value.greeting_enabled){f.warning("请先打开打招呼开关");return}if(bl.value<1){f.warning("请先选择至少一条打招呼内容");return}if(!ht.value.imTestAccountEnabled){f.warning(ht.value.imTestAccountDisabledReason||"账号模式私聊测试暂未开放");return}const t=wl();if(!t){f.warning("请先在此选择「私聊账号」，再点测试");return}if(!hl.value||!yl.value){f.warning("私聊测试目标未配置，请联系管理员");return}if(typeof window.api?.sxjkGoofishImTestSend!="function"){f.error("当前版本不支持该测试");return}const e=await vi();if(!e.ok){f.warning(e.msg);return}const{steps:l}=e,a=f.loading(`正在发送测试 ${l.length} 条…`,{duration:0});try{for(let u=0;u<l.length;u++){u>0&&await new Promise(M=>setTimeout(M,sn));const d=l[u],v=d.kind==="text"?{accountId:t,peerUserId:hl.value,itemId:yl.value,text:d.text}:{accountId:t,peerUserId:hl.value,itemId:yl.value,imageUrl:d.imageUrl,imageWidth:d.imageWidth,imageHeight:d.imageHeight},m=await window.api.sxjkGoofishImTestSend(v);if(!m?.ok){K.clearGoofishImWarmupOk(t),Uo({r:m,messageApi:f,stepIndex:u+1});return}}f.success(`已按勾选顺序发出 ${l.length} 条测试（间隔 ${sn}ms），请到闲鱼里确认`)}catch(u){K.clearGoofishImWarmupOk(t),f.error(String(u?.message||u))}finally{try{a?.destroy?.()}catch{}}}
ae(()=>i.value.division_nationwide,t=>{t&&(i.value.division_leaf_ids=[])}),ae(()=>i.value.xianyu_mode,t=>{if(_t.value)return;if(String(t||"")!=="account"){i.value.xianyu_listen_account_ids=[];return}const e=(hn.value||[]).filter(l=>!l.disabled);if(e.length===1){const l=e[0].value;(!Array.isArray(i.value.xianyu_listen_account_ids)||!i.value.xianyu_listen_account_ids.length)&&(i.value.xianyu_listen_account_ids=sl([l]))}}),ae(()=>i.value.sort_mode,t=>{if(zt.value)return;const e=String(t||"");e!==""&&!/^publish_/.test(e)&&(i.value.publish_days="")});
function us(){const t=ea.value;if(t)try{t.scrollTop=0}catch{}}
function ua(t,e={}){const l=ea.value;if(!l||!t)return!1;try{if(e.toBottom)return l.scrollTop=Math.max(0,l.scrollHeight-l.clientHeight),!0;const a=Number.isFinite(e.offset)?e.offset:16,u=t.getBoundingClientRect().top,d=l.getBoundingClientRect().top;return l.scrollTop=Math.max(0,l.scrollTop+(u-d)-a),!0}catch{return!1}}
ae(()=>[ge.value,O.value],([,t])=>{t&&Se(()=>{requestAnimationFrame(()=>{us()})})},{flush:"post"}),ae(O,t=>{t?((async()=>(await _i(),O.value&&String(i.value.keyword||"").trim().length>=2&&De()))(),Se(()=>{requestAnimationFrame(()=>{us()})})):(_e.value=null,Ml=!1,ca=!1,xe++,Ie.value=[],se.value="",wt.value=!1,we&&(clearTimeout(we),we=null))}),ae(()=>i.value.keyword,()=>{O.value&&De()}),ae(()=>[i.value.xianyu_mode,i.value.xianyu_account_id,i.value.xianyu_listen_account_ids],()=>{O.value&&(xe++,Ie.value=[],De())},{deep:!0}),ae(()=>({en:i.value.dingtalk_push_enabled,indices:pt(i.value.dingtalk_robot_indices)}),({en:t,indices:e})=>{const l=_e.value;if(l){if(!t){_e.value=null;return}if(l==="need_robot"&&e.length>0){_e.value=null;return}l==="robot_unavailable"&&(e.some(u=>Ce.value[u]?.available===!1)||(_e.value=null))}},{deep:!0});
const Sl=k(!1),Tl=k(""),Fe=!1,Cl=k("unauthorized");
function da(){const t=String(ie.value||"").trim();return t?{scope:"task",taskId:t}:{scope:"global"}}
async function Al(){const{scope:t,taskId:e}=da();if(typeof window.api?.getGuestCookie=="function")try{const l=await window.api.getGuestCookie({scope:t,taskId:e});l?.ok&&String(l.cookie||"").trim()&&(i.value.guest_cookie_header=String(l.cookie||"").trim(),i.value.guest_cookie_updated_at=String(l.updatedAt||"").trim())}catch{}}
async function ds(){await K.ensureBootstrapped();const e=(K.tasks||[]).filter(l=>l.enabled&&String(l.xianyu_mode||"guest")!=="account").map(l=>l.id);e.length&&await K.batchSetEnabled(e,!1)}
async function Kt(){try{const t=typeof window.api?.getGuestCookie=="function"?await window.api.getGuestCookie({scope:"global"}):await window.api.getXianyuMtopGuestCookieForSuggest?.();if(t?.ok&&String(t.cookie||"").trim()){Cl.value="guest";return}Cl.value="unauthorized",await ds()}catch{Cl.value="unauthorized",await ds()}}
const yt=h(()=>String(Tl.value||"").trim()?{show:!0,dot:"info",line:"将保存为全局游客登录状态，供游客监听和搜索联想使用。",detail:"请从已登录闲鱼的浏览器复制整段 Cookie；保存后可在任务里查看更新时间。"}:{show:!1,dot:"",line:"",detail:""}),Vt=k(!1),Il=k(!1);
let Ml=!1,ca=!1;
function cs(){return{scope:"global"}}
async function fs(){if(typeof window.api?.clearGuestCookie=="function")try{await window.api.clearGuestCookie({scope:"global"})}catch{}}
function mi(t){return!t?.ok||!String(t.cookie||"").trim()?!1:String(t.suggestSource||"")==="account_fallback"?!0:!Zo(t.updatedAt)}
function fa({quietOpen:t=!1,showSuccessToast:e=!0}={}){return{info:l=>{t||f.info(l)},warning:l=>{t?O.value&&(se.value=l):f.warning(l)},error:l=>{t?O.value&&(se.value=l):f.error(l)},success:l=>{e&&!t&&f.success(l)},hint:l=>{O.value&&(se.value=l)}}}
function va(t){return e=>{Il.value=!!e}}
async function gi(t="",{quietOpen:e=!1}={}){const l=da(),a=!!String(t||"").trim(),u=await Hs({actionLabel:t,forceOpen:!1,silentFirst:!0,autoOpenIfMissing:a,...l,notify:fa({quietOpen:e||!a,showSuccessToast:a}),onOpening:va()});return u?.ok&&(await Al(),await Kt()),u}
async function vs({showSuccessToast:t=!0,quietOpen:e=!1,force:l=!1,skipProbe:a=!1}={}){const u=cs();if(!(await qo({force:l,skipProbe:a,...u,notify:fa({quietOpen:e,showSuccessToast:t}),onOpening:va()}))?.ok)return!1;const v=await qs(cs());return v.ok&&O.value&&String(i.value.xianyu_mode||"").trim()!=="account"&&(i.value.guest_cookie_header=v.cookieHeader,i.value.guest_cookie_updated_at=v.updatedAt),await Al(),await Kt(),!a&&O.value&&String(i.value.keyword||"").trim().length>=2&&De(),!0}
async function ps(t,e,{allowGuestAuthWindow:l=!0}={}){return!l||ca||!O.value||e!==xe||typeof window.api?.xianyuGuestAuthInAppWindow!="function"||(ca=!0,await fs(),se.value=Gs,!await vs({showSuccessToast:!1,quietOpen:!0,force:!0,skipProbe:!0})||!O.value||e!==xe)?!1:gs(t,e,{allowTokenRetry:!1,allowGuestAuthWindow:!1})}
async function _i(){if(!O.value||Ml||Il.value||String(i.value.xianyu_mode||"").trim()==="account")return;Ml=!0;const t=da(),e=await qs(t);if(e.ok){i.value.guest_cookie_header=e.cookieHeader,i.value.guest_cookie_updated_at=e.updatedAt,se.value="";return}(async()=>{const l=await Hs({...t,silentFirst:!0,autoOpenIfMissing:!1,notify:fa({quietOpen:!0,showSuccessToast:!1}),onOpening:va()});!O.value||String(i.value.xianyu_mode||"").trim()==="account"||l?.ok&&(i.value.guest_cookie_header=String(l.cookieHeader||"").trim(),i.value.guest_cookie_updated_at=String(l.updatedAt||"").trim(),se.value="",await Al(),await Kt(),String(i.value.keyword||"").trim().length>=2&&De())})()}
async function ki(t="guest"){if(t!=="guest"){f.warning("当前入口仅支持游客授权");return}Ml=!0,await vs({showSuccessToast:!0})}
const Wt=k([]),Ie=k([]),wt=k(!1),se=k("");
let we=null,xe=0;
const bi=h(()=>{const t=new Set,e=[];for(const l of Ie.value){const a=String(l||"").trim();!a||t.has(a)||(t.add(a),e.push({label:a,value:a}))}return e});
function hi(t){return String(t||"").trim().length>=2}
function yi(){O.value&&De()}
"".trim();
function Ht(t){console.warn(`[Tasks联想] ${String(t||"").trim()}`)}
function ms(t){const e=String(t||"").trim();return/FAIL_SYS_TOKEN_EXOIRED|FAIL_SYS_TOKEN_EXPIRED|TOKEN_EXPIR|令牌过期/i.test(e)?"游客登录已过期，请点「游客授权」重新获取，或直接手动填关键词":/RGV587|挤爆|哎哟喂|风控|滑块|人机验证|安全验证/i.test(e)?"闲鱼风控中，稍后再试或直接手动填关键词":e?e.length>72?`联想失败：${e.slice(0,69)}…`:`联想失败：${e}`:"联想暂时不可用，可以直接手动填关键词"}
async function gs(t,e,{allowTokenRetry:l=!0,allowGuestAuthWindow:a=!0}={}){const u=String(t||"").trim();if(!(u.length<2||!O.value)){wt.value=!0,se.value="";try{const d=await Qo({proactiveRefresh:!0});if(!mi(d)){if(e===xe&&O.value){Ie.value=[];const m=await ps(u,e,{allowGuestAuthWindow:a});if(m!==!1)return m;se.value=String(d?.msg||"").trim()||"获取游客登录状态失败，请点「游客授权」重试，或直接手动填关键词"}Ht("无可用联想 Cookie");return}if(!O.value||e!==xe)return;let v;try{const m=window.api?.sxjkMtopSearchSuggest;if(typeof m!="function"){Ht("当前环境无法本机获取联想");return}v=await m({inputWords:u,client_mtop_cookie:d.cookie,cookie:d.cookie,searchReqFromPage:"xyPcHome",bucketId:30,type:0})}catch(m){Ht(`联想请求失败：${nl(m)}`),e===xe&&O.value&&(Ie.value=[]);return}if(!O.value||e!==xe)return;if(v?.ok&&Array.isArray(v.suggestions)){Ie.value=v.suggestions,v.suggestions.length||(se.value="没拿到联想词，可以直接手动填关键词");const m=String(v.client_mtop_cookie_updated||"").trim();if(m&&m!==String(d.cookie||"").trim()&&window.api?.setGuestCookie)try{await window.api.setGuestCookie({scope:"global",cookieHeader:m})}catch{}}else{Ie.value=[];const m=nl(v?.error)||"unknown";if(l&&/FAIL_SYS_TOKEN_EXOIRED|FAIL_SYS_TOKEN_EXPIRED|TOKEN_EXPIR|令牌过期/i.test(m))try{await fs();const M=await ps(u,e,{allowGuestAuthWindow:a});if(M!==!1)return M}catch{}/FAIL_SYS_TOKEN_EXOIRED|FAIL_SYS_TOKEN_EXPIRED|TOKEN_EXPIR|令牌过期/i.test(m)?se.value="游客登录已过期，请点「游客授权」重新获取，或直接手动填关键词":se.value=ms(m),Ht(`闲鱼联想失败：${m} http=${v?.httpStatus??""}`)}}catch(d){console.warn("[Tasks] 搜索联想",d),Ht(`异常：${nl(d)}`),O.value&&e===xe&&(Ie.value=[],se.value=ms(nl(d)))}finally{e===xe&&(wt.value=!1)}}}
function De(){if(!O.value)return;if(we&&clearTimeout(we),String(i.value.keyword||"").trim().length<2){Ie.value=[],se.value="",wt.value=!1,we=null;return}we=setTimeout(()=>{we=null;const e=String(i.value.keyword||"").trim();if(e.length<2||!O.value){Ie.value=[];return}const l=++xe;gs(e,l)},280)}
ae(Cl,()=>{O.value&&(String(i.value.keyword||"").trim().length<2||De())});
async function wi(){const t=String(Tl.value||"").trim();if(!t){f.warning("请先把浏览器里复制的内容粘贴到框里");return}if(typeof window.api?.setGuestCookie!="function"){f.error("当前环境无法保存游客登录状态");return}Vt.value=!0;try{if(!(await window.api.setGuestCookie({scope:"global",cookieHeader:t}))?.ok){f.warning("保存失败，请确认 Cookie 含有效 _m_h5_tk");return}f.success("已保存"),await Al(),await Kt(),Sl.value=!1}catch(e){console.error(e),f.error("保存失败")}finally{Vt.value=!1}}
async function _s(t,e){if((await K.setTaskEnabled(t,e,Ka()))?.ok&&(vl(),e)){const a=ce.value.find(u=>String(u?.id)===String(t));a&&String(a.xianyu_mode||"").trim()!=="account"&&(async()=>{const u=await gi("开启监听");if(!u?.ok){await K.setTaskEnabled(t,!1);return}const d=String(u.cookieHeader||"").trim();if(d){const v=String(u.updatedAt||"").trim()||new Date().toISOString();await K.upsertListenTask({id:t,guest_cookie_header:d,guest_cookie_updated_at:v})}})()}}
function tt(t){if(!!!t?.enabled)return{on:!1,label:"暂停中",pillClass:"sxjk-status-pill sxjk-status-pill--pause text-[var(--n-text-color-2)]",title:"暂停中：未启用监听（不会自动检查上新）"};if(Ks(t)){const l=Ol(t.schedule_start,t.schedule_stop);return{on:!0,label:"静默中",pillClass:"sxjk-status-pill sxjk-status-pill--schedule-outside text-[var(--n-text-color-2)]",title:l?`已启用监听，当前在不执行时段内（${l}），结束后按间隔自动检查`:"已启用监听，当前在不执行时段内，结束后按间隔自动检查"}}if(Ds(t)){const l=Ol(t.schedule_start,t.schedule_stop);return{on:!0,label:"运行中",pillClass:"sxjk-status-pill sxjk-status-pill--run",title:l?`运行中：不执行时段 ${l} 外按间隔自动检查`:"运行中：已启用监听（按间隔自动检查上新）"}}return{on:!0,label:"运行中",pillClass:"sxjk-status-pill sxjk-status-pill--run",title:"运行中：已启用监听（按间隔自动检查上新）"}}
async function ks(t){const e=(me.value||[]).filter(Boolean);if(!e.length){f.info("请先勾选要操作的任务");return}const l=await K.batchSetEnabled(e,t,Ka());me.value=[],l>0&&(vl(),f.success(t?`已开启 ${l} 个监听`:`已暂停 ${l} 个监听`))}
const qt=k(!1),Yt=k(!1),pa=k([]),fe=k({schedule_enabled:!1,schedule_start:"23:00",schedule_stop:"07:00"}),bs=h(()=>{const t=pa.value.length,e=(me.value||[]).filter(Boolean).length;return t?e>0?`将应用到已选的 ${t} 个任务`:`将应用到全部 ${t} 个任务`:""});
function xi(t){const e=(t||[]).filter(Boolean);if(!e.length)return{schedule_enabled:!1,schedule_start:"23:00",schedule_stop:"07:00"};const l=e[0],a=l?.schedule_enabled===!0,u=String(l?.schedule_start||"23:00").trim()||"23:00",d=String(l?.schedule_stop||"07:00").trim()||"07:00";return e.length===1?{schedule_enabled:a,schedule_start:u,schedule_stop:d}:e.every(m=>m?.schedule_enabled===!0===a&&String(m?.schedule_start||"").trim()===String(l?.schedule_start||"").trim()&&String(m?.schedule_stop||"").trim()===String(l?.schedule_stop||"").trim())?{schedule_enabled:a,schedule_start:u,schedule_stop:d}:{schedule_enabled:!1,schedule_start:"23:00",schedule_stop:"07:00"}}
function Si(){const t=(me.value||[]).filter(Boolean),e=(ce.value||[]).map(u=>String(u?.id||"").trim()).filter(Boolean),l=t.length?t:e;if(!l.length){f.info("还没有监听任务");return}pa.value=l;const a=l.map(u=>ce.value.find(d=>String(d?.id||"").trim()===String(u).trim())).filter(Boolean);fe.value=xi(a),qt.value=!0}
async function Ti(){const t=Ws(fe.value.schedule_start),e=Ws(fe.value.schedule_stop);if(fe.value.schedule_enabled&&(!t||!e)){f.warning("请填写正确的不执行开始/结束时间，例如 23:00");return}if(fe.value.schedule_enabled&&t===e){f.warning("开始与结束时间不能相同");return}Yt.value=!0;try{const l=await K.batchSetTaskSchedule(pa.value,{schedule_enabled:fe.value.schedule_enabled,schedule_start:t||"",schedule_stop:e||""});if(!l?.ok){f.warning(String(l.message||"保存失败"));return}qt.value=!1,f.success(`已为 ${l.count} 个任务保存不执行时段`)}finally{Yt.value=!1}}
async function Ci(){try{const t=await window.api?.getSxjkKeywordHistory?.();t?.ok&&Array.isArray(t.keywords)?Wt.value=t.keywords:Wt.value=[]}catch(t){Wt.value=[],console.error(t)}}
async function Ai(t){const e=String(t||"").trim();if(!e||!window.api?.saveSxjkKeywordHistory)return;const l=[e,...Wt.value.filter(a=>a!==e)].slice(0,jc);Wt.value=l;try{const a=await window.api.saveSxjkKeywordHistory(l);a?.ok||console.warn("[Tasks] 保存关键词历史失败",a?.error)}catch(a){console.warn("[Tasks] 保存关键词历史失败",a)}}
async function Ii(){try{const t=await window.api.getAppConfig();Vs(t?.config)||f.info("还没在「全局配置 → 钉钉设置」里配好的话，新宝贝不会发到钉钉群，但监听照常跑。需要群里提醒请到那里设置一下。",{duration:5e3})}catch{}}
async function Mi(){ie.value=null,ge.value="basic",jt.value=!0,zt.value=!0,Ue.value=!0,ye.value=[],$t.value="",Ut.value="",_t.value=!0;try{i.value={keyword:"",match_sub:"",match_sub_price_ranges:{},exclude_keywords:"回收",exclude_seller_keywords:"",price_from:"",price_to:"",publish_days:"",sort_mode:"publish_latest",sort_latest_within_minutes:30,quick_filters:[il],division_nationwide:!1,division_leaf_ids:[],interval_minutes:5,guest_poll_interval_sec:300,guest_cookie_header:"",guest_cookie_updated_at:"",account_poll_interval_sec:300,interval_jitter_enabled:!1,enabled:!0,xianyu_mode:"account",xianyu_listen_account_ids:[],xianyu_account_id:null,miaopai_account_id:null,miaopai_enabled:!1,miaopai_deliver_id:"",miaopai_deliver_label:"",filter_pushed_enabled:!0,dingtalk_push_enabled:!1,dingtalk_robot_indices:[],greeting_enabled:!1,greeting_template_ids:[],greeting_delivery_mode:"dingtalk_click"},await Se()}finally{_t.value=!1}jt.value=!1,zt.value=!1,O.value=!0,Ii(),Ke()}
async function Pl(t){ie.value=t.id,ge.value="basic",jt.value=!0,zt.value=!0;const e=String(t.miaopai_account_id||"").trim();let l=He(t.sort_mode||"")?ke(t.sort_mode||""):"",a=Le.some(d=>d.value===(t.publish_days||""))&&t.publish_days||"";!l&&a&&["1","3","7","14","latest"].includes(String(a).trim())&&(l={latest:"publish_latest",1:"publish_1",3:"publish_3",7:"publish_7",14:"publish_14"}[a]||l,a=""),["1","3","7","14"].includes(String(a||"").trim())&&String(l||"").trim()&&(/^publish_/.test(String(l||""))||(a="")),a==="latest"&&l!=="publish_latest"&&(a=""),t.xianyu_mode!=="account"&&We.includes(ke(l))&&(l="publish_3");const u=String(t.xianyu_account_id||"").trim();t.greeting_enabled===!0&&u&&ve(le.value[u])&&K.markGoofishImWarmupOk(u),_t.value=!0;try{i.value={keyword:t.keyword||"",match_sub:t.match_sub||"",match_sub_price_ranges:Ei(t.match_sub_price_ranges),exclude_keywords:t.exclude_keywords||"",exclude_seller_keywords:t.exclude_seller_keywords||"",price_from:t.price_from||"",price_to:t.price_to||"",publish_days:/^publish_/.test(String(l||""))?"":a,sort_mode:l,sort_latest_within_minutes:(()=>{const m=Math.floor(Number(t.sort_latest_within_minutes));return Number.isFinite(m)&&m>=1?Math.min(24*60,m):30})(),quick_filters:(()=>{const m=At(t.quick_filters);return m.length?m:[il]})(),division_nationwide:!!t.division_nationwide,division_leaf_ids:Et(t.division_leaf_ids),interval_minutes:ue.some(m=>m.value===t.interval_minutes)?t.interval_minutes:5,guest_poll_interval_sec:(()=>{const m=Math.floor(Number(t.guest_poll_interval_sec));return Number.isFinite(m)&&m>=3&&m<=86400?m:(ue.some(L=>L.value===t.interval_minutes)?t.interval_minutes:5)*60})(),guest_cookie_header:String(t.guest_cookie_header||"").trim(),guest_cookie_updated_at:String(t.guest_cookie_updated_at||"").trim(),account_poll_interval_sec:(()=>{if(t.xianyu_mode!=="account")return 300;const m=Number(t.account_poll_interval_sec);return Number.isFinite(m)&&m>=3&&m<=86400?Math.round(m*100)/100:(ue.some(L=>L.value===t.interval_minutes)?t.interval_minutes:5)*60})(),interval_jitter_enabled:t.interval_jitter_enabled===!0,enabled:!!t.enabled,xianyu_mode:t.xianyu_mode==="account"?"account":"guest",xianyu_listen_account_ids:sl(Fo(t)),xianyu_account_id:String(t.xianyu_account_id||"").trim()||null,miaopai_account_id:e||null,miaopai_enabled:ll(t.miaopai_enabled),miaopai_deliver_id:String(t.miaopai_deliver_id||"").trim(),miaopai_deliver_label:String(t.miaopai_deliver_label||"").trim(),filter_pushed_enabled:!0,dingtalk_push_enabled:tl(t.dingtalk_push_enabled),dingtalk_robot_indices:pt(Array.isArray(t.dingtalk_robot_indices)?t.dingtalk_robot_indices:[]),greeting_enabled:t.greeting_enabled===!0,greeting_template_ids:Array.isArray(t.greeting_template_ids)?t.greeting_template_ids.map(m=>Math.floor(Number(m))).filter(m=>m>0):[],greeting_delivery_mode:Qs(t.greeting_delivery_mode)},String(i.value.xianyu_mode||"")==="account"&&(i.value.xianyu_listen_account_ids=bn(i.value.xianyu_listen_account_ids));const d=String(i.value.xianyu_account_id||"").trim();d&&!ve(le.value[d])?(i.value.xianyu_account_id=null,i.value.greeting_enabled&&(i.value.greeting_enabled=!1)):i.value.greeting_enabled&&!d&&(i.value.greeting_enabled=!1),wn(e),u&&xn(u);const v=String(i.value.miaopai_account_id||"").trim();if(v&&!ve(le.value[v])){const m=kn(Hl.value);i.value.miaopai_account_id=m||null,i.value.miaopai_enabled&&!m&&(i.value.miaopai_enabled=!1)}await Se()}finally{_t.value=!1}zt.value=!1,jt.value=!1,await Se(),Ue.value=!0,ye.value=[],$t.value="",Ut.value="",O.value=!0,Ke(),is()}
function Pi(t){return pt(Array.isArray(t?.dingtalk_robot_indices)?t.dingtalk_robot_indices:[]).length>0||Ce.value.length>0}
async function Ni(t){await Pl(t),ge.value="basic",_e.value="need_robot",await Se(),await Se();try{ua(pl.value,{offset:12})}catch{}}
function hs(t,e){if(!e){K.setTaskDingtalkPushEnabled(t.id,!1);return}if(!Pi(t)){C.warning({title:"无法开启钉钉推送",content:"还没有可用的钉钉机器人，请先在「全局配置 → 钉钉设置」里添加。点击下方按钮将打开本任务编辑并跳到钉钉推送。",positiveText:"去设置",negativeText:"取消",onPositiveClick:()=>{Ni(t)}});return}K.setTaskDingtalkPushEnabled(t.id,!0)}
function lt(t){let e=String(t??"").replace(/[^\d.]/g,"");if(!e)return"";const l=e.indexOf(".");if(l===-1)return e.length>24?e.slice(0,24):e;const a=e.slice(0,l).replace(/\D/g,""),u=e.slice(l+1).replace(/\D/g,"").slice(0,2),d=a.length>24?a.slice(0,24):a;return u.length?`${d}.${u}`:d?`${d}.`:"."}
function xt(t){const e=String(t??"").trim();return e&&/^\d+(\.\d{1,2})?$/.test(e)?e:""}
function Ei(t){if(t==null||typeof t!="object"||Array.isArray(t))return{};const e={};for(const[l,a]of Object.entries(t)){const u=Oe(l);u&&(a==null||typeof a!="object"||(e[u]={min:String(a.min??a.price_from??"").trim(),max:String(a.max??a.price_to??"").trim()}))}return e}
function ys(t,e,l){if(e!=="min"&&e!=="max")return;const a=Oe(t);i.value.match_sub_price_ranges||(i.value.match_sub_price_ranges={});const u=i.value.match_sub_price_ranges[a]||{min:"",max:""};i.value.match_sub_price_ranges={...i.value.match_sub_price_ranges,[a]:{...u,[e]:lt(l)}}}
function Li(t,e){const l=new Set(ye.value);e?l.add(t):l.delete(t),ye.value=Array.from(l).sort((a,u)=>a-u)}
function Ri(){const t=Ae.value.length;ye.value=t?Array.from({length:t},(e,l)=>l):[]}
function Fi(){ye.value=[]}
function Oi(t){$t.value=lt(t)}
function ji(t){Ut.value=lt(t)}
function zi(){if(!Ae.value.length){f.warning("请先在上方填写包含的关键词");return}kt.value=!0}
function $i(){const t=ye.value;if(!t.length){f.warning("请先勾选要设置的词段");return}const e=String($t.value??"").trim(),l=String(Ut.value??"").trim();if(!e&&!l){f.warning("请填写批量最低价或最高价");return}let a="",u="";if(e){const M=lt(e);if(a=xt(M),!a){f.warning("批量最低价请填有效数字，可带两位小数");return}}if(l){const M=lt(l);if(u=xt(M),!u){f.warning("批量最高价请填有效数字，可带两位小数");return}}if(a&&u&&Number(a)>Number(u)){f.warning("批量最低价不能大于最高价");return}const d=de(i.value.match_sub);let v=0;i.value.match_sub_price_ranges||(i.value.match_sub_price_ranges={});const m={...i.value.match_sub_price_ranges};for(const M of t){const L=d[M];if(!L)continue;const U=Oe(L),P=m[U]||{min:"",max:""},Q=e!==""?a:P.min,St=l!==""?u:P.max;m[U]={min:lt(Q),max:lt(St)},v+=1}i.value.match_sub_price_ranges=m,f.success(`已应用到 ${v} 个词段`),kt.value=!1}
function Ui(t){if(t?.division_nationwide)return"全国";const e=Et(t?.division_leaf_ids);if(!e.length)return"";const l=rl.value;if(l.length){const a=un(l),u=dn(l,e,a);if(u)return u}return e.length===1?"已选 1 个地区":`已选 ${e.length} 个地区`}
function ma(t){const e=[],l=String(t.price_from||"").trim(),a=String(t.price_to||"").trim();(l||a)&&e.push(`${l||"0"}~${a||"∞"}元`);const u=ke(t.sort_mode||""),d=String(t.publish_days||"").trim(),v={latest:"最新",1:"1天内",3:"3天内",7:"7天内",14:"14天内"};if(u&&Re[u]){let P=Re[u];if(u==="publish_latest"){const Q=Math.floor(Number(t.sort_latest_within_minutes)),St=Number.isFinite(Q)&&Q>=1?Math.min(24*60,Q):30;P=`${P}·${St}分钟内`}e.push(P)}else d&&v[d]&&e.push(v[d]);const m=At(t.quick_filters);for(const P of m){const Q=Ft[P];Q&&e.push(Q)}if(t.division_nationwide)e.push("全国");else{const P=Ui(t);P&&e.push(P)}const M=String(t.exclude_keywords||"").trim();if(M){const P=de(M).length;P&&e.push(`排除${P}词`)}const L=String(t.exclude_seller_keywords||"").trim();if(L){const P=de(L).length;P&&e.push(`商家滤${P}`)}const U=String(t.match_sub||"").trim();if(U){const P=de(U).length;P&&e.push(`标题含${P}词`)}return e.length?e.join(" · "):"不限"}
async function Di(){const t=String(i.value.keyword||"").trim();if(!t){f.warning("请填写搜索关键词");return}const e=String(i.value.match_sub||"").trim().slice(0,Ct),l=String(i.value.exclude_keywords||"").trim().slice(0,Ct),a=String(i.value.exclude_seller_keywords||"").trim().slice(0,Ct),u=xt(i.value.price_from),d=xt(i.value.price_to);if((i.value.price_from||"").trim()&&!u){f.warning("最低价请填数字，可以带小数点");return}if((i.value.price_to||"").trim()&&!d){f.warning("最高价请填数字，可以带小数点");return}if(u&&d&&Number(u)>Number(d)){f.warning("最低价不能大于最高价");return}const v={};for(const V of qe(e)){const st=Oe(V),Jt=i.value.match_sub_price_ranges?.[st];if(!Jt)continue;const Ls=String(Jt.min??"").trim(),Rs=String(Jt.max??"").trim();if(!Ls&&!Rs)continue;const Rl=xt(Jt.min),Fl=xt(Jt.max);if(Ls&&!Rl){f.warning(`「${V}」最低价请填有效数字，可带两位小数`);return}if(Rs&&!Fl){f.warning(`「${V}」最高价请填有效数字，可带两位小数`);return}if(Rl&&Fl&&Number(Rl)>Number(Fl)){f.warning(`「${V}」最低价不能大于最高价`);return}v[st]={min:Rl||"",max:Fl||""}}const m=i.value.publish_days==null?"":String(i.value.publish_days),M=Le.some(V=>V.value===m)?m:"",L=i.value.sort_mode==null?"":String(i.value.sort_mode),U=He(L)?ke(L):"";let P="",Q=U;ot[U]!=null?(P=ot[U],Q=U):Q!==""&&!/^publish_/.test(Q)?P="":(P=M==="latest"?"":M,["1","3","7","14"].includes(String(P||"").trim())&&Q!==""&&(Q=""));const St=!1,ya=!!i.value.enabled,xs="account";ie.value&&ce.value.find(V=>V.id===ie.value);const Ss=sl(i.value.xianyu_listen_account_ids);let Xt=String(i.value.xianyu_account_id||"").trim();const wa=Number(ul.value)||300,Ts=Ne(wa);if(Xt&&!ve(le.value[Xt])){f.warning("私聊/打招呼所选账号暂无可用登录状态，请先到账号管理完成登录");return}if(ya&&!(ie.value?!!ce.value.find(st=>String(st.id)===String(ie.value))?.enabled:!1)){const st=await Do({delta:1,listenTasks:ce.value,shopMonitors:ql.shopMonitors});if(!st.ok){f.warning(st.message);return}}const Cs=At(i.value.quick_filters),xa=!!i.value.division_nationwide;let Sa=Et(i.value.division_leaf_ids);xa&&(Sa=[]);const Qt=Tn(),Be=!!i.value.miaopai_enabled;if(Be&&!Qt){f.warning("已打开秒拍开关时，请选择一个秒拍账号");return}const Ta=String(i.value.miaopai_deliver_id||"").trim(),As=String(i.value.miaopai_deliver_label||"").trim();if(Be&&!Ta){ge.value="more",f.warning("已打开秒拍时，请获取并选择收货地址");return}if(Qt&&!ve(le.value[Qt])){f.warning("所选秒拍账号登录已过期或未就绪，请先到账号管理重新登录或更换账号");return}const Nl=!!i.value.dingtalk_push_enabled,Is=!0,El=pt(i.value.dingtalk_robot_indices);if(Nl&&!El.length&&!Ce.value.length){ge.value="basic",_e.value="need_robot",f.warning("还没有可用的钉钉机器人，请先在「全局配置 → 钉钉设置」里添加。"),await Se(),await Se();try{ua(pl.value,{offset:12})}catch{}return}if(Nl&&El.some(V=>Ce.value[V]?.available===!1)){ge.value="basic",_e.value="robot_unavailable",f.warning("所选机器人中包含「不可用」项，请到「全局配置 → 钉钉设置」修复连接测试或更换后再勾选保存"),await Se(),await Se();try{ua(pl.value,{offset:12})}catch{}return}const Zt=!!i.value.greeting_enabled,Ca=Array.isArray(i.value.greeting_template_ids)?i.value.greeting_template_ids.map(V=>Math.floor(Number(V))).filter(V=>V>0):[],Ms=Zt?Qs(i.value.greeting_delivery_mode):"dingtalk_click";if(Zt&&!Xt){f.warning("已打开打招呼时，请先选择「私聊账号」");return}if(Zt&&!Ca.length){f.warning("已打开打招呼时，请至少选一条打招呼内容（在侧栏「全局配置」→「打招呼」里先维护话术）");return}const Ps=(()=>{const V=Math.floor(Number(i.value.sort_latest_within_minutes));return!Number.isFinite(V)||V<1?30:Math.min(24*60,Math.max(1,V))})(),Ll=ie.value?ce.value.map(V=>V.id===ie.value?{...V,keyword:t,match_sub:e,match_sub_price_ranges:v,exclude_keywords:l,exclude_seller_keywords:a,price_from:u,price_to:d,publish_days:P,sort_mode:Q,sort_latest_within_minutes:Ps,quick_filters:Cs,division_nationwide:xa,division_leaf_ids:Sa,interval_minutes:Ts,guest_poll_interval_sec:null,guest_cookie_header:"",guest_cookie_updated_at:"",account_poll_interval_sec:wa,interval_jitter_enabled:St,enabled:ya,xianyu_mode:xs,xianyu_listen_account_ids:Ss,xianyu_account_id:Xt||null,miaopai_account_id:Qt||null,miaopai_enabled:Be,miaopai_deliver_id:Be?Ta:"",miaopai_deliver_label:Be?As:"",filter_pushed_enabled:Is,dingtalk_push_enabled:Nl,dingtalk_robot_indices:El,greeting_enabled:Zt,greeting_template_ids:Ca,greeting_delivery_mode:Ms}:V):[...ce.value,{id:Bo(),keyword:t,match_sub:e,match_sub_price_ranges:v,exclude_keywords:l,exclude_seller_keywords:a,price_from:u,price_to:d,publish_days:P,sort_mode:Q,sort_latest_within_minutes:Ps,quick_filters:Cs,division_nationwide:xa,division_leaf_ids:Sa,interval_minutes:Ts,guest_poll_interval_sec:null,guest_cookie_header:"",guest_cookie_updated_at:"",account_poll_interval_sec:wa,interval_jitter_enabled:St,enabled:ya,xianyu_mode:xs,xianyu_listen_account_ids:Ss,xianyu_account_id:Xt||null,miaopai_account_id:Qt||null,miaopai_enabled:Be,miaopai_deliver_id:Be?Ta:"",miaopai_deliver_label:Be?As:"",filter_pushed_enabled:Is,dingtalk_push_enabled:Nl,dingtalk_robot_indices:El,greeting_enabled:Zt,greeting_template_ids:Ca,greeting_delivery_mode:Ms,last_run_at:null}];if(!await K.saveTasksAndReschedule(Ll))return;vl();const Ns=ie.value;await Ai(t),f.success(ie.value?"已保存":"已添加"),O.value=!1;const Es=Ns?Ll.find(V=>V.id===Ns):Ll[Ll.length-1];if(Es?.enabled)try{await K.executePoll(Es,{silentError:!0})}catch{}}
function ga(t){C.warning({title:"删除任务",content:`确定删除「${t.keyword}」的监听吗？`,positiveText:"删除",negativeText:"取消",onPositiveClick:async()=>{await K.removeTask(t.id),f.success("已删除")}})}
const at=k(null);
async function _a(t){const e=String(t?.id||"");if(!(!e||at.value)){at.value=e;try{const l=await K.executePoll(t,{silentError:!1,allowStartWhilePaused:!0});if(!l)return;const a=l.bootstrap?"第一次已开始检查；":"",u=U=>a?`${a}${U}`:U;if(l.error&&(!l.newItems||l.newItems.length===0)){f.warning(u(String(l.error)));return}const d=l._dingNotify,v=d?.newTotal??l.newItems?.length??0;if(v===0){const U=l.pageFetched,P=U!=null&&U!==""?Number(U):null;P!=null&&Number.isFinite(P)&&P>0?f.info(u(`这次看了前 ${P} 条，暂时没有新商品。`),{duration:1800}):P!=null&&Number.isFinite(P)&&P===0?f.info(u("这次没有搜到符合条件的商品。"),{duration:1800}):f.info(u("暂时没有新商品。"),{duration:1800});return}if(d?.dingPushSkipped){const U=Math.max(0,v-(d?.skippedAlreadyPushed??0));f.success(u(`发现 ${U} 条新商品，但没有发送提醒`));return}const m=await window.api.getAppConfig(),M=m?.ok&&Vs(m.config);if(d?.failed&&M){const U=d?.unsentAfterNotify??0,P=String(d?.error||"").trim(),Q=P?`；原因：${P.slice(0,220)}`:"";f.warning(u(U>0?`已发送 ${d?.sent??0} 条，还有 ${U} 条没发出去${Q}`:`发送提醒失败，下次会再试${Q}`));return}if(d&&d.skippedAlreadyPushed>=v&&v>0){const U=t.keyword?`关键词：${t.keyword}`:"检查完成",P=l.bootstrap?"第一次已开始检查":"",Q=S.info({title:U,content:()=>b("div",{class:"sxjk-skip-push-notify leading-[1.55] text-[13px] min-w-0 pr-1"},[P?b("div",{class:"mb-1.5 opacity-75"},P):null,b("div",null,`这 ${v} 条之前已经发送过提醒。`),b("div",{class:"mt-1"},"本次检查已跳过，不会重复发送。"),b("div",{class:"mt-2 text-xs opacity-60"},"详细请到推送日志查看")].filter(Boolean)),closable:!0,duration:8e3,action:()=>b(NButton,{size:"tiny",type:"primary",quaternary:!0,onClick:()=>Q.destroy()},{default:()=>"知道了"}),style:{width:"min(340px, calc(100vw - 48px))"}});return}const L=d?.sent??(M?v:0);if(d?.skippedAlreadyPushed>0&&L>0){f.success(u(M?`已发送 ${L} 条提醒`:`发现 ${v} 条新商品`));return}f.success(u(M?`已发送 ${L} 条提醒`:`发现 ${v} 条新商品`))}catch(l){console.error(l)}finally{at.value===e&&(at.value=null)}}}
const Bi=h(()=>{const t=Qe.value,e=be.value,l=je.value;return[{type:"selection",width:42},{title:"关键词",key:"keyword",minWidth:220,ellipsis:!1,render(a){const u=a.keyword||"—",d=tt(a),v=g(a);return b("div",{class:"sxjk-kw-status-cell flex flex-col items-start gap-[4px] min-w-0 w-full"},[b("span",{class:"sxjk-kw-text truncate min-w-0 w-full"},u),b("span",{class:d.pillClass,title:d.title,style:{display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"row",gap:"6px",alignSelf:"flex-start"}},[b("span",{class:"sxjk-status-dot","aria-hidden":!0}),b("span",{class:"sxjk-status-label"},d.label)]),v?b("div",{class:"text-[10px] leading-none text-[var(--n-text-color-2)] whitespace-nowrap"},`下一次检查：${v}`):null])}},{title:"监听",key:"enabled",width:290,render(a){const u="task-listen-switch-label text-[11px] leading-tight text-[var(--n-text-color-2)] whitespace-nowrap text-center",d="task-listen-block task-listen-block--table flex flex-col items-center gap-[2px] shrink-0",v="task-listen-sep text-[11px] leading-none text-[var(--n-text-color-3)] px-1 select-none shrink-0 self-stretch flex items-center",m=(L,U,P)=>b("div",{class:d},[b("span",{class:u,title:U},L),P]),M=()=>b("span",{class:v},"|");return b("div",{class:"task-listen-switches flex flex-row flex-nowrap items-center gap-x-[6px] py-[2px] w-full max-w-full min-w-0 overflow-hidden"},[m("启用监听","启用监听：是否按间隔自动检查（关闭=暂停）",b(NSwitch,{size:"small",value:!!a.enabled,onUpdateValue:L=>{_s(a.id,L)}})),M(),m("钉钉推送","钉钉推送：开启则向本任务绑定的机器人发上新",b(NSwitch,{size:"small",value:tl(a.dingtalk_push_enabled),onUpdateValue:L=>{hs(a,L)}})),M(),m("秒拍","秒拍：开启且已绑定秒拍账号时，上新后会通过接口自动尝试锁单",b(NSwitch,{size:"small",disabled:!String(a.miaopai_account_id||"").trim(),value:ll(a.miaopai_enabled),onUpdateValue:L=>{K.setTaskMiaopaiEnabled(a.id,L)}}))])}},{title:"秒拍",key:"miaopai_account_id",width:160,minWidth:160,render(a){if(!ll(a.miaopai_enabled))return b(NTag,{size:"small",bordered:!1},()=>"已关闭");const d=String(a.miaopai_account_id||"").trim();return d?te(d,{roleLabel:"秒拍",index:0,total:1,compact:!0}):b(NTag,{size:"small",type:"warning",bordered:!1},()=>"未绑定账号")}},{title:()=>Vl({headerText:"标题含",expanded:t,expandedRef:Qe,tooltipIfExpanded:"收起：格子少占高度",tooltipIfCollapsed:"展开：查看格子内全部关键词"}),key:"match_sub",width:432,minWidth:432,render(a){return Wl(a,"match_sub",t,"不限")}},{title:()=>Vl({headerText:"排除词",expanded:e,expandedRef:be,tooltipIfExpanded:"收起：格子少占高度",tooltipIfCollapsed:"展开：查看格子内全部排除词"}),key:"exclude_keywords",width:392,minWidth:392,render(a){return Wl(a,"exclude_keywords",e,"无")}},{title:()=>Vl({headerText:"商家滤",expanded:l,expandedRef:je,tooltipIfExpanded:"收起：格子少占高度",tooltipIfCollapsed:"展开：查看格子内全部商家片段"}),key:"exclude_seller_keywords",width:376,minWidth:376,render(a){return Wl(a,"exclude_seller_keywords",l,"无")}},{title:"价格/时间",key:"filters",minWidth:140,ellipsis:{tooltip:!0},render(a){return ma(a)}},{title:"推送机器人",key:"dingtalk_robot_indices",minWidth:200,ellipsis:{tooltip:!0},render(a){if(!tl(a.dingtalk_push_enabled))return b(NTag,{size:"small",bordered:!1},()=>"已关闭");const u=Array.isArray(a.dingtalk_robot_indices)?a.dingtalk_robot_indices:[];if(!u.length)return b(NTag,{size:"small",bordered:!1},()=>"默认全部");const d=u.map(M=>Ga(M)).filter(Boolean),v=d.length?d.join("、"):"—";return u.some(M=>{const L=Math.floor(Number(M)),U=Ce.value[L];return U&&U.available===!1})?b(NSpace,{size:6,wrap:!0,align:"center"},{default:()=>[b("span",{class:"text-xs"},v),b(NTag,{size:"small",type:"error",bordered:!1},()=>"含不可用机器人")]}):v}},{title:"上次自动检查",key:"last_run_at",minWidth:220,render(a){if(!a.last_run_at)return"—";try{return new Date(a.last_run_at).toLocaleString("zh-CN",{hour12:!1})}catch{return"—"}}},{title:"操作",key:"actions",width:248,fixed:"right",render(a){return b(NSpace,{size:"small"},{default:()=>[b(NButton,{size:"small",type:"primary",loading:at.value===a.id,onClick:()=>_a(a)},{default:()=>"立即检查"}),b(NButton,{size:"small",type:"info",secondary:!0,onClick:()=>Pl(a)},{default:()=>"编辑"}),b(NButton,{size:"small",type:"error",secondary:!0,onClick:()=>ga(a)},{default:()=>"删除"})]})}}]});
function ws(){ct(),O.value&&String(i.value.keyword||"").trim().length>=2&&De()}
let ka=null,ba=null,ha=null;

qi(()=>{Ci(),Ke(),Ja(),H(),K.ensureBootstrapped(),vl();try{const t=localStorage.getItem(ln);(t==="card"||t==="table")&&($e.value=t)}catch{}Kt(),Y=window.setInterval(()=>{G.value=Date.now()},1e3),window.addEventListener(zs,ws),ka=window.api.onSxjkAccountProfileSynced?.(()=>{ct()})??null,ba=window.api.onSxjkAccountImRealtimeChanged?.(()=>{ct()})??null,ha=window.api.onSxjkGoofishEmbedLoginAutosaved?.(()=>{ct()})??null}),Yi(()=>{Y!=null&&(clearInterval(Y),Y=null),we&&(clearTimeout(we),we=null),window.removeEventListener(zs,ws),typeof ka=="function"&&ka(),typeof ba=="function"&&ba(),typeof ha=="function"&&ha()});

</script>

<template>
<div v-bind="lu">
  <div v-bind="au">
    <n-card size="small" segmented class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0" :style="{height:&quot;100%&quot;,&quot;min-height&quot;:&quot;0&quot;}" :content-style="{display:&quot;flex&quot;,flexDirection:&quot;column&quot;,height:&quot;100%&quot;,minHeight:0,flex:&quot;1 1 auto&quot;,boxSizing:&quot;border-box&quot;}">
        <div v-bind="bu">
          <div ref_key="taskTableScrollRef" ref="Ha" class="task-table-scroll flex-1 min-h-0 w-full overflow-auto" v-show="$e===&quot;table&quot;">
            <n-data-table class="task-data-table w-full min-w-0" :key="`task-table-${nn}`" :checked-row-keys="me" @update:checkedRowKeys="l=>me=l" :row-key="l=>l.id" :columns="Bi" :data="fl" :loading="s(ft)" :bordered="!1" :single-line="!1" size="small" :scroll-x="nn" :flex-height="!0" :style="{height:&quot;100%&quot;}">
<template #empty>
                <div v-bind="hu">
                  <n-empty size="small" description="还没有监听任务，请先点右上角「添加监听」。" />
                </div>
</template>
            </n-data-table>
          </div>
          <div ref_key="taskCardScrollRef" ref="jn" class="task-card-scroll flex flex-1 min-h-0 w-full min-w-0 flex-col overflow-auto" v-show="$e===&quot;card&quot;">
            <n-spin :show="s(ft)" class="flex min-h-0 flex-1 flex-col">
                <div v-bind="yu" v-if="(!s(ft)&amp;&amp;!fl.length)">
                  <n-empty size="small" description="还没有监听任务，请先点右上角「添加监听」。" />
                </div>
                <div v-bind="wu" v-if="!(!s(ft)&amp;&amp;!fl.length)">
                  <template v-for="l in fl" :key="l.id">
                    <n-card size="small" class="task-list-view-card task-list-view-card--compact min-w-0" :segmented="{content:!0,footer:&quot;soft&quot;}" :header-style="{paddingTop:&quot;8px&quot;,paddingBottom:&quot;8px&quot;}" :content-style="{paddingTop:&quot;8px&quot;,paddingBottom:&quot;6px&quot;}" @click="a=>vn(l)">
                        <div v-bind="Pu">
                          <div class="task-list-card__switches-panel" @click="Pt(()=>{},[&quot;stop&quot;])">
                            <div v-bind="Nu">
                              <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="启用监听：是否按间隔自动检查（关闭=暂停）">
                                启用监听
                              </span>
                              <n-switch size="small" :value="!!l.enabled" @update:value="a=>_s(l.id,a)" />
                            </div>
                            <div class="h-4 w-[1px] bg-[var(--n-border-color)] opacity-40 shrink-0 self-center mx-0.5" />
                            <div v-bind="Eu">
                              <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="钉钉推送：开启则向本任务绑定的机器人发上新">
                                钉钉推送
                              </span>
                              <n-switch size="small" :value="s(tl)(l.dingtalk_push_enabled)" @update:value="a=>hs(l,a)" />
                            </div>
                            <div class="h-4 w-[1px] bg-[var(--n-border-color)] opacity-40 shrink-0 self-center mx-0.5" />
                            <div v-bind="Lu">
                              <span class="task-list-card__switch-cap task-listen-switch-label text-center whitespace-nowrap" title="秒拍：开启且已绑定秒拍账号时，上新后会通过接口自动尝试锁单">
                                秒拍
                              </span>
                              <n-switch size="small" :disabled="!String(l.miaopai_account_id||&quot;&quot;).trim()" :value="s(ll)(l.miaopai_enabled)" @update:value="a=>s(K).setTaskMiaopaiEnabled(l.id,a)" />
                            </div>
                          </div>
                          <div v-bind="Ru">
                            <span class="task-list-card__field-label shrink-0">
                              上次检查
                            </span>
                            <span v-bind="Fu">
                              {{ Va(l) }}
                            </span>
                            <template v-if="(g(l))">
                            <span class="opacity-40 shrink-0">
                              ·
                            </span>
                            <span class="task-list-card__field-label shrink-0">
                              下次
                            </span>
                            <span v-bind="Ou">
                              {{ g(l) }}
                            </span>
                            </template>
                          </div>
                          <p v-bind="ju" v-if="(w(l))">
                            {{ w(l) }}
                          </p>
                        </div>
<template #header>
                        <div v-bind="xu">
                          <n-checkbox class="task-list-card__check shrink-0" :checked="me.includes(l.id)" @click="Pt(()=>{},[&quot;stop&quot;])" @update:checked="a=>On(l.id,a)" />
                          <n-avatar round :size="32" class="task-list-card__avatar shrink-0 font-semibold" :style="ee($(l))">
                              {{ T(z(l)) }}
                          </n-avatar>
                          <div v-bind="Su">
                            <div v-bind="Tu">
                              <span v-bind="Cu">
                                {{ l.keyword||"—" }}
                              </span>
                              <span :class="it([tt(l).pillClass,&quot;shrink-0&quot;])" :title="tt(l).title" :style="{display:&quot;flex&quot;,&quot;align-items&quot;:&quot;center&quot;,gap:&quot;4px&quot;,&quot;font-size&quot;:&quot;11px&quot;,padding:&quot;0 6px&quot;}">
                                <span class="sxjk-status-dot" aria-hidden="true" />
                                <span v-bind="Iu">
                                  {{ tt(l).label }}
                                </span>
                              </span>
                            </div>
                            <span v-bind="Mu" v-if="(s(Ds)(l))">
                              {{ " 不执行 "+T(s(Ol)(l.schedule_start,l.schedule_stop)) }}
                            </span>
                          </div>
                        </div>
</template>
<template #footer>
                        <n-space justify="end" size="small" class="flex-wrap" @click="Pt(()=>{},[&quot;stop&quot;])">
                            <n-button size="small" type="primary" :loading="at===l.id" @click="a=>_a(l)">
                                 立即检查 
                            </n-button>
                            <n-button size="small" type="info" secondary @click="a=>Pl(l)">
                                编辑
                            </n-button>
                            <n-button size="small" type="error" secondary @click="a=>ga(l)">
                                删除
                            </n-button>
                        </n-space>
</template>
                    </n-card>

                  </template>
                </div>
            </n-spin>
          </div>
          <n-drawer :show="ne" @update:show="l=>ne=l" :width="dt" placement="right" @afterLeave="pn">
              <n-drawer-content :key="0" class="task-detail-drawer" closable :native-scrollbar="!1" body-content-style="padding: 8px 20px 20px;" v-if="(F)">
                  <n-scrollbar :style="{&quot;max-height&quot;:&quot;calc(100vh - 168px)&quot;}">
                      <div v-bind="Bu">
                        <div v-bind="Gu">
                          <div v-bind="Ku">
                            <div class="task-list-card__field-label">
                              秒拍
                            </div>
                            <RenderVnode :key="2" :render="()=>te(String(F.miaopai_account_id).trim(),{roleLabel:&quot;秒拍&quot;,index:0,total:1})" v-if="(s(ll)(F.miaopai_enabled)) &amp;&amp; (String(F.miaopai_account_id||&quot;&quot;).trim())" />
                            <n-tag :key="1" size="small" type="warning" :bordered="!1" class="self-start" v-if="(s(ll)(F.miaopai_enabled)) &amp;&amp; !(String(F.miaopai_account_id||&quot;&quot;).trim())">
                                未绑定账号
                            </n-tag>
                            <n-tag :key="0" size="small" :bordered="!1" class="self-start" v-if="!(s(ll)(F.miaopai_enabled))">
                                已关闭
                            </n-tag>
                          </div>
                          <div v-bind="Vu">
                            <div class="task-list-card__field-label">
                              价格/时间
                            </div>
                            <div v-bind="Wu">
                              {{ ma(F) }}
                            </div>
                          </div>
                        </div>
                        <div v-bind="Hu">
                          <div v-bind="qu">
                            <div class="task-list-card__pipe-label !mb-0">
                              标题须含
                            </div>
                            <n-space :key="0" size="small" wrap class="task-list-card__tags mt-1.5" v-if="(vt(F.match_sub,!0).head.length)">
                                <template v-for="(l, a) in vt(F.match_sub,!0).head" :key="&quot;dms-&quot;+a">
                                  <n-tag size="small" type="info" :bordered="!1">
                                      {{ T(l) }}
                                  </n-tag>

                                </template>
                            </n-space>
                            <span v-bind="Yu" v-if="!(vt(F.match_sub,!0).head.length)">
                              不限
                            </span>
                          </div>
                          <div v-bind="Xu">
                            <div class="task-list-card__pipe-label !mb-0">
                              排除词
                            </div>
                            <n-space :key="0" size="small" wrap class="task-list-card__tags mt-1.5" v-if="(vt(F.exclude_keywords,!0).head.length)">
                                <template v-for="(l, a) in vt(F.exclude_keywords,!0).head" :key="&quot;dex-&quot;+a">
                                  <n-tag size="small" type="info" :bordered="!1">
                                      {{ T(l) }}
                                  </n-tag>

                                </template>
                            </n-space>
                            <span v-bind="Qu" v-if="!(vt(F.exclude_keywords,!0).head.length)">
                              无
                            </span>
                          </div>
                          <div v-bind="Zu">
                            <div class="task-list-card__pipe-label !mb-0">
                              商家滤
                            </div>
                            <n-space :key="0" size="small" wrap class="task-list-card__tags mt-1.5" v-if="(vt(F.exclude_seller_keywords,!0).head.length)">
                                <template v-for="(l, a) in vt(F.exclude_seller_keywords,!0).head" :key="&quot;dsl-&quot;+a">
                                  <n-tag size="small" type="info" :bordered="!1">
                                      {{ T(l) }}
                                  </n-tag>

                                </template>
                            </n-space>
                            <span v-bind="Ju" v-if="!(vt(F.exclude_seller_keywords,!0).head.length)">
                              无
                            </span>
                          </div>
                        </div>
                        <div v-bind="ed">
                          <template v-for="l in [En(F)]" :key="String(F.id)+&quot;-dt&quot;">
                            <div class="task-list-card__foot-row flex flex-wrap items-center gap-2 min-w-0">
                              <span class="task-list-card__foot-label shrink-0">
                                推送机器人
                              </span>
                              <n-tag :key="0" size="small" :bordered="!1" v-if="(l.mode===&quot;off&quot;)">
                                  已关闭
                              </n-tag>
                              <n-tag :key="1" size="small" :bordered="!1" v-if="!(l.mode===&quot;off&quot;) &amp;&amp; (l.mode===&quot;unbound&quot;)">
                                  默认全部
                              </n-tag>
                              <template v-if="!(l.mode===&quot;off&quot;) &amp;&amp; !(l.mode===&quot;unbound&quot;)">
                              <span v-bind="td">
                                {{ l.text }}
                              </span>
                              <n-tag :key="0" size="small" type="error" :bordered="!1" v-if="(l.hasUnavailable)">
                                  含不可用机器人
                              </n-tag>
                              </template>
                            </div>

                          </template>
                          <div v-bind="ld">
                            <span class="task-list-card__foot-label shrink-0">
                              上次自动检查
                            </span>
                            <span v-bind="ad">
                              {{ Va(F) }}
                            </span>
                          </div>
                          <div v-bind="sd" v-if="(g(F))">
                            <span class="task-list-card__foot-label shrink-0">
                              下次检查
                            </span>
                            <span v-bind="nd">
                              {{ g(F) }}
                            </span>
                          </div>
                        </div>
                      </div>
                  </n-scrollbar>
<template #header>
                  <div v-bind="zu">
                    <div v-bind="$u">
                      {{ F.keyword||"—" }}
                    </div>
                    <span :class="it([tt(F).pillClass,&quot;task-drawer-header__status mt-2&quot;])" :title="tt(F).title">
                      <span class="sxjk-status-dot" aria-hidden="true" />
                      <span v-bind="Du">
                        {{ tt(F).label }}
                      </span>
                    </span>
                  </div>
</template>
<template #footer>
                  <n-space justify="end" size="small" class="flex-wrap">
                      <n-button size="small" type="primary" :loading="at===F.id" @click="l=>_a(F)">
                           立即检查 
                      </n-button>
                      <n-button size="small" type="info" secondary @click="l=>Pl(F)">
                          编辑
                      </n-button>
                      <n-button size="small" type="error" secondary @click="l=>ga(F)">
                          删除
                      </n-button>
                  </n-space>
</template>
              </n-drawer-content>
          </n-drawer>
          <div v-bind="id">
            <n-pagination :page="ze" @update:page="l=>ze=l" :page-size="mt" @update:pageSize="[l=>mt=l,Fn]" :page-count="cl" :disabled="s(ft)" show-size-picker :page-sizes="[10,15,20,50]" show-quick-jumper />
          </div>
        </div>
<template #header>
        <div v-bind="su">
          <div v-bind="nu">
            <div v-bind="iu">
              <span class="font-medium flex-shrink-0">
                全域监听
              </span>
              <span v-bind="ou" v-if="(Ya)">
                {{ Ya }}
              </span>
            </div>
            <n-space size="small" class="tasks-header-actions flex-shrink-0 flex-wrap" align="center">
                <n-radio-group :value="$e" @update:value="l=>$e=l" size="small">
                    <n-radio-button value="table">
                        表格
                    </n-radio-button>
                    <n-radio-button value="card">
                        卡片
                    </n-radio-button>
                </n-radio-group>
                <div class="h-4 w-[1px] bg-[var(--n-border-color)] hidden sm:block mx-1" />
                <n-popover trigger="hover" placement="bottom-end" :show-arrow="!0" scrollable :style="{&quot;max-width&quot;:&quot;min(440px, 94vw)&quot;}" :content-style="{padding:&quot;12px 14px&quot;,maxHeight:&quot;min(72vh, 520px)&quot;,overflowY:&quot;auto&quot;}">
                    <div v-bind="ru">
                      <p class="m-0 mb-1 text-[11px] leading-snug text-[var(--n-text-color-3)]">
                         标题颜色：主题色=登录 · 绿色=通知 · 蓝色=操作 · 橙色=重要注意 
                      </p>
                      <section v-bind="uu">
                        <div class="font-medium mb-1" :style="ee({color:s(x).primaryColor})">
                          1. 先登录并保存
                        </div>
                        <p class="m-0 text-[var(--n-text-color-2)]">
                           先登录，再添加任务。想更稳定，建议用账号模式。 
                        </p>
                      </section>
                      <section v-bind="du">
                        <div class="font-medium mb-1" :style="ee({color:s(x).successColor})">
                          2. 钉钉提醒（可选）
                        </div>
                        <p class="m-0 text-[var(--n-text-color-2)]">
                           想收到群消息，就先去「全局配置 → 钉钉设置」绑定钉钉机器人。 
                        </p>
                      </section>
                      <section v-bind="cu">
                        <div class="font-medium mb-1" :style="ee({color:s(x).infoColor})">
                          3. 监听与检查
                        </div>
                        <p class="m-0 text-[var(--n-text-color-2)]">
                           开启后会自动检查；点「立即检查」会马上查一次。 
                        </p>
                      </section>
                      <section v-bind="fu">
                        <div class="font-medium mb-1" :style="ee({color:s(x).warningColor})">
                          4. 网络环境（重要）
                        </div>
                        <p v-bind="vu">
                          <span :style="ee({color:s(x).warningColor})">
                            禁止使用 VPN
                          </span>
                           ，不然容易出问题。 
                        </p>
                      </section>
                      <div class="pt-2 border-t border-[var(--n-border-color)] flex flex-wrap gap-2">
                        <n-button size="tiny" type="primary" @click="procurement.openVideoTutorial('XY-N03')">
                          ▶ 看本页实操短片 (XY-N03)
                        </n-button>
                        <n-button size="tiny" secondary @click="procurement.openHelpDrawer('xyTasks', 'XY-N03')">
                          打开完整图文指南
                        </n-button>
                      </div>
                    </div>
<template #trigger>
                    <n-button size="small" secondary>
                         使用教程 
                    </n-button>
</template>
                </n-popover>
                <n-button size="small" secondary @click="Gn">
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
                    <n-button secondary @click="Si">
                         不执行时段 
                    </n-button>
                    <n-button secondary :disabled="me.length===0||zn" @click="l=>ks(!0)">
                         批量开启 
<template #icon>
                        <n-icon>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                        </n-icon>
</template>
                    </n-button>
                    <n-button secondary :disabled="me.length===0" @click="l=>ks(!1)">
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
                <n-button type="primary" size="small" @click="Mi">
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
          <SxjkPageNoticeBanner page-key="tasks" />
          <div v-bind="pu">
            <div v-bind="mu">
              <span class="text-sm shrink-0">
                轮询间隔
              </span>
              <n-input-number :value="s(ul)" class="w-32" :min="s(minSafePollSec)" :max="s(To)" :step="1" :precision="1" @update:value="An" />
              <span class="text-sm opacity-80 shrink-0">
                秒
              </span>
              <n-tooltip placement="top-start" :show-arrow="!1" :style="{&quot;max-width&quot;:&quot;320px&quot;}">
                  <div v-bind="gu">
                    <template v-for="(l, a) in Qa" :key="&quot;poll-hint-&quot;+a">
                      <p class="m-0" :style="ee(Hn[a])">
                        {{ l }}
                      </p>

                    </template>
                  </div>
<template #trigger>
                  <span class="text-xs cursor-help underline decoration-dashed decoration-1 underline-offset-2 shrink-0" :style="ee({color:s(x).primaryColor,textDecorationColor:s(x).primaryColor})">
                    风控说明必看
                  </span>
</template>
              </n-tooltip>
              <n-button quaternary size="tiny" type="primary" class="shrink-0" @click="In">
                   按当前账号数填入推荐间隔 
              </n-button>
            </div>
            <p v-bind="_u">
               防风控硬围栏（只可设慢、不可设快）：多账号轮流检查，一个号搜一条关键词；可用号越多下限越短 
              <template v-if="(Ze>=1&amp;&amp;Ua!=null)">
              {{ " · 当前 "+T(Ze)+" 个可用账号，安全下限 "+T(s(Gl)(Ua))+" 秒 " }}
              </template>
              <template v-if="!(Ze>=1&amp;&amp;Ua!=null)">
               · 还没有可用账号，请先到账号管理登录 
              </template>
            </p>
            <p v-bind="ku" v-if="(Da)">
              {{ Da }}
            </p>
          </div>
        </div>
</template>
    </n-card>
    <n-modal :show="qt" @update:show="l=>qt=l" preset="card" title="不执行时段" class="task-schedule-modal" :style="{width:&quot;min(420px, 94vw)&quot;}" :mask-closable="!Yt">
        <n-form label-placement="top" class="task-schedule-form">
            <p v-bind="od" v-if="(bs)">
              {{ T(bs)+"。未勾选时默认作用于全部任务。 " }}
            </p>
            <n-form-item label="启用不执行时段">
                <n-switch :value="fe.schedule_enabled" @update:value="l=>fe.schedule_enabled=l" />
            </n-form-item>
            <n-form-item label="不执行开始">
                <n-input :value="fe.schedule_start" @update:value="l=>fe.schedule_start=l" placeholder="23:00" :disabled="!fe.schedule_enabled" maxlength="5" />
            </n-form-item>
            <n-form-item label="不执行结束">
                <n-input :value="fe.schedule_stop" @update:value="l=>fe.schedule_stop=l" placeholder="07:00" :disabled="!fe.schedule_enabled" maxlength="5" />
            </n-form-item>
            <n-alert type="info" :bordered="!1" title="说明">
                 这段时间内不自动检查，其它时间照常；不关「启用监听」。 例：22:00–02:00 表示晚 10 点到次日凌晨 2 点不查。 
            </n-alert>
        </n-form>
<template #footer>
        <n-space justify="end">
            <n-button :disabled="Yt" @click="l=>qt=!1">
                取消
            </n-button>
            <n-button type="primary" :loading="Yt" @click="Ti">
                保存
            </n-button>
        </n-space>
</template>
    </n-modal>
    <n-modal :show="Sl" @update:show="l=>Sl=l" preset="card" :title="s(Fe)?&quot;从浏览器粘贴登录信息&quot;:&quot;获取游客登录状态&quot;" :style="{width:&quot;min(560px, 94vw)&quot;}" :mask-closable="!1">
        <div v-bind="rd" v-if="(s(Fe))">
          <span>
            请把从浏览器复制的内容粘贴到下方；不清楚怎么复制时，把鼠标移到右侧文字上查看步骤。
          </span>
          <n-popover trigger="hover" placement="bottom-start" :show-arrow="!0" scrollable :style="{&quot;max-width&quot;:&quot;min(440px, 92vw)&quot;}">
              <div class="text-xs leading-relaxed p-1">
                <p class="m-0 mb-0">
                   请先在电脑浏览器打开闲鱼，并先完成登录（扫码或账号密码均可）。然后按下面做，把浏览器里自动附带的一长串文字复制过来：
                  <br />
                   ① 按键盘上的 F12（或右键网页空白处点「检查」）打开开发者工具；
                  <br />
                   ② 点顶上的「网络」（英文界面一般是 Network），再刷新一下当前网页；
                  <br />
                   ③ 在下面列表里随便点一条记录，在详情里找到写着 Cookie 的那一栏，把后面很长的一整段全部复制；
                  <br />
                   ④ 粘贴到下方输入框。若您以前在本软件里保存过，打开本窗口时会自动填好，您也可以直接改。 
                </p>
              </div>
<template #trigger>
              <n-button text type="primary" size="tiny" tag="span" class="shrink-0 px-0!">
                  查看从浏览器复制的详细步骤
              </n-button>
</template>
          </n-popover>
        </div>
        <n-alert :key="1" type="warning" :bordered="!1" class="mb-3" v-if="!(s(Fe))">
            <div v-bind="ud">
              <template v-for="(l, a) in s(Ao)" :key="a">
                <p :class="it([&quot;m-0&quot;,{&quot;mt-1&quot;:a>0}])">
                  {{ l }}
                </p>

              </template>
            </div>
        </n-alert>
        <p v-bind="dd" v-if="!(s(Fe))">
          {{ s(Io) }}
        </p>
        <p class="text-xs opacity-70 mb-2 leading-snug text-[var(--n-text-color-3)]">
           这里只用于游客模式。账号模式请在任务里绑定「账号管理」中已登录的账号。 
        </p>
        <n-alert :key="3" type="info" :bordered="!1" class="mb-3" v-if="(!s(Fe)&amp;&amp;Il)">
            {{ T(s(Gs)) }}
        </n-alert>
        <div v-bind="cd">
          <n-button secondary type="primary" :loading="Il" :disabled="Vt" @click="l=>ki(&quot;guest&quot;)">
               游客授权 
          </n-button>
        </div>
        <n-input :key="4" :value="Tl" @update:value="l=>Tl=l" type="textarea" placeholder="把浏览器里复制的那一整段粘贴到这里即可" :rows="10" :disabled="Vt" spellcheck="false" autocapitalize="off" class="font-mono text-xs" v-if="(s(Fe))" />
        <div v-bind="fd" v-if="(s(Fe)&amp;&amp;yt.show)">
          <span :class="it([&quot;mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full&quot;,{&quot;bg-emerald-500&quot;:yt.dot===&quot;success&quot;,&quot;bg-amber-500&quot;:yt.dot===&quot;warning&quot;,&quot;bg-sky-500&quot;:yt.dot===&quot;info&quot;}])" aria-hidden="true" />
          <n-tooltip placement="top-start" :show-arrow="!1" :style="{&quot;max-width&quot;:&quot;320px&quot;}">
              {{ " "+T(yt.detail) }}
<template #trigger>
              <span v-bind="vd">
                {{ yt.line }}
              </span>
</template>
          </n-tooltip>
        </div>
<template #footer>
        <n-space justify="end">
            <n-button @click="l=>Sl=!1">
                {{ T(s(Fe)?"取消":"关闭") }}
            </n-button>
            <n-button :key="0" type="primary" :loading="Vt" @click="wi" v-if="(s(Fe))">
                 保存 
            </n-button>
        </n-space>
</template>
    </n-modal>
    <n-modal :show="O" @update:show="l=>O=l" preset="card" :title="ie?&quot;编辑监听&quot;:&quot;添加监听&quot;" class="task-edit-modal" :style="ee({width:ge===&quot;more&quot;?&quot;min(1280px, 96vw)&quot;:&quot;min(820px, 94vw)&quot;})" :mask-closable="!1" :auto-focus="!ie">
        <n-form label-placement="top" label-width="auto" class="add-task-form task-edit-form w-full">
            <div v-bind="pd">
              <n-tabs :value="ge" @update:value="l=>ge=l" type="line" size="medium" class="task-edit-form-nav-tabs">
                  <template v-for="l in Un" :key="l.value">
                    <n-tab-pane :name="l.value" :tab="l.label" />

                  </template>
              </n-tabs>
            </div>
            <div ref_key="taskEditFormScrollEl" ref="ea" class="task-edit-form-body">
              <div v-bind="md" v-show="ge===&quot;basic&quot;">
                <n-grid cols="2" :x-gap="20" :y-gap="2">
                    <n-grid-item>
                        <n-form-item label="搜索关键词" required>
                            <div v-bind="gd">
                              <n-auto-complete :value="i.keyword" @update:value="l=>i.keyword=l" :options="bi" placeholder="闲鱼怎么搜就怎么填；输入后会出联想词（与闲鱼搜索框一致）" clearable :loading="wt" :show-empty="!wt" :get-show="hi" :input-props="{maxlength:120,showCount:!0}" class="w-full" @focus="yi" />
                              <p v-bind="_d" v-if="(se)">
                                {{ se }}
                              </p>
                              <p class="text-xs mt-1 mb-0 leading-snug font-medium" :style="ee({color:s(x).errorColor})">
                                 闲鱼怎么搜就怎么填。禁止一次填一大串，否则没有数据。 
                              </p>
                              <p v-bind="kd" v-if="(_l)">
                                <n-popover trigger="click" placement="top-start" :show-arrow="!0" :style="{&quot;max-width&quot;:&quot;320px&quot;}">
                                    <div v-bind="bd">
                                      {{ _l }}
                                    </div>
<template #trigger>
                                    <span class="cursor-pointer underline decoration-dashed decoration-1 underline-offset-2" :style="ee({color:s(x).primaryColor})">
                                      {{ sa }}
                                    </span>
</template>
                                </n-popover>
                              </p>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item>
                        <n-form-item label="启用监听">
                            <n-switch :value="i.enabled" @update:value="l=>i.enabled=l" />
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item>
                        <n-form-item label="价格区间（元，选填）">
                            <div v-bind="hd">
                              <n-space class="w-full" align="center" :wrap="!1">
                                  <n-input :value="i.price_from" @update:value="l=>i.price_from=l" class="flex-1 min-w-0" placeholder="最低" clearable />
                                  <span class="shrink-0 opacity-60">
                                    ~
                                  </span>
                                  <n-input :value="i.price_to" @update:value="l=>i.price_to=l" class="flex-1 min-w-0" placeholder="最高" clearable />
                              </n-space>
                              <p class="text-xs opacity-70 mt-1 mb-0 leading-snug">
                                可只填低价或只填高价。
                              </p>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item>
                        <n-form-item label="排序方式" label-placement="top">
                            <div v-bind="yd">
                              <n-space align="center" :wrap="!1" class="w-full" size="small">
                                  <n-select :value="i.sort_mode" @update:value="l=>i.sort_mode=l" class="flex-1 min-w-0" :options="Wn" filterable :consistent-menu-width="!0" placeholder="选一类（可输入搜索）" />
                                  <template v-if="(i.sort_mode===&quot;publish_latest&quot;)">
                                  <n-input-number :value="i.sort_latest_within_minutes" @update:value="l=>i.sort_latest_within_minutes=l" :min="1" :max="1440" :step="1" size="small" class="w-[104px] shrink-0" placeholder="30" />
                                  <span class="shrink-0 text-xs text-[var(--n-text-color-2)] whitespace-nowrap">
                                    分钟内上架
                                  </span>
                                  </template>
                              </n-space>
                              <p v-bind="wd" v-if="(i.sort_mode===&quot;publish_latest&quot;)">
                                 只推送最近多少分钟内上架的商品，默认 30；不明白就保持 30 即可。 
                              </p>
                              <p :key="1" class="text-xs mt-1 mb-0 leading-snug font-medium" :style="ee({color:s(x).errorColor})" v-if="(i.xianyu_mode===&quot;guest&quot;)">
                                 游客模式无法使用「最新」排序，请改选 1/3/7/14 天内或其它排序。 
                              </p>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item :span="2">
                        <n-form-item label="快速筛选（可多选）">
                            <div v-bind="xd">
                              <n-checkbox-group :value="i.quick_filters" class="quick-filter-checkbox-group w-full" @update:value="qn">
                                  <div v-bind="Sd">
                                    <template v-for="l in ut" :key="l.value">
                                      <n-checkbox :value="l.value" :label="l.label" />

                                    </template>
                                  </div>
                              </n-checkbox-group>
                              <p v-bind="Td">
                                <span :class="it([&quot;block font-medium leading-snug transition-colors duration-200&quot;,Za?&quot;quick-filter-warn-text--danger animate-quick-filter-warn-shake&quot;:&quot;&quot;])" :style="ee({color:Za?s(x).errorColor:s(x).warningColor})">
                                   注意：勾得越多，能同时满足的结果通常越少，很容易没数据。 
                                </span>
                              </p>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item :span="2">
                        <n-form-item label="地区（选填）">
                            <div v-bind="Cd">
                              <p class="text-xs opacity-70 m-0 mb-1 leading-snug">
                                 不选地区则默认全国；点击行内按钮在弹窗里选择。 
                              </p>
                              <p v-bind="Ad" v-if="(i.division_nationwide)">
                                 当前任务按网页「全国」请求，下方地区不可选。 
                              </p>
                              <SxjkDivisionPicker :modelValue="i.division_leaf_ids" @update:modelValue="l=>i.division_leaf_ids=l" class="w-full mt-1" :options="rl" :disabled="i.division_nationwide" />
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item :span="2" class="min-w-0">
                        <div ref_key="taskFormDingtalkSectionEl" ref="pl" class="task-form-dingtalk-anchor">
                          <n-alert :key="0" type="error" :show-icon="!0" :bordered="!1" closable class="mb-2" @close="l=>_e=null" v-if="(_e)">
                              <span v-bind="pc" v-if="(_e===&quot;need_robot&quot;)">
                                 请先勾选推送机器人；在「全局配置 → 钉钉设置」里添加后，下拉中才会有选项。 
                              </span>
                              <span v-bind="mc" v-if="!(_e===&quot;need_robot&quot;)">
                                 所选中有「不可用」机器人，请到「全局配置 → 钉钉设置」里通过连接测试后再勾选保存。 
                              </span>
                          </n-alert>
                          <n-form-item :required="!!i.dingtalk_push_enabled" :validation-status="Xa" :feedback="Kn">
                              <div v-bind="_c">
                                <n-switch :value="i.dingtalk_push_enabled" @update:value="l=>i.dingtalk_push_enabled=l" class="shrink-0 self-start" />
                                <div v-bind="kc" v-if="(i.dingtalk_push_enabled)">
                                  <DingtalkRobotCheckboxList :modelValue="i.dingtalk_robot_indices" @update:modelValue="l=>i.dingtalk_robot_indices=l" :options="Rn" :reloading="dl" @add="Bn" @reload="l=>Ql({silent:!1})" />
                                </div>
                                <p class="text-xs m-0 w-full leading-snug font-medium" :style="ee({color:s(x).errorColor})">
                                   尽量多添加几个机器人，避免发送超限。 
                                </p>
                              </div>
<template #label>
                              <span v-bind="gc">
                                 钉钉上新推送 
                                <n-tooltip placement="top">
                                     重新加载钉钉机器人 
<template #trigger>
                                    <n-button text size="tiny" :loading="dl" class="!px-0.5" @click="Pt(l=>Ql({silent:!1}),[&quot;stop&quot;])">
<template #icon>
                                        <n-icon :size="16">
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
              <div v-bind="Id" v-show="ge===&quot;more&quot;">
                <n-grid cols="2" :x-gap="20" :y-gap="2" class="min-w-0">
                    <n-grid-item class="min-w-0">
                        <n-form-item class="pipe-kw-form-item w-full min-w-0" label-align="left">
                            <div v-bind="Nd">
                              <n-input :value="i.match_sub" @update:value="l=>i.match_sub=l" type="textarea" class="w-full" placeholder="例：iPhone15|14Pro|苹果13mini|SE" :autosize="{minRows:2,maxRows:5}" :maxlength="s(Ct)" show-count />
                              <div v-bind="Ed" v-if="(Ae.length||es)">
                                <div v-bind="Ld" v-if="(Ae.length)">
                                  <template v-for="(l, a) in Ae" :key="&quot;ms-&quot;+a">
                                    <div class="pipe-kw-pill pipe-kw-pill--info">
                                      <span v-bind="Rd">
                                        {{ l }}
                                      </span>
                                      <span v-bind="Fd">
                                        <button type="button" class="pipe-kw-pill__del" title="删除" aria-label="删除该关键词" @click="u=>ml(&quot;match_sub&quot;,a)">
                                          <span class="pipe-kw-pill__del-icon" aria-hidden="true">
                                            ×
                                          </span>
                                        </button>
                                      </span>
                                    </div>

                                  </template>
                                </div>
                                <p v-bind="jd" v-if="!(Ae.length) &amp;&amp; (es)">
                                   无法拆成有效词：请检查分隔符两侧是否有内容（支持 |、逗号、顿号、分号、换行）。 
                                </p>
                              </div>
                              <p v-bind="zd" v-if="(as.length)">
                                {{ as.join("；") }}
                              </p>
                              <p class="text-xs mt-1 mb-0 leading-snug font-medium" :style="ee({color:s(x).errorColor})">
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
                            <div v-bind="Md">
                              <span class="pipe-kw-label-bar__title">
                                包含的关键词
                              </span>
                              <div v-bind="Pd">
                                <n-button size="tiny" tertiary @click="l=>ns(&quot;match_sub&quot;)">
                                     从全局词库添加 
                                </n-button>
                              </div>
                            </div>
</template>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item class="min-w-0">
                        <n-form-item class="pipe-kw-form-item w-full min-w-0" label-align="left">
                            <div v-bind="Ud">
                              <n-input :value="i.exclude_keywords" @update:value="l=>i.exclude_keywords=l" type="textarea" class="w-full" placeholder="例：翻新|组装 或 翻新，组装（只过滤标题）" :autosize="{minRows:2,maxRows:5}" :maxlength="s(Ct)" show-count />
                              <div v-bind="Dd" v-if="(ta.length||ts)">
                                <div v-bind="Bd" v-if="(ta.length)">
                                  <template v-for="(l, a) in ta" :key="&quot;ex-&quot;+a">
                                    <div class="pipe-kw-pill pipe-kw-pill--warn">
                                      <span v-bind="Gd">
                                        {{ l }}
                                      </span>
                                      <span v-bind="Kd">
                                        <button type="button" class="pipe-kw-pill__del" title="删除" aria-label="删除该排除词" @click="u=>ml(&quot;exclude_keywords&quot;,a)">
                                          <span class="pipe-kw-pill__del-icon" aria-hidden="true">
                                            ×
                                          </span>
                                        </button>
                                      </span>
                                    </div>

                                  </template>
                                </div>
                                <p v-bind="Wd" v-if="!(ta.length) &amp;&amp; (ts)">
                                   无法拆成有效词：请检查分隔符两侧是否有内容（支持 |、逗号、顿号、分号、换行）。 
                                </p>
                              </div>
                              <p v-bind="Hd" v-if="(ss.length)">
                                {{ ss.join("；") }}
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
                            <div v-bind="$d">
                              <span class="pipe-kw-label-bar__title">
                                排除关键词（可不填）
                              </span>
                              <n-button size="tiny" tertiary class="pipe-kw-label-bar__action" @click="l=>ns(&quot;exclude_keywords&quot;)">
                                   从全局词库添加 
                              </n-button>
                            </div>
</template>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item :key="0" :span="2" class="min-w-0" v-if="(Ae.length)">
                        <div v-bind="qd">
                          <div v-bind="Yd">
                            <n-button size="tiny" tertiary class="px-1" @click="l=>Ue=!Ue">
                                {{ T(Ue?"收起":"展开")+"各词段价格（可选） " }}
                                <span v-bind="Xd" v-if="(Xn)">
                                  ·已填
                                </span>
                            </n-button>
                            <n-button size="tiny" tertiary :disabled="!Ae.length" @click="zi">
                                 批量设置价格 
                            </n-button>
                          </div>
                          <div v-bind="Qd" v-show="Ue">
                            <div v-bind="Zd">
                              <template v-for="(l, a) in Ae" :key="&quot;mspr-&quot;+a+&quot;-&quot;+s(Oe)(l)">
                                <div class="rounded border border-[var(--n-border-color)] space-y-2 min-w-0 bg-[var(--n-color-modal)]">
                                  <div v-bind="Jd">
                                    <span v-bind="ec">
                                      {{ l }}
                                    </span>
                                    <n-button size="tiny" tertiary type="error" class="shrink-0" @click="u=>ml(&quot;match_sub&quot;,a)">
                                         删除 
                                    </n-button>
                                  </div>
                                  <div v-bind="tc">
                                    <div v-bind="lc">
                                      <div class="text-[11px] opacity-70 mb-0.5">
                                        最低价（元）
                                      </div>
                                      <n-input size="small" :value="i.match_sub_price_ranges[s(Oe)(l)]?.min??&quot;&quot;" placeholder="不限" :input-props="{inputmode:&quot;decimal&quot;,autocomplete:&quot;off&quot;,spellcheck:!1}" @update:value="u=>ys(l,&quot;min&quot;,u)" />
                                    </div>
                                    <div v-bind="ac">
                                      <div class="text-[11px] opacity-70 mb-0.5">
                                        最高价（元）
                                      </div>
                                      <n-input size="small" :value="i.match_sub_price_ranges[s(Oe)(l)]?.max??&quot;&quot;" placeholder="不限" :input-props="{inputmode:&quot;decimal&quot;,autocomplete:&quot;off&quot;,spellcheck:!1}" @update:value="u=>ys(l,&quot;max&quot;,u)" />
                                    </div>
                                  </div>
                                </div>

                              </template>
                            </div>
                            <p class="text-xs opacity-70 px-2 py-1.5 mb-0 border-t border-[var(--n-border-color)] leading-snug">
                               需要一次改多个词段价格时，点「批量设置价格」在弹窗里勾选并填写。仅对填了价格的词段生效。下方「价格区间」仍可限制整页商品。 
                            </p>
                          </div>
                        </div>
                    </n-grid-item>
                    <n-grid-item :span="2">
                        <n-form-item label="商家名称过滤（可不填）">
                            <div v-bind="sc">
                              <n-input :value="i.exclude_seller_keywords" @update:value="l=>i.exclude_seller_keywords=l" type="textarea" class="w-full" placeholder="词A|词B" :autosize="{minRows:2,maxRows:5}" :maxlength="s(Ct)" show-count />
                              <div v-bind="nc" v-if="(la.length||ls)">
                                <div v-bind="ic" v-if="(la.length)">
                                  <template v-for="(l, a) in la" :key="&quot;es-&quot;+a">
                                    <div class="pipe-kw-pill pipe-kw-pill--warn">
                                      <span v-bind="oc">
                                        {{ l }}
                                      </span>
                                      <span v-bind="rc">
                                        <button type="button" class="pipe-kw-pill__del" title="删除" aria-label="删除该商家名片段" @click="u=>ml(&quot;exclude_seller_keywords&quot;,a)">
                                          <span class="pipe-kw-pill__del-icon" aria-hidden="true">
                                            ×
                                          </span>
                                        </button>
                                      </span>
                                    </div>

                                  </template>
                                </div>
                                <p v-bind="dc" v-if="!(la.length) &amp;&amp; (ls)">
                                   无法拆成有效词：请检查分隔符两侧是否有内容（支持 |、逗号、顿号、分号、换行）。 
                                </p>
                              </div>
                              <p v-bind="cc">
                                 多词用竖线、逗号、顿号、分号或
                                <strong>
                                  换行
                                </strong>
                                分隔（与「排除关键词」相同）；比对
                                <strong>
                                  卖家昵称或店铺名
                                </strong>
                                时忽略大小写、空格和全角半角。任一名称中出现任一段即
                                <strong>
                                  不提醒
                                </strong>
                                。 「全局配置」里的
                                <strong>
                                  商家黑名单
                                </strong>
                                默认也会参与过滤（名单里的昵称会与这里填的片段
                                <strong>
                                  叠加
                                </strong>
                                生效）。 
                                <n-tooltip trigger="hover" placement="top-start" :show-arrow="!0" :style="{maxWidth:&quot;min(92vw, 26rem)&quot;}" @update:show="Nn">
                                    <div v-bind="fc">
                                      <template v-if="(Ba.length)">
                                      <template v-for="(l, a) in Ba" :key="a">
                                        <div class="font-mono">
                                          {{ l }}
                                        </div>

                                      </template>
                                      </template>
                                      <span v-bind="vc" v-if="!(Ba.length)">
                                         暂无。请到「基础配置 → 商家黑名单」添加；若已添加仍为空，请确认已登录并稍后重试。 
                                      </span>
                                    </div>
<template #trigger>
                                    <span class="cursor-help underline decoration-dotted underline-offset-2 decoration-[var(--n-text-color-3)]">
                                       鼠标悬停查看当前黑名单 
                                    </span>
</template>
                                </n-tooltip>
                              </p>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                </n-grid>
                <n-grid cols="3" :x-gap="32" :y-gap="8" class="task-form-more-auto-row min-w-0">
                    <n-grid-item>
                        <n-form-item label="秒拍（选填）" :required="!!i.miaopai_enabled" :validation-status="Jl" :feedback="Vn">
                            <div v-bind="bc">
                              <n-switch :value="i.miaopai_enabled" @update:value="l=>i.miaopai_enabled=l" class="shrink-0 self-start" />
                              <div v-bind="hc" v-if="(i.miaopai_enabled)">
                                <n-select :key="`miaopai-acc-${ie||&quot;new&quot;}`" :value="i.miaopai_account_id" @update:value="l=>i.miaopai_account_id=l" class="w-full" :options="Hl" :render-label="Oa" :render-tag="ja" :status="Jl" placeholder="选择用于秒拍的账号" clearable filterable @clear="$a" />
                                <DingtalkRobotPickedList :model-value="i.miaopai_account_id?[i.miaopai_account_id]:[]" :options="Hl" @update:modelValue="Sn" />
                                <MiaopaiDeliverAddressField :account-id="i.miaopai_account_id" :deliver-id="i.miaopai_deliver_id" :deliver-label="i.miaopai_deliver_label" @update:deliverId="l=>i.miaopai_deliver_id=l" @update:deliverLabel="l=>i.miaopai_deliver_label=l" />
                              </div>
                              <div :key="1" class="text-xs leading-snug space-y-1 font-medium" :style="ee({color:s(x).errorColor})" v-if="(i.miaopai_enabled)">
                                <p class="m-0 opacity-95">
                                   温馨提示：请勿用于随意测试；若短时间内命中较多商品，可能连续触发大量下单尝试，请谨慎使用。 
                                </p>
                              </div>
                            </div>
                        </n-form-item>
                    </n-grid-item>
                    <n-grid-item class="min-w-0">
                        <div ref_key="taskFormGreetingSectionEl" ref="Dn" class="task-form-greeting-anchor w-full min-w-0 shrink-0">
                          <div class="task-form-more-section-title">
                            打招呼与私聊
                          </div>
                          <div v-bind="yc">
                            <div v-bind="wc">
                              <n-switch :value="i.greeting_enabled" class="shrink-0 self-start" @update:value="ci" />
                              <span :key="0" class="inline-flex items-center gap-1.5 text-xs shrink-0" :style="ee({color:s(x).successColor})" v-if="(i.greeting_enabled&amp;&amp;di)">
                                <span class="rounded-full shrink-0" :style="ee({width:&quot;10px&quot;,height:&quot;10px&quot;,backgroundColor:s(x).successColor})" title="WS 已连上；发测试会再建会话，失败可重试" />
                                 私聊就绪 
                              </span>
                            </div>
                            <div v-bind="xc" v-if="(i.greeting_enabled)">
                              <div v-bind="Sc">
                                <n-form-item label="私聊账号" label-placement="top" required :show-feedback="!1" class="m-0 w-full min-w-0">
                                    <div v-bind="Tc">
                                      <n-select :value="i.xianyu_account_id" @update:value="[l=>i.xianyu_account_id=l,fi]" :options="yn" :render-label="Oa" :render-tag="ja" placeholder="选择已登录账号，用于打招呼与私聊" filterable clearable class="w-full" />
                                    </div>
                                </n-form-item>
                                <n-form-item :key="0" label="发送方式" label-placement="top" class="m-0" v-if="(i.greeting_enabled&amp;&amp;String(i.xianyu_account_id||&quot;&quot;).trim())">
                                    <n-radio-group :value="i.greeting_delivery_mode" @update:value="l=>i.greeting_delivery_mode=l" size="small">
                                        <n-space vertical :size="8">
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
                                <p v-bind="Cc">
                                  <template v-if="(i.greeting_delivery_mode===&quot;auto&quot;)">
                                   上新后会自动发打招呼；钉钉里仍带「给商家发消息」链接，需要时可再点一次。 
                                  </template>
                                  <template v-if="!(i.greeting_delivery_mode===&quot;auto&quot;)">
                                   钉钉推送里会带「给商家发消息」链接，点一下可在闲鱼打开与该卖家的私聊。 
                                  </template>
                                   打招呼与测试使用上方所选「私聊账号」（须为已登录账号）。 
                                </p>
                                <n-form-item :key="1" label="打招呼内容" label-placement="top" required :show-feedback="!1" class="m-0 w-full min-w-0" v-if="(i.greeting_enabled)">
                                    <div v-bind="Ac">
                                      <n-button size="small" tertiary :disabled="!i.greeting_enabled" @click="os">
                                           选择打招呼内容 
                                      </n-button>
                                      <n-button size="small" secondary :disabled="!i.greeting_enabled" @click="os">
                                           编辑 
                                      </n-button>
                                      <n-tooltip placement="top-start" :show-arrow="!0">
                                          <div class="text-xs max-w-xs leading-relaxed">
                                             须已打开打招呼开关并至少选一条话术。使用上方所选「私聊账号」发测试。勾选几条就按顺序发几条，每条间隔约 100ms（含文字与图片话术）。 
                                          </div>
<template #trigger>
                                          <span v-bind="Ic">
                                            <n-button size="small" type="primary" :disabled="ui" @click="pi">
                                                 点击测试 
                                            </n-button>
                                          </span>
</template>
                                      </n-tooltip>
                                      <n-tooltip :key="0" trigger="hover" placement="top-start" :show-arrow="!0" v-if="(bl>0)">
                                          <div v-bind="Pc">
                                            <template v-for="(l, a) in oi" :key="&quot;gt-&quot;+a">
                                              <div>
                                                {{ l }}
                                              </div>

                                            </template>
                                          </div>
<template #trigger>
                                          <span v-bind="Mc">
                                            {{ " 已选 "+T(bl)+" 条 " }}
                                          </span>
</template>
                                      </n-tooltip>
                                      <span v-bind="Nc" v-if="!(bl>0)">
                                        尚未选择
                                      </span>
                                    </div>
                                </n-form-item>
                              </div>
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
            <n-button @click="l=>O=!1">
                取消
            </n-button>
            <n-button type="primary" @click="Di">
                保存
            </n-button>
        </n-space>
</template>
    </n-modal>
    <n-modal :show="kt" @update:show="l=>kt=l" preset="card" title="批量设置词段价格" :bordered="!1" :segmented="{content:!0,footer:&quot;soft&quot;}" :style="{width:&quot;min(440px, 94vw)&quot;}">
        <div v-bind="Ec">
          <p class="text-xs opacity-70 m-0 leading-relaxed">
             勾选要修改的词段，填写最低价或最高价（可只填一侧），确定后写入。未填的那一侧保持各词段当前输入框里的值。 
          </p>
          <n-space size="small" wrap>
              <n-button size="tiny" tertiary @click="Ri">
                  全选
              </n-button>
              <n-button size="tiny" tertiary :disabled="!ye.length" @click="Fi">
                   取消勾选 
              </n-button>
          </n-space>
          <n-scrollbar :style="{&quot;max-height&quot;:&quot;min(36vh, 260px)&quot;}">
              <div v-bind="Lc">
                <template v-for="(l, a) in Ae" :key="&quot;msbatch-&quot;+a+&quot;-&quot;+s(Oe)(l)">
                  <n-checkbox :checked="ye.includes(a)" @update:checked="u=>Li(a,!!u)">
                      <span v-bind="Rc">
                        {{ l }}
                      </span>
                  </n-checkbox>

                </template>
              </div>
          </n-scrollbar>
          <n-grid cols="2" :x-gap="16" :y-gap="0">
              <n-grid-item>
                  <n-form-item label="最低价（元）" label-placement="top" :show-feedback="!1">
                      <n-input size="small" :value="$t" placeholder="选填" :input-props="{inputmode:&quot;decimal&quot;,autocomplete:&quot;off&quot;,spellcheck:!1}" @update:value="Oi" />
                  </n-form-item>
              </n-grid-item>
              <n-grid-item>
                  <n-form-item label="最高价（元）" label-placement="top" :show-feedback="!1">
                      <n-input size="small" :value="Ut" placeholder="选填" :input-props="{inputmode:&quot;decimal&quot;,autocomplete:&quot;off&quot;,spellcheck:!1}" @update:value="ji" />
                  </n-form-item>
              </n-grid-item>
          </n-grid>
        </div>
<template #footer>
        <n-space justify="end">
            <n-button @click="l=>kt=!1">
                取消
            </n-button>
            <n-button type="primary" @click="$i">
                确定
            </n-button>
        </n-space>
</template>
    </n-modal>
    <SxjkGreetingPickerModal :show="ra" @update:show="l=>ra=l" :initial-checked-ids="i.greeting_template_ids" save-hint="保存监听任务后，勾选结果会写入本任务。" :upload-account-id="String(i.xianyu_account_id||&quot;&quot;).trim()" @confirmed="ii" @catalogUpdated="l=>{Gt=l}" />
    <n-modal :show="kl" @update:show="l=>kl=l" preset="card" title="AI 生成包含关键词" :bordered="!1" :segmented="{content:!0,footer:&quot;soft&quot;}" :style="{width:&quot;min(520px, 94vw)&quot;}">
        <n-spin :show="Bt">
            <div v-bind="Fc">
              <p class="text-xs opacity-70 m-0 leading-snug">
                 搜索词只负责先拉商品。下面每段会进「包含的关键词」：标题里
                <strong>
                  出现任意一段
                </strong>
                即符合（多段是「或」；匹配时
                <strong>
                  忽略大小写与空格
                </strong>
                ）。建议优先勾选
                <strong>
                  短、准、彼此少重复
                </strong>
                的段，必要时俗称多留几种即可，不必全选长列表。 
              </p>
              <n-form-item label="搜索关键词（可修改）" label-placement="top" :show-feedback="!1">
                  <n-input :value="oa" @update:value="l=>oa=l" placeholder="例如：Pocket 3" />
              </n-form-item>
              <n-form-item label="生成倾向（提示词）" label-placement="top" :show-feedback="!1">
                  <n-select :value="na" @update:value="l=>na=l" :options="ei" class="w-full" />
              </n-form-item>
              <n-form-item label="补充说明（可选）" label-placement="top" :show-feedback="!1">
                  <n-input :value="ia" @update:value="l=>ia=l" type="textarea" placeholder="例如：只要国行；不要配件；希望俗称少而精" :autosize="{minRows:2,maxRows:4}" />
              </n-form-item>
              <n-space>
                  <n-button type="primary" :loading="Bt" @click="ti">
                      生成
                  </n-button>
                  <n-button tertiary :disabled="!Je.length" @click="li">
                      全选
                  </n-button>
                  <n-button tertiary :disabled="!Je.length" @click="ai">
                      清空勾选
                  </n-button>
              </n-space>
              <template v-if="(Je.length)">
              <p class="text-xs font-medium m-0 mb-1">
                候选词（可多选）
              </p>
              <n-checkbox-group :value="et" @update:value="l=>et=l" class="grid grid-cols-2 gap-x-4 gap-y-1 max-h-[min(260px,45vh)] overflow-y-auto">
                  <template v-for="l in Je" :key="l">
                    <n-checkbox :value="l" :label="l" class="min-w-0 break-words" />

                  </template>
              </n-checkbox-group>
              </template>
            </div>
        </n-spin>
<template #footer>
        <n-space justify="end">
            <n-button @click="l=>kl=!1">
                关闭
            </n-button>
            <n-button type="primary" :disabled="!et.length" @click="ni">
                 填入包含的关键词 
            </n-button>
        </n-space>
</template>
    </n-modal>
    <n-modal :show="Dt" @update:show="l=>Dt=l" preset="card" :title="bt===&quot;exclude_keywords&quot;?&quot;从全局排除词库添加&quot;:&quot;从全局包含词库添加&quot;" :bordered="!1" :segmented="{content:!0,footer:&quot;soft&quot;}" :style="{width:&quot;min(480px, 92vw)&quot;}">
        <p class="text-xs opacity-70 mt-0 mb-2">
           勾选要追加的词（已出现在本任务中的不会出现）。保存任务后生效。 
        </p>
        <n-checkbox-group :value="gl" @update:value="l=>gl=l" class="flex flex-col gap-1">
            <template v-for="l in aa" :key="l">
              <n-checkbox :value="l" :label="l" />

            </template>
        </n-checkbox-group>
<template #footer>
        <n-space justify="end">
            <n-button @click="l=>Dt=!1">
                取消
            </n-button>
            <n-button type="primary" @click="Zn">
                追加到本任务
            </n-button>
        </n-space>
</template>
    </n-modal>
  </div>
</div>
</template>

<style>
.home-container{display:flex;flex-direction:column;gap:8px;width:100%;min-width:0;box-sizing:border-box}.notification-card{border:none}.task-page-card.n-card>:deep(.n-card-content){min-height:0;display:flex;flex-direction:column;overflow:hidden}.task-page-card :deep(.n-card-header){flex-shrink:0;align-items:stretch}.task-page-card :deep(.n-card-header__main){flex:1 1 auto;min-width:0;width:100%;max-width:100%}.tasks-page-header{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0}.tasks-page-header__toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;width:100%;min-width:0}.tasks-header-actions{margin-left:auto}.add-task-form :deep(.n-form-item-blank){width:100%;max-width:100%}.add-task-form .pipe-kw-form-item{--n-label-text-align: flex-start}.add-task-form .pipe-kw-form-item :deep(.n-form-item-label){width:100%;max-width:100%;box-sizing:border-box;align-self:stretch}.add-task-form .pipe-kw-form-item :deep(.n-form-item-label .n-form-item-label__text){flex:1;min-width:0;width:100%;max-width:100%;box-sizing:border-box}.add-task-form .pipe-kw-label-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:28px;box-sizing:border-box}.add-task-form .pipe-kw-label-bar__title{flex:1;min-width:0;font-size:15px;font-weight:600;line-height:1.5;word-break:break-word}.add-task-form .pipe-kw-label-bar__actions{display:flex;flex-wrap:wrap;gap:6px;flex-shrink:0;align-items:center;justify-content:flex-end;max-width:100%}.add-task-form .pipe-kw-hint-em{color:var(--n-color-error);font-weight:500}.task-form-dingtalk-anchor{scroll-margin-top:12px}.task-form-more-pane{width:100%;min-width:0}.task-form-more-auto-row{width:100%;align-items:start}.task-form-more-auto-row :deep(.n-grid-item){box-sizing:border-box;padding-left:16px;padding-right:16px}.task-form-more-auto-row :deep(.n-grid-item:first-child){padding-left:0}.task-form-more-auto-row :deep(.n-grid-item:last-child){padding-right:0}.task-form-more-auto-row :deep(.n-grid-item + .n-grid-item){border-left:1px solid var(--n-border-color)}.task-form-more-section-title{font-size:13px;font-weight:600;margin-bottom:8px;color:var(--n-text-color)}.task-form-greeting-fields{min-height:min-content}.task-form-more-before-greeting{margin-top:12px;margin-bottom:8px}.task-form-greeting-anchor{scroll-margin-top:12px}.add-task-form :deep(.quick-filter-checkbox-group.n-checkbox-group){width:100%}.quick-filter-grid{display:flex;flex-wrap:nowrap;align-items:center;gap:4px 10px;width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:thin}.quick-filter-grid :deep(.n-checkbox){flex-shrink:0}.quick-filter-warn-text--danger{display:inline-block}@keyframes sxjkQuickFilterWarnShake{0%,to{transform:translate(0)}25%{transform:translate(-4px)}50%{transform:translate(4px)}75%{transform:translate(-3px)}}.animate-quick-filter-warn-shake{animation:sxjkQuickFilterWarnShake .42s ease-in-out infinite}.task-edit-modal :deep(.n-card){max-height:min(78vh,860px);display:flex;flex-direction:column;overflow:hidden}.task-edit-modal :deep(.n-card-header){flex-shrink:0}.task-edit-modal :deep(.n-card__content){flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}.task-edit-modal :deep(.n-scrollbar-container){overflow:hidden!important}.task-edit-form{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden}.task-edit-form-nav{flex-shrink:0;margin-bottom:4px}.task-edit-form-nav-tabs :deep(.n-tabs){--n-tab-gap: 28px}.task-edit-form-nav-tabs :deep(.n-tabs-nav){background:transparent;padding:0}.task-edit-form-nav-tabs :deep(.n-tabs-tab){padding:8px 2px 10px;font-size:14px;font-weight:500}.task-edit-form-nav-tabs :deep(.n-tabs-tab.n-tabs-tab--active){font-weight:600}.task-edit-form-nav-tabs :deep(.n-tabs-pane-wrapper){display:none}.task-edit-form-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-right:2px;padding-top:8px}.task-edit-form-pane{min-width:0}.task-card-grid{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))}.task-list-view-card{box-sizing:border-box}.task-list-view-card--compact{height:auto;max-height:none;cursor:pointer;transform:translateY(0);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}.task-list-view-card--compact:hover{transform:translateY(-2px);border-color:var(--sxjk-card-accent-border, var(--theme-primary-color-15));box-shadow:0 6px 16px -8px #0000001f}.task-list-card__avatar :deep(.n-avatar){line-height:1}.task-list-card__avatar :deep(.n-avatar__text){display:flex;align-items:center;justify-content:center;width:100%;height:100%;line-height:1}.task-list-card__body--compact{gap:6px}.task-list-card__key-summary{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.task-list-card__check-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 6px;padding:4px 8px;border:1px dashed var(--sxjk-panel-border-dashed, var(--n-border-color));border-radius:6px;background:var(--sxjk-panel-surface, transparent);box-sizing:border-box}.task-list-card__check-meta-value{color:var(--n-text-color-2)}.task-detail-drawer :deep(.n-drawer-header){border-bottom:1px solid var(--sxjk-panel-border, var(--n-border-color))}.task-drawer-header__title{color:var(--n-text-color-1)}.task-drawer-header__status{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 8px;border-radius:4px}.task-detail-drawer .task-drawer-header__status.sxjk-status-pill--run{background:var(--sxjk-status-run-bg)!important;border:1px solid var(--sxjk-status-run-border)!important;color:#19be6bfa!important}.task-detail-drawer .task-drawer-header__status.sxjk-status-pill--pause{background:var(--sxjk-status-pause-bg)!important;border:1px solid var(--sxjk-status-pause-border)!important;color:var(--n-text-color-2)!important}.task-list-card__field-label{font-size:11px;line-height:1.35;color:var(--n-text-color-3);margin-bottom:4px}.task-list-card__check-meta .task-list-card__field-label{margin-bottom:0}.task-list-card__foot-meta{display:flex;flex-direction:column;gap:10px;margin-top:6px;padding-top:10px;border-top:1px solid var(--sxjk-panel-border, var(--n-border-color))}.task-list-card__foot-label{font-size:11px;line-height:1.4;color:var(--n-text-color-3)}.task-list-card__foot-value{font-size:12px;line-height:1.45;color:var(--n-text-color-2)}.task-list-card__pipe-label{font-size:11px;line-height:1.35;color:var(--n-text-color-3);margin-bottom:4px}.task-list-card__pipe-empty{font-size:12px;color:var(--n-text-color-3)}.task-list-card__summary{font-size:13px;line-height:1.5;color:var(--n-text-color-1);font-weight:500}.task-list-card__interval{font-size:13px;line-height:1.45;color:var(--n-text-color-2)}.task-list-view-card :deep(.n-card-header){flex-shrink:0;padding-bottom:8px}.task-list-card-banner{box-sizing:border-box;border:1px solid var(--sxjk-panel-border, var(--n-border-color));border-radius:8px;background:transparent;box-shadow:0 2px 8px -2px #0000000a;transition:all .3s ease}.task-list-view-card .sxjk-status-pill--run{background:var(--sxjk-status-run-bg)!important;border:1px solid var(--sxjk-status-run-border)!important;color:#19be6bfa!important;padding:2px 8px;border-radius:4px;font-weight:500}.task-list-view-card .sxjk-status-pill--pause{background:var(--sxjk-status-pause-bg)!important;border:1px solid var(--sxjk-status-pause-border)!important;color:var(--n-text-color-2)!important;padding:2px 8px;border-radius:4px;font-weight:500}.task-list-view-card .sxjk-status-pill--run .sxjk-status-dot{background:#19be6b;animation:sxjkStatusDotPulse 1.8s cubic-bezier(.4,0,.6,1) infinite}@keyframes sxjkStatusDotPulse{0%{transform:scale(.92);box-shadow:0 0 #19be6b8c;opacity:.9}70%{transform:scale(1.1);box-shadow:0 0 0 6px #19be6b00;opacity:1}to{transform:scale(.92);box-shadow:0 0 #19be6b00;opacity:.9}}.task-list-card__switches-panel{background:var(--n-card-color);border:1px solid var(--sxjk-panel-border, var(--n-border-color));border-radius:6px;padding:6px 4px;display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box}.task-listen-block{min-width:0;display:flex;flex-direction:column;align-items:center}.task-list-card__switches-panel .task-listen-block{width:100%}.task-listen-block--table{width:auto;flex:0 0 auto}.task-list-card__switch-cap,.task-listen-switch-label{display:block;width:100%;max-width:100%;text-align:center;font-size:11px;line-height:1.35;color:var(--n-text-color-2)}.task-listen-block :deep(.n-switch){flex-shrink:0}.task-data-table :deep(.n-data-table-td){vertical-align:top}.task-data-table :deep(.n-data-table-td .task-listen-switches),.task-data-table :deep(.n-data-table-td .task-monitor-cell),.task-data-table :deep(.n-data-table-td .task-table-listen-accts){max-width:100%}.task-list-card__config-panel{background:var(--sxjk-panel-surface, transparent);border:1px dashed var(--sxjk-panel-border-dashed, var(--n-border-color));border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box}.task-list-card__rules-panel{background:var(--sxjk-panel-surface, transparent);border:1px solid var(--sxjk-panel-border, var(--n-border-color));border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box}.task-detail-drawer .task-list-card__switches-panel,.task-detail-drawer .task-list-card__config-panel,.task-detail-drawer .task-list-card__rules-panel{background:var(--sxjk-panel-surface, transparent)}.task-detail-drawer .task-list-card__body{gap:22px;padding-bottom:4px}.task-detail-drawer .task-list-card__config-panel{gap:18px;padding:14px 14px 16px}.task-detail-drawer .task-list-card__rules-panel{gap:16px;padding:14px 14px 16px}.task-detail-drawer .task-list-card__pipe-group{display:flex;flex-direction:column;gap:6px}.task-detail-drawer .task-list-card__pipe-group+.task-list-card__pipe-group{padding-top:14px;margin-top:2px;border-top:1px solid var(--sxjk-panel-border, var(--n-border-color))}.task-detail-drawer .task-list-card__monitor-wrap{margin-top:10px}.task-detail-drawer .task-list-card__accounts{gap:12px;margin-top:4px}.task-detail-drawer .task-list-card__acct--rich{margin-top:2px}.task-detail-drawer .task-list-card__price-time{padding-top:4px}.task-detail-drawer .task-list-card__foot-meta{gap:12px;margin-top:0;padding-top:0;border-top:none}.task-detail-drawer .task-list-card__foot-row{gap:8px 12px}.task-list-view-card :deep(.n-card__content-scrollbar){flex:1 1 0%;min-width:0;min-height:0}.task-list-view-card :deep(.n-card__footer){flex-shrink:0;padding-top:6px;padding-bottom:6px}.task-list-card__body{display:flex;flex-direction:column;gap:16px}.task-edit-modal :deep(.n-card__footer){flex-shrink:0}.pipe-kw-pill{display:inline-flex;align-items:stretch;vertical-align:top;max-width:min(280px,100%);min-height:24px;line-height:22px;font-size:12px;border-radius:4px;padding:0 0 0 8px;box-sizing:border-box;overflow:hidden;border:1px solid transparent;transition:max-width .22s ease,padding .22s ease,border-color .15s ease}.pipe-kw-pill--info{background:#e8f3ff;color:#000000d9;border-color:#b9dafc}.pipe-kw-pill--warn{background:#fff1e8;color:#000000d9;border-color:#ffd7bf}.pipe-kw-pill__text{flex:1 1 auto;min-width:0;align-self:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:4px}.pipe-kw-pill__del-slot{flex:0 0 0;width:0;overflow:hidden;opacity:0;display:flex;align-items:center;justify-content:center;transition:width .22s ease,opacity .18s ease,flex-basis .22s ease}.pipe-kw-pill:hover,.pipe-kw-pill:focus-within{max-width:min(340px,100%);padding-right:2px}.pipe-kw-pill:hover .pipe-kw-pill__del-slot,.pipe-kw-pill:focus-within .pipe-kw-pill__del-slot{flex:0 0 24px;width:24px;opacity:1}.pipe-kw-pill__del{display:flex;align-items:center;justify-content:center;width:22px;height:22px;margin:0 2px 0 0;padding:0;border:none;border-radius:999px;cursor:pointer;color:#00000061;background:transparent;line-height:1;transition:color .15s ease,transform .12s ease}.pipe-kw-pill__del:hover{color:#d03050f2;background:transparent;transform:scale(1.06)}.pipe-kw-pill__del-icon{font-size:16px;font-weight:600;position:relative;top:-.5px}.sxjk-status-pill{display:inline-flex;align-items:center;justify-content:center;flex-direction:row;gap:6px;border-radius:999px;position:relative;user-select:none;font-size:12px;font-weight:600;line-height:1;white-space:nowrap;border:none!important;outline:none!important;background:transparent!important;box-shadow:none!important}.sxjk-status-pill--run{color:#19be6bfa;background:transparent!important;border-color:transparent!important;box-shadow:none!important}.sxjk-status-pill--pause{color:var(--n-text-color-2);background:transparent!important;border-color:transparent!important;box-shadow:none!important}.sxjk-status-pill--pause .sxjk-status-label{color:inherit}.sxjk-status-pill--schedule-outside{color:var(--n-warning-color);background:transparent!important}.sxjk-status-pill--schedule-outside .sxjk-status-dot{background:var(--n-warning-color);animation:none}.sxjk-status-dot{width:8px;height:8px;border-radius:50%;background:#19be6bf2;flex-shrink:0}.sxjk-status-label{line-height:1;display:inline-block;text-align:center;white-space:nowrap}.sxjk-status-dot{display:inline-block;margin:0;white-space:nowrap}.sxjk-status-pill--pause .sxjk-status-dot{background:#94a3b8e6}.sxjk-status-pill--run .sxjk-status-dot{animation:sxjkStatusDotPulse 1.3s ease-in-out infinite}@keyframes sxjkStatusPillRunPulse{0%,to{transform:scale(1)}50%{transform:scale(1.06)}}@keyframes sxjkStatusDotPulse{0%,to{transform:scale(.92);opacity:.85}50%{transform:scale(1.22);opacity:1}}@media (prefers-reduced-motion: reduce){.sxjk-status-pill--run .sxjk-status-dot{animation:sxjkStatusDotPulseReduced 2s ease-in-out infinite;box-shadow:none!important}}@keyframes sxjkStatusDotPulseReduced{0%{transform:scale(.93);opacity:.8}50%{transform:scale(1.18);opacity:1}to{transform:scale(.93);opacity:.8}}.poll-interval-below-hint{color:var(--n-warning-color);padding:2px 0 0}
</style>
