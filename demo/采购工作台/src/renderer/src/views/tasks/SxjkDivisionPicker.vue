<script setup>
import { computed as h, createBlock as D, createElementBlock as p, createElementVNode as n, createVNode as r, h as b, normalizeClass as it, normalizeStyle as ee, ref as k, toDisplayString as T, unref as s, watch as ae, withCtx as o, withModifiers as Pt, Fragment as B, renderList as J, createTextVNode as _, createCommentVNode as I } from 'vue'
import { NButton, NCheckbox, NModal, NRadio, NRadioGroup, NScrollbar, useMessage as rn, useThemeVars as cn } from 'naive-ui'
import { buildDivisionIndex as un, collectAreaChildren as ko, findAreaNode as bo, normalizeAreaTokens as Et, parseAreaSelection as go, resolveAreaKeys as _o, resolveAreaLabel as dn, MAX_AREA_TOKENS as js } from '@/utils/limit.js'

defineOptions({ name: 'SxjkDivisionPicker' })

const props = defineProps({modelValue:{type:Array,default:()=>[]},options:{type:Array,default:()=>[]},disabled:{type:Boolean,default:!1}})
const emit = defineEmits(["update:modelValue"])
const Ir={class:"sxjk-division-picker__main"},Mr={class:"sxjk-division-picker__title"},Pr={class:"sxjk-division-picker__sub"},Nr={class:"sxjk-division-modal__panels"},Er={class:"sxjk-division-panel sxjk-division-panel--left"},Lr={class:"sxjk-division-panel__radio-label"},Rr={key:1,class:"sxjk-division-panel__radio-row sxjk-division-panel__radio-row--wide"},Fr={class:"sxjk-division-panel__radio-label"},Or={class:"sxjk-division-panel sxjk-division-panel--city"},jr={key:0,class:"sxjk-division-panel__empty"},zr={key:1,class:"sxjk-division-panel__empty is-highlight"},$r={class:"sxjk-division-panel__radio-label"},Ur={key:1,class:"sxjk-division-panel__radio-row sxjk-division-panel__radio-row--wide"},Dr={class:"sxjk-division-panel__radio-label"},Br={class:"sxjk-division-panel sxjk-division-panel--areas"},Gr={key:0,class:"sxjk-division-panel__empty"},Kr={key:1,class:"sxjk-division-panel__empty is-highlight"},Vr={key:2,class:"sxjk-division-panel__empty"},Wr={key:3,class:"sxjk-division-panel__empty is-highlight"},Hr={key:4,class:"sxjk-division-panel__empty"},qr={key:5,class:"sxjk-division-panel__areas"},Yr=["onClick"],Xr={class:"sxjk-division-modal__footer"}

const y = props;
const f = emit;
const S=y,C=f,N=rn(),x=cn(),E=k(!1),j=k(null),z=k(null),$=k(null),G=k([]),Y=h(()=>un(S.options)),Me=h(()=>(S.options||[]).map(R=>({id:parseInt(String(R.value),10),label:String(R.label||"")})).filter(R=>Number.isFinite(R.id))),te=h(()=>bo(S.options,j.value)),H=h(()=>Y.value?.provToData?.get(j.value)?.pKeyLabel||(te.value?`全省·${te.value.label}`:"")),ue=h(()=>ko(te.value)),Pe=h(()=>ue.value.find(R=>R.id===z.value)||null),Ne=h(()=>Pe.value?.cityAllLabel||""),Ee=h(()=>Pe.value?.areas||[]),pe=h(()=>{const R=Et(S.modelValue);return R.length?dn(S.options,R,Y.value):""}),Lt=h(()=>Et(S.modelValue).length>0),Ke=h(()=>pe.value?pe.value:"选择省市区"),Le=h(()=>pe.value?"点击修改地区":"不选则默认全国"),ot=h(()=>$.value==="province"?"确定（全省）":$.value==="city"?"确定（全市）":$.value==="areas"?`确定（${G.value.length}个区县）`:"确定"),Ve=h(()=>$.value==="province"&&j.value!=null?"province-wide":j.value),Rt=h(()=>$.value==="city"&&z.value!=null?"city-wide":z.value);function rt(R){if(R==="province-wide"){Ft();return}ut(R)}function We(R){if(R==="city-wide"){qe();return}de(R)}function ke(R){const g=Y.value;if(!g){j.value=null,z.value=null,$.value=null,G.value=[];return}const w=go(R,g);j.value=w.provId,z.value=w.cityId,$.value=w.scope,G.value=w.areaIds?[...w.areaIds]:[]}function He(){S.disabled||(ke(S.modelValue),E.value=!0)}function Re(){E.value=!1}function ut(R){j.value!==R&&(j.value=R,$.value=null,z.value=null,G.value=[])}function Ft(){j.value!=null&&(z.value=null,G.value=[],$.value="province")}function de(R){z.value!==R&&(z.value=R,G.value=[]),$.value="areas"}function qe(){z.value!=null&&(G.value=[],$.value="city")}function Ye(R){$.value="areas";const g=[...G.value],w=g.indexOf(R);if(w>=0)g.splice(w,1);else{if(g.length>=js){N.warning(`最多选择 ${js} 个区县`);return}g.push(R)}G.value=g}function Xe(){return Et(_o({scope:$.value,provId:j.value,cityId:z.value,areaIds:G.value},Y.value))}function Qe(){if(j.value==null){N.warning("请先选择省份");return}if($.value==="province"){C("update:modelValue",Xe()),Re();return}if(z.value==null){N.warning("请选择城市或全省");return}if($.value==="city"){C("update:modelValue",Xe()),Re();return}if($.value==="areas"&&G.value.length>0){C("update:modelValue",Xe()),Re();return}N.warning("请选择全市，或至少一个区县")}function be(){j.value=null,z.value=null,$.value=null,G.value=[]}function je(){S.disabled||C("update:modelValue",[])}
</script>

<template>
<div :class="it([&quot;sxjk-division-picker&quot;,{&quot;is-disabled&quot;:y.disabled}])">
  <div class="sxjk-division-picker__row" @click="He">
    <div v-bind="Ir">
      <div v-bind="Mr">
        {{ Ke }}
      </div>
      <div v-bind="Pr">
        {{ Le }}
      </div>
    </div>
    <n-button :key="0" quaternary circle size="small" class="sxjk-division-picker__clear" title="清除地区" @click="Pt(je,[&quot;stop&quot;])" v-if="(Lt&amp;&amp;!y.disabled)">
         × 
    </n-button>
    <span class="sxjk-division-picker__arrow" aria-hidden="true">
      ›
    </span>
  </div>
  <n-modal :show="E" @update:show="w=>E=w" preset="card" title="选择地区" class="sxjk-division-modal" :style="{width:&quot;min(920px, 96vw)&quot;}" :mask-closable="!0" :auto-focus="!1">
      <p class="sxjk-division-modal__tip">
         左选省、中选市、右选区县；省、市各只能选一个，区县可多选但须同一城市。 
      </p>
      <div v-bind="Nr">
        <div v-bind="Er">
          <div class="sxjk-division-panel__head">
            省份
          </div>
          <n-radio-group class="sxjk-division-panel__radio-group" :value="Ve" @update:value="rt">
              <n-scrollbar class="sxjk-division-panel__scroll" trigger="none">
                  <template v-for="w in Me" :key="w.id">
                    <label class="sxjk-division-panel__radio-row">
                      <n-radio :value="w.id" />
                      <span v-bind="Lr">
                        {{ w.label }}
                      </span>
                    </label>

                  </template>
              </n-scrollbar>
              <div :key="0" class="sxjk-division-panel__wide-hint" :style="ee({color:s(x).primaryColor})" v-if="(j!=null&amp;&amp;H)">
                 全省请勾选这里 
              </div>
              <label v-bind="Rr" v-if="(j!=null&amp;&amp;H)">
                <n-radio value="province-wide" />
                <span v-bind="Fr">
                  {{ H }}
                </span>
              </label>
          </n-radio-group>
        </div>
        <div v-bind="Or">
          <div class="sxjk-division-panel__head">
            城市
          </div>
          <div v-bind="jr" v-if="(j==null)">
            请先选择左侧省份
          </div>
          <div v-bind="zr" v-if="!(j==null) &amp;&amp; ($===&quot;province&quot;)">
            {{ " 已选："+T(H) }}
          </div>
          <n-radio-group :key="2" class="sxjk-division-panel__radio-group" :value="Rt" @update:value="We" v-if="!(j==null) &amp;&amp; !($===&quot;province&quot;)">
              <n-scrollbar class="sxjk-division-panel__scroll" trigger="none">
                  <template v-for="w in ue" :key="w.id">
                    <label class="sxjk-division-panel__radio-row">
                      <n-radio :value="w.id" />
                      <span v-bind="$r">
                        {{ w.label }}
                      </span>
                    </label>

                  </template>
              </n-scrollbar>
              <div :key="0" class="sxjk-division-panel__wide-hint" :style="ee({color:s(x).primaryColor})" v-if="(z!=null&amp;&amp;Ne)">
                 全城市勾选这里 
              </div>
              <label v-bind="Ur" v-if="(z!=null&amp;&amp;Ne)">
                <n-radio value="city-wide" />
                <span v-bind="Dr">
                  {{ Ne }}
                </span>
              </label>
          </n-radio-group>
        </div>
        <div v-bind="Br">
          <div class="sxjk-division-panel__head">
            区县
          </div>
          <n-scrollbar class="sxjk-division-panel__scroll" trigger="none">
              <div v-bind="Gr" v-if="(j==null)">
                请先选择省份
              </div>
              <div v-bind="Kr" v-if="!(j==null) &amp;&amp; ($===&quot;province&quot;)">
                 全省范围，无需选区县 
              </div>
              <div v-bind="Vr" v-if="!(j==null) &amp;&amp; !($===&quot;province&quot;) &amp;&amp; (z==null)">
                请先选择中间城市
              </div>
              <div v-bind="Wr" v-if="!(j==null) &amp;&amp; !($===&quot;province&quot;) &amp;&amp; !(z==null) &amp;&amp; ($===&quot;city&quot;)">
                {{ " 已选："+T(Ne) }}
              </div>
              <div v-bind="qr" v-if="!(j==null) &amp;&amp; !($===&quot;province&quot;) &amp;&amp; !(z==null) &amp;&amp; !($===&quot;city&quot;) &amp;&amp; (Ee.length)">
                <div class="sxjk-division-panel__areas-title">
                  可多选
                </div>
                <template v-for="w in Ee" :key="w.id">
                  <div :class="it([&quot;sxjk-division-panel__check-row&quot;,{&quot;is-checked&quot;:G.includes(w.id)}])" @click="X=>Ye(w.id)">
                    <n-checkbox :checked="G.includes(w.id)" @update:checked="()=>Ye(w.id)" @click="Pt(()=>{},[&quot;stop&quot;])" />
                    <span>
                      {{ w.label }}
                    </span>
                  </div>

                </template>
              </div>
              <div v-bind="Hr" v-if="!(j==null) &amp;&amp; !($===&quot;province&quot;) &amp;&amp; !(z==null) &amp;&amp; !($===&quot;city&quot;) &amp;&amp; !(Ee.length)">
                该城市暂无区县，请选全市
              </div>
          </n-scrollbar>
        </div>
      </div>
<template #footer>
      <div v-bind="Xr">
        <n-button :key="0" quaternary @click="be" v-if="(j!=null)">
            清除选择
        </n-button>
        <div class="sxjk-division-modal__footer-spacer" />
        <n-button @click="Re">
            取消
        </n-button>
        <n-button type="primary" @click="Qe">
            {{ T(ot) }}
        </n-button>
      </div>
</template>
  </n-modal>
</div>
</template>

<style scoped>
.sxjk-division-picker.is-disabled{opacity:.55;pointer-events:none}.sxjk-division-picker__row{display:flex;align-items:center;gap:8px;width:100%;min-height:40px;padding:8px 12px;border:1px solid var(--n-border-color);border-radius:6px;background:var(--n-color);cursor:pointer;box-sizing:border-box;transition:border-color .15s ease}.sxjk-division-picker__row:hover{border-color:var(--n-primary-color-hover)}.sxjk-division-picker__main{flex:1;min-width:0}.sxjk-division-picker__title{font-size:14px;font-weight:500;line-height:1.35;color:var(--n-text-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sxjk-division-picker__sub{margin-top:2px;font-size:12px;line-height:1.35;color:var(--n-text-color-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sxjk-division-picker__clear{flex-shrink:0;font-size:16px;line-height:1}.sxjk-division-picker__arrow{flex-shrink:0;font-size:18px;line-height:1;color:var(--n-text-color-3);user-select:none}.sxjk-division-modal__tip{margin:0 0 12px;font-size:12px;line-height:1.5;color:var(--n-text-color-3)}.sxjk-division-modal__panels{display:flex;gap:0;height:min(56vh,420px);min-height:280px;border:1px solid var(--n-border-color);border-radius:8px;overflow:hidden}.sxjk-division-panel{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--n-color)}.sxjk-division-panel--left{flex:0 0 28%;max-width:200px;border-right:1px solid var(--n-border-color);background:var(--n-action-color)}.sxjk-division-panel--city{flex:0 0 32%;max-width:240px;border-right:1px solid var(--n-border-color)}.sxjk-division-panel--areas{flex:1;min-width:0}.sxjk-division-panel__head{flex-shrink:0;padding:10px 12px;font-size:12px;font-weight:600;color:var(--n-text-color-3);border-bottom:1px solid var(--n-border-color);background:var(--n-color)}.sxjk-division-panel__scroll{flex:1;min-height:0}.sxjk-division-panel__scroll .n-scrollbar-content{padding:4px 0}.sxjk-division-panel__radio-group{display:flex;flex-direction:column;flex:1;min-height:0}.sxjk-division-panel--city .sxjk-division-panel__radio-row:has(.n-radio--checked){box-shadow:inset 3px 0 0 var(--n-primary-color)}.sxjk-division-panel__radio-row{display:flex;align-items:center;gap:8px;padding:8px 14px;cursor:pointer;box-sizing:border-box;transition:background-color .12s ease}.sxjk-division-panel__radio-row:hover{background:var(--n-color-hover)}.sxjk-division-panel__radio-row:has(.n-radio--checked){background:color-mix(in srgb,var(--n-primary-color) 6%,var(--n-color))}.sxjk-division-panel--left .sxjk-division-panel__radio-row:has(.n-radio--checked){box-shadow:inset 3px 0 0 var(--n-primary-color)}.sxjk-division-panel__radio-row--wide{flex-shrink:0;background:var(--n-color)}.sxjk-division-panel__wide-hint{flex-shrink:0;padding:8px 14px 0;font-size:12px;font-weight:500;line-height:1.35;border-top:1px dashed var(--n-border-color);background:var(--n-color)}.sxjk-division-panel__radio-row--wide:has(.n-radio--checked){background:color-mix(in srgb,var(--n-primary-color) 8%,var(--n-color))}.sxjk-division-panel__radio-label{flex:1;min-width:0;font-size:14px;line-height:1.35;color:var(--n-text-color);user-select:none}.sxjk-division-panel__radio-row:has(.n-radio--checked) .sxjk-division-panel__radio-label{color:var(--n-primary-color);font-weight:500}.sxjk-division-panel__empty{padding:24px 16px;font-size:13px;color:var(--n-text-color-3);text-align:center;line-height:1.5}.sxjk-division-panel__empty.is-highlight{color:var(--n-primary-color);font-weight:500}.sxjk-division-panel__areas{padding-top:4px}.sxjk-division-panel__areas-title{padding:4px 14px 8px;font-size:12px;color:var(--n-text-color-3)}.sxjk-division-panel__check-row{display:flex;align-items:center;gap:8px;padding:8px 14px;font-size:14px;cursor:pointer;transition:background-color .12s ease}.sxjk-division-panel__check-row:hover{background:var(--n-color-hover)}.sxjk-division-panel__check-row.is-checked{background:color-mix(in srgb,var(--n-primary-color) 6%,var(--n-color))}.sxjk-division-panel__check-row.is-checked span{color:var(--n-primary-color);font-weight:500}.sxjk-division-modal__footer{display:flex;align-items:center;gap:8px;width:100%}.sxjk-division-modal__footer-spacer{flex:1}
</style>
