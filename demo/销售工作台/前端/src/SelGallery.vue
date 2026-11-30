<template>
  <div class="page sg" @click="toolsOpen = false">
    <header class="head">
      <div class="head-left">
        <h1>{{ isPhys ? '实物选品 Gallery' : '虚拟选品 Gallery' }}<Q :k="isPhys ? 'sel-phys' : 'sel-virt'" /></h1>
        <p class="sub">{{ isPhys ? '16:10 实拍图多维度选品：支持按品类、品牌、规格、面板、走量/高端、价格库存即时切换。' : '支持「全部直览 / 细分赛道 / 交付方式 / 价格带 / 上架进度」多视角切换与直接上架。' }}</p>
      </div>
      <div class="srch" @click.stop>
        <label class="srch-box">
          <input v-model="q" :placeholder="isPhys ? '搜型号 / 品牌 / OLED / 240Hz...' : '搜虚拟券 / 服务 / 品牌...'" @input="page = 1" />
        </label>
        <div class="sg-seg" role="group" aria-label="视图模式">
          <button v-if="isPhys" :class="{ on: !flatHere }" @click="flatHere = false">分组 Gallery</button>
          <button v-if="isPhys" :class="{ on: flatHere }" @click="flatHere = true">全库平铺</button>
          <button v-if="!isPhys" :class="{ on: vPerspective === 'direct' && !flatHere }" @click="setVirtPerspective('direct')">全部直览 ({{ all.length }})</button>
          <button v-if="!isPhys" :class="{ on: vPerspective !== 'direct' }" @click="setVirtPerspective(vPerspective === 'direct' ? 'by_cat' : vPerspective)">按维度分组</button>
        </div>
        <button v-if="!isPhys" class="btn pri sm" @click="goVirtNew">+ 新增商品卡</button>
        <div class="sg-menu-wrap">
          <button class="btn sm" @click="toolsOpen = !toolsOpen">⋯ 工具</button>
          <div v-if="toolsOpen" class="sg-popover">
            <button @click="showRules = !showRules; toolsOpen = false">{{ showRules ? '收起覆盖与分流规则' : '查看覆盖与分流规则' }}</button>
            <button v-if="isPhys" @click="goBaselineHub">⚙ 规格与兜底基准台 ›</button>
            <button v-if="isPhys" @click="exportCsv(); toolsOpen = false">导出当前清单 CSV</button>
            <button v-if="!isPhys" @click="goVirtIntel">商机快上池 &amp; AI 赛马槽 ›</button>
          </div>
        </div>
      </div>
    </header>

    <section v-if="showRules" class="gaps" :class="{ hot: isPhys }">
      <div class="gh"><b>这一块现在覆盖与缺口实况</b><span class="muted">（95%千元内走量款自动同档兜底+防呆；5%高端款直接按实爬算；卓威独立表）</span></div>
      <div class="gc"><span v-for="g in gapChips" :key="g.t" class="gp" :class="g.cls"><b>{{ g.n }}</b>{{ g.t }}<small>{{ g.who }}</small></span></div>
    </section>

    <!-- 多视角切换栏（实物 6 维即时生效 / 虚拟 5 维即时生效） -->
    <section v-if="isPhys" class="persp-bar">
      <span class="p-lbl">切换视角：</span>
      <button v-for="pv in PERSPECTIVES" :key="pv.k" class="p-btn" :class="{ on: perspective === pv.k }" @click="setPerspective(pv.k)">
        {{ pv.t }}
      </button>
      <button v-if="path[0] !== '显示器' && path[1] !== '显示器'" class="p-jump" @click="jumpMonitors">直达显示器 7,790+ 款 ›</button>
    </section>

    <section v-else class="persp-bar">
      <span class="p-lbl">切换视角：</span>
      <button v-for="vp in VIRT_PERSPECTIVES" :key="vp.k" class="p-btn" :class="{ on: vPerspective === vp.k }" @click="setVirtPerspective(vp.k)">
        {{ vp.t }}
      </button>
      <button class="p-jump" @click="goVirtIntel">去看 16:10 同行在售与赛马 ›</button>
    </section>

    <!-- 当前品类预留规格坑位提示条（随规则面板按需展开） -->
    <section v-if="showRules && isPhys && curCatSlot" class="cat-slot-banner" :class="curCatSlot.mode">
      <div>
        <span class="tag" :class="curCatSlot.mode === 'reserved' ? 'acc' : 'grn'">
          {{ curCatSlot.mode === 'reserved' ? '复杂品类 · 规格坑位已预留' : '简单标品 · 极简直爬不折腾' }}
        </span>
        <b>{{ curCatSlot.title }}</b>
        <span class="muted">{{ curCatSlot.desc }}</span>
      </div>
      <button v-if="curCatSlot.mode === 'reserved'" class="btn sm" @click="goBaselineHub">去配置该品类规格槽 ›</button>
    </section>

    <nav class="crumb">
      <button @click="go([])">全部</button>
      <template v-for="(s, i) in path" :key="i"><span>›</span><button @click="go(path.slice(0, i + 1))">{{ s }}</button></template>
      <button v-if="isPhys && groups.length && !flatHere" class="btn sm flat-btn" @click="flatHere = true">同屏平铺本层全部型号</button>
      <button v-else-if="isPhys && flatHere" class="btn sm flat-btn" @click="flatHere = false">恢复视觉分组卡片</button>
    </nav>

    <!-- 中间层：16:10 实拍图多维度 Gallery 分组卡片墙 -->
    <div v-if="!searched && !flatHere && groups.length && (isPhys || vPerspective !== 'direct')" class="grid g">
      <article v-for="g in groups" :key="g.key" class="gcard" :class="{ warn: g.key === UN || g.key.includes('拦截') }" @click="go([...path, g.key])">
        <div class="gc-cover">
          <img :src="g.cover" :alt="g.key" @error="onGroupImgErr($event)" />
          <div class="gc-scrim"></div>
          <span class="gc-cnt">{{ g.n.toLocaleString() }} {{ isPhys ? '款' : '张' }}</span>
          <span v-if="isPhys && g.blocked" class="gc-warn-pill">🚨 拦假价 {{ g.blocked }}</span>
          <span v-else-if="isPhys && g.inStock" class="gc-ok-pill">在库 {{ g.inStock }}</span>
          <span v-else-if="!isPhys && g.live" class="gc-ok-pill">在售 {{ g.live }}</span>
        </div>
        <div class="gc-body">
          <h3 :title="g.key">{{ g.key }}</h3>
          <p class="sub2">{{ g.sub || (isPhys ? '点击下钻查看具体型号与行情' : '点击下钻查看产品卡') }}</p>
          <div class="gst">
            <template v-if="isPhys">
              <span class="tag" :class="g.priced ? 'grn' : ''">实爬价 {{ g.priced }}</span>
              <span v-if="g.fallback" class="tag acc">兜底 {{ g.fallback }}</span>
              <span v-if="g.noBrand && path.length < 1" class="tag amb">待补品牌 {{ g.noBrand }}</span>
            </template>
            <template v-else>
              <span class="tag grn">已上架 {{ g.live }}</span>
              <span v-if="g.n - g.live - g.clue > 0" class="tag amb">筹备中 {{ g.n - g.live - g.clue }}</span>
              <span v-if="g.clue" class="tag">线索 {{ g.clue }}</span>
            </template>
            <span class="gc-go">进分组 ›</span>
          </div>
        </div>
      </article>
    </div>

    <!-- 最后一层 & 虚拟直览 Gallery：型号 / SKU / 虚拟卡 16:10 卡片 -->
    <template v-if="searched || flatHere || leafModels.length || (!isPhys && vPerspective === 'direct')">
      <div v-if="isPhys && (path[0] === '显示器' || path[1] === '显示器' || searched || flatHere)" class="facets">
        <span class="lb">快筛：</span>
        <button v-for="f in SIZES" :key="f" :class="{ on: fs === f }" @click="fs = fs === f ? '' : f; page = 1">{{ f }}英寸</button>
        <button v-for="f in RES" :key="f" :class="{ on: fr === f }" @click="fr = fr === f ? '' : f; page = 1">{{ f }}</button>
        <button v-for="hz in HZS" :key="hz.k" :class="{ on: fhz === hz.k }" @click="fhz = fhz === hz.k ? '' : hz.k; page = 1">{{ hz.t }}</button>
        <button :class="{ on: ftrack === 'volume_95' }" @click="ftrack = ftrack === 'volume_95' ? '' : 'volume_95'; page = 1">只看95%走量款</button>
        <button :class="{ on: ftrack === 'highend_5' }" @click="ftrack = ftrack === 'highend_5' ? '' : 'highend_5'; page = 1">只看5%高端款</button>
        <button :class="{ on: ftrack === 'zowie' }" @click="ftrack = ftrack === 'zowie' ? '' : 'zowie'; page = 1">只看卓威ZOWIE</button>
        <button :class="{ on: onlyGap }" @click="onlyGap = !onlyGap; page = 1">只看无实爬(看兜底)</button>
      </div>
      <div v-if="!isPhys" class="facets">
        <span class="lb">赛道：</span>
        <button v-for="vt in VIRT_TRACKS" :key="vt.k" :class="{ on: vTrack === vt.k }" @click="vTrack = vTrack === vt.k ? 'all' : vt.k; page = 1">{{ vt.t }}</button>
        <span class="lb" style="margin-left:8px">交付：</span>
        <button v-for="f in VFILTERS" :key="f.k" :class="{ on: vf === f.k }" @click="vf = vf === f.k ? '' : f.k; page = 1">{{ f.t }}</button>
      </div>
      <p class="muted cnt">共 {{ models.length.toLocaleString() }} {{ isPhys ? '个型号' : '张产品卡' }}<template v-if="models.length > shown.length">，先显示 {{ shown.length }}</template></p>
      <div class="grid m">
        <article v-for="m in shown" :key="m.key" class="mcard" :class="{ 'warn-card': m.mev?.priceState === '异常低价拦截' }" @click="open(m)">
          <div class="mimg" :class="{ ph: !m.img, lg: m.logo && m.img }">
            <img v-if="m.img" :src="m.img" alt="" @error="onModelImgErr($event, m)" />
            <template v-else><b>{{ m.brand || '品牌待补' }}</b><span>{{ m.model }}</span></template>
            <i v-if="isPhys && m.inStock" class="tag grn ib">在库 {{ m.inStock }}</i>
            <i v-else-if="isPhys && m.mev?.priceState === '异常低价拦截'" class="tag red ib">🚨 假价已拦</i>
            <i v-if="!isPhys && m.kind !== 'game' && m.kind !== 'gap'" class="tag ib" :class="m.live ? 'grn' : 'amb'">{{ m.live ? '在售' : '待上架' }}</i>
            <i v-if="m.kind === 'game'" class="tag ib" :class="m.pid ? 'grn' : 'amb'">{{ m.pid ? '在售' : '线索' }}</i>
            <i v-if="m.kind === 'gap'" class="tag ib red">缺口</i>
          </div>
          <div class="mbody">
            <h3>{{ m.brand && !m.name.startsWith(m.brand) ? `${m.brand} ${m.name}` : m.name }}</h3>
            <div v-if="isPhys" class="mst">
              <span v-if="m.spec" class="tag">{{ m.spec.size }}″ · {{ m.spec.res }} · {{ m.spec.hz }}Hz · {{ m.spec.panel }}</span>
              <span v-if="m.mev?.priceState === '异常低价拦截'" class="tag red">
                错爬¥{{ m.price }}已拦 → 兜底¥{{ m.mev.fallbackPrice }}
              </span>
              <span v-else-if="m.price" class="tag grn">实爬 ¥{{ m.price }}</span>
              <span v-else-if="m.mev?.track === 'volume_95' && m.mev?.fallbackPrice" class="tag acc">
                走量兜底 ¥{{ m.mev.fallbackPrice }}
              </span>
              <span v-else-if="m.mev?.track === 'zowie' && m.mev?.fallbackPrice" class="tag amb">
                卓威参考 ¥{{ m.mev.fallbackPrice }}
              </span>
              <span v-else-if="m.mev?.track === 'highend_5'" class="tag amb">高端待实爬(不套公式)</span>
              <span v-else class="tag red">无行情</span>

              <span v-if="m.cat === '显示器' && m.mev" class="tag" :class="m.mev.track === 'volume_95' ? '' : m.mev.track === 'zowie' ? 'amb' : m.mev.track === 'highend_5' ? 'acc' : 'amb'">
                {{ m.mev.track === 'volume_95' ? '95%走量' : m.mev.track === 'zowie' ? '卓威专表' : m.mev.track === 'highend_5' ? '5%高端' : '规格待补' }}
              </span>
              <span v-if="!m.brand" class="tag amb">待补品牌</span>
              <span v-if="m.spu" class="tag acc">有 SPU</span>
            </div>
            <div v-else-if="m.kind === 'game' || m.kind === 'gap'" class="mst"><span class="tag" :class="m.kind === 'gap' ? 'red' : m.pid ? 'grn' : 'amb'">{{ m.note }}</span></div>
            <div v-else class="mst">
              <span class="tag grn" v-if="m.price">¥{{ m.price }}</span>
              <span class="tag" v-else>待定价</span>
              <span class="tag" :class="m.lt === 'follow' ? 'acc' : 'amb'">{{ m.lt === 'follow' ? '抄同行' : '自建品' }}</span>
              <span class="tag">{{ virtTrackOf(m) }}</span>
            </div>
          </div>
        </article>
      </div>
      <p v-if="!shown.length" class="muted pad">这一层没有符合筛选条件的型号。</p>
      <div v-if="models.length > shown.length" class="more"><button class="btn" @click="page++">再显示 {{ Math.min(PAGE, models.length - shown.length) }} 个</button></div>
    </template>

    <!-- 型号详情（右侧抽屉，实物） -->
    <div v-if="sel && isPhys" class="mask" @click.self="sel = null"><aside class="drawer">
      <div class="dh"><div><p class="eyebrow">{{ sel.big }} › {{ sel.cat }}<template v-if="sel.brand"> › {{ sel.brand }}</template></p><h2>{{ sel.brand && !sel.name.startsWith(sel.brand) ? `${sel.brand} ${sel.name}` : sel.name }}</h2></div><button class="btn sm" @click="sel = null">关闭</button></div>
      <div v-if="sel.img" style="margin:10px 0 14px;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:var(--soft);max-height:220px;display:flex;align-items:center;justify-content:center">
        <img :src="sel.img" alt="" style="max-height:220px;width:100%;object-fit:contain" />
      </div>
      <h4>身份与硬参数（刷新率直接按超频最高值归档）</h4>
      <dl class="kv">
        <dt>品牌</dt><dd>{{ sel.brand || '缺品牌（模糊短码未硬猜，待从垂类厂商库补）' }}</dd>
        <dt>型号</dt><dd>{{ sel.model }}</dd>
        <dt>规格</dt><dd>{{ sel.spec ? `${sel.spec.size}英寸 / ${sel.spec.res} / ${sel.spec.hz}Hz / ${sel.spec.panel}` : (sel.specText || '—') }}</dd>
        <dt>SPU 码</dt><dd>{{ sel.spu ? sel.spu.c : '没有（还没进 WMS 的 SPU 对照表）' }}</dd>
        <dt>在库</dt><dd>{{ sel.inStock ? sel.inStock + ' 件' : '没有库存（目录有记录不等于有库存）' }}</dd>
      </dl>

      <!-- 显示器三路分流 + 防呆尺 + 走量兜底核验卡 -->
      <template v-if="sel.cat === '显示器' && sel.mev">
        <h4>规格分流 · 防呆尺 · 兜底策略 <button class="btn sm" @click="goBaselineHub">调基准系数 ›</button></h4>
        <div class="base-eval-box" :class="sel.mev.priceState === '异常低价拦截' ? 'bad' : sel.mev.track === 'highend_5' ? 'hi' : 'ok'">
          <div class="beb-top">
            <span class="tag" :class="sel.mev.track === 'volume_95' ? 'grn' : sel.mev.track === 'zowie' ? 'amb' : 'acc'">{{ sel.mev.trackShort }}</span>
            <span class="tag">{{ sel.mev.specBucketLabel }}</span>
          </div>
          <p v-if="sel.mev.sanityWarn" class="beb-warn">🚨 {{ sel.mev.sanityWarn }}</p>
          <div class="beb-nums">
            <div><span>手册收货底价</span><b>{{ sel.mev.buyBaseline ? `¥${sel.mev.buyBaseline}` : '按实爬单议' }}</b></div>
            <div><span>同档走量兜底价</span><b>{{ sel.mev.fallbackPrice ? `¥${sel.mev.fallbackPrice}` : '高端不套公式' }}</b></div>
            <div><span>最终采信参考价</span><b>{{ sel.mev.effectivePrice ? `¥${sel.mev.effectivePrice}` : '待实爬' }}</b></div>
          </div>
        </div>
      </template>

      <h4>闲鱼实爬行情与快照清洗<Q k="sel-price" /> <button class="btn sm pri" @click="goClean(sel)">🔍 价格清洗(看闲鱼快照)</button></h4>
      <div class="pbox" :class="sel.mev?.priceState === '异常低价拦截' ? 'none' : sel.price ? '' : 'none'">
        <template v-if="sel.mev?.priceState === '异常低价拦截'">
          <b>¥{{ sel.price }}（假低价已阻断）</b>
          <span>基准防呆尺判定该实爬价混入坏屏/支架/老后缀，已拦截直接填入，暂改显同档兜底 ¥{{ sel.mev.fallbackPrice }}。点右上「价格清洗」核查快照！</span>
        </template>
        <template v-else-if="sel.price">
          <b>¥{{ sel.price }}</b>
          <span>{{ sel.priceDate }}　口径：关键词搜索第 1 页、剔除诱饵及配件噪声并通过基准防呆尺核验后的<b>闲鱼实爬均价</b></span>
        </template>
        <template v-else-if="sel.mev?.track === 'volume_95' && sel.mev?.fallbackPrice">
          <b style="color:var(--acc)">闲鱼无样本 → 走量同档兜底 ¥{{ sel.mev.fallbackPrice }}</b>
          <span style="color:var(--ink2)">属 95% 千元内走量款，已按同品牌档+分辨率+超频刷新率实爬中位价与手册基准兜底。</span>
        </template>
        <template v-else>
          <b>暂无闲鱼实爬价</b>
          <span>{{ sel.mev?.track === 'highend_5' ? '属 5% 千元以上高端稀缺款（货少无同档参考），严格不套走量公式编低价，请点「价格清洗」补充别名重爬。' : '爬虫没取到有效在售价。' }}</span>
        </template>
      </div>

      <h4>选品状态</h4>
      <div class="steps"><button v-for="s in STAGES" :key="s" :class="{ on: state2 === s }" @click="setStage(s)">{{ s }}</button></div>
      <p class="muted sm">未选 → 调研中 → 开采决定 → 采购观察 → 复盘（禅道 B07）。状态已保存在本浏览器（演示）；真环境写 WMS。</p>
      <h4>身份补充<Q k="sel-id" /></h4>
      <div class="idf"><label>系列<input v-model="selMeta.series" placeholder="例如 飞利浦 Evnia 系列" /></label><label>配置<input v-model="selMeta.config" placeholder="芯片 / 内存 / 存储 / 超频Hz" /></label><label>地区 / 后缀<input v-model="selMeta.region" placeholder="国行 / 日版 / 型号后缀" /></label><label>EAN / UPC<input v-model="selMeta.ean" placeholder="条码" /></label></div>
      <button class="btn sm" @click="saveMeta">存身份补充</button>
      <h4>本周主题 / 开采决定</h4>
      <div class="thm"><span class="tag">{{ curTheme ? curTheme.week + ' · ' + curTheme.theme : '本周还没排主题' }}</span><button class="btn sm" :disabled="!curTheme" @click="joinTheme">加入本周主题</button><span v-if="selMeta.theme" class="tag grn">已加入 {{ selMeta.theme }}</span></div>
      <div class="mine"><label>采购员<input v-model="mineForm.by" placeholder="派给谁采购" /></label><label>预算<input v-model.number="mineForm.budget" type="number" /></label><label>报价规则<input v-model="mineForm.rule" placeholder="例如 行情 70%" /></label><label>有效期<input v-model="mineForm.valid" placeholder="11-20" /></label><label>观察周期<input v-model="mineForm.observe" placeholder="7 天" /></label></div>
      <p v-if="pbMatch(sel)" class="sm" :style="{ color: mineForm.budget && mineForm.budget > pbMatch(sel).limit ? 'var(--red-ink)' : 'var(--grn-ink)', fontWeight: 700, margin: '6px 0' }">{{ mineForm.budget && mineForm.budget > pbMatch(sel).limit ? '⚠ 预算 ¥' + mineForm.budget + ' 已超出采购价格表授权上限 ¥' + pbMatch(sel).limit : '✓ 采购价格表联动：建议报价 ¥' + pbMatch(sel).suggest + ' ｜ 授权上限 ¥' + pbMatch(sel).limit }}</p>
      <button class="btn sm pri" @click="saveMining">存开采决定</button><span v-if="finalDb.mining[sel.key]" class="tag grn">已存 {{ finalDb.mining[sel.key].at }}</span>
      <h4>派给业务员</h4>
      <div class="asg"><select v-model="to"><option v-for="(n, u) in TEAM" :key="u" :value="u">{{ n }}</option></select><button class="btn pri" :disabled="REAL" @click="assign">加入今天的调研</button><span v-if="REAL" class="muted">真实环境只读</span></div>
      <h4>这个型号还缺什么</h4>
      <ul class="miss"><li v-for="g in missing(sel)" :key="g.t"><span class="tag" :class="g.cls">{{ g.who }}</span>{{ g.t }}</li></ul>
    </aside></div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import Q from './Q.vue'
import { api, post, REAL } from './api.js'
import { state } from './store.js'
import { toast } from './ui.js'
import { TAX, UNCLS, classify, parseSpec, evalMonitorModel, PRE_RESERVED_CATEGORY_SLOTS } from './selTax.js'
import { finalDb, selectionOf } from './demoFinal.js'

const props = defineProps({ kind: String })
const isPhys = computed(() => props.kind === 'phys')
const UN = UNCLS, PAGE = 48
const q = ref(''), page = ref(1), sel = ref(null), fs = ref(''), fr = ref(''), fhz = ref(''), ftrack = ref(''), onlyGap = ref(false), state2 = ref('未选'), to = ref('chenxm')
const vf = ref('')
const vTrack = ref('all')
const flatHere = ref(false)
const showRules = ref(false)
const toolsOpen = ref(false)

// 实物多视角切换：6 个视角在根层即刻重排全库，避免「就几张笼统的卡片」
const perspective = ref('by_cat')
const PERSPECTIVES = [
  { k: 'by_cat', t: '按品类目录（默认）' },
  { k: 'by_brand', t: '按品牌墙' },
  { k: 'spec_bucket', t: '按规格档位（1K · 2K240 · 4K…）' },
  { k: 'panel_type', t: '按面板类型（IPS · OLED · MiniLED · TN）' },
  { k: 'track_split', t: '按走量 / 高端分流（95% vs 5% vs 卓威）' },
  { k: 'price_state', t: '按价格与库存（现货 · 拦截 · 兜底）' }
]

// 虚拟选品多视角切换：默认全品直览 Gallery，可按赛道 / 交付方式 / 价格带 / 上架进度切换
const vPerspective = ref('direct')
const VIRT_PERSPECTIVES = [
  { k: 'direct', t: '全部产品直览 Gallery（默认）' },
  { k: 'by_cat', t: '按细分赛道' },
  { k: 'by_delivery', t: '按交付方式（卡密 / 代充 / 远程 / AI赛马）' },
  { k: 'by_price', t: '按价格带（≤¥50 / ¥51~150 / >¥150）' },
  { k: 'by_status', t: '按上架进度' }
]
const VIRT_TRACKS = [
  { k: 'all', t: '全部赛道' },
  { k: '餐饮与地方票券', t: '餐饮与地方票券' },
  { k: '景区与数字会员', t: '景区与数字会员' },
  { k: 'AI 操作服务', t: 'AI 操作服务' },
  { k: '设备与游戏排障', t: '设备与游戏排障' }
]

const VFILTERS = [{ k: 'card', t: '卡密' }, { k: 'topup', t: '代充' }, { k: 'manual', t: '人工' }, { k: 'selfserve', t: '自助' }]
const selMeta = reactive({ series: '', config: '', region: '', ean: '', theme: '' })
const mineForm = reactive({ by: '', budget: null, rule: '', valid: '', observe: '' })
const curTheme = computed(() => finalDb.themes.find((t) => t.state === '进行中'))
const STAGES = ['未选', '调研中', '开采决定', '采购观察', '复盘']
const SIZES = ['22', '24', '27', '32', '34']
const RES = ['1080P', '2K', '4K', '带鱼超宽']
const HZS = [
  { k: 'office', t: '办公≤100Hz' },
  { k: '180', t: '180档(120~200Hz)' },
  { k: '240', t: '240档(201~280Hz)' },
  { k: '300+', t: '300Hz+超高刷' }
]
const TEAM = computed(() => (Object.keys(state.pool || {}).length ? state.pool : { chenxm: '陈小满', zhoubb: '周小北' }))
const all = ref([]), snapDate = ref(''), loading = ref(true), dupN = ref(0)

const parsePath = () => { const m = /[?&]p=([^&]*)/.exec(location.hash); return m ? decodeURIComponent(m[1]).split('/').filter(Boolean) : [] }
const path = ref(parsePath())
window.addEventListener('hashchange', () => { path.value = parsePath(); page.value = 1; flatHere.value = false })
const go = (p) => { const base = location.hash.split('?')[0]; location.hash = base + (p.length ? '?p=' + encodeURIComponent(p.join('/')) : ''); sel.value = null; flatHere.value = false }

function setPerspective(k) {
  perspective.value = k
  page.value = 1
  flatHere.value = false
  go([])
}

function setVirtPerspective(k) {
  vPerspective.value = k
  page.value = 1
  flatHere.value = false
  go([])
}

function jumpMonitors() {
  perspective.value = 'by_cat'
  go(['显示器'])
}

const curCatSlot = computed(() => {
  const cat = path.value[1]
  return cat && PRE_RESERVED_CATEGORY_SLOTS[cat] ? PRE_RESERVED_CATEGORY_SLOTS[cat] : null
})

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '')
function physThumbOf(name, brand, model, idxSeed = 1) {
  const u = `${brand || ''} ${model || ''} ${name || ''}`.toUpperCase()
  let pfx = 'MON1'
  if (u.includes('净化器') || u.includes('ACM') || u.includes('4LITE')) pfx = 'PUR'
  else if (u.includes('SONOS') || u.includes('哈曼') || u.includes('琉璃') || u.includes('音箱') || u.includes('音响')) pfx = 'SPK'
  else if (u.includes('云鲸') || u.includes('石头') || u.includes('追觅') || u.includes('YJCC')) pfx = 'ROB'
  else if (u.includes('戴森') || u.includes('DYSON') || u.includes('HT01') || u.includes('HD08') || u.includes('ULIKE') || u.includes('脱毛')) pfx = 'DYS'
  else if (u.includes('IPAD')) pfx = 'IPAD9'
  else if (u.includes('MAC') || u.includes('BOOK') || u.includes('笔记本')) pfx = 'MBA'
  else if (u.includes('AIRPODS')) pfx = 'APP2'
  else if (u.includes('IPHONE') || u.includes('APPLE') || u.includes('苹果')) pfx = 'IP14'
  else if (u.includes('飓风') || u.includes('HYPERX') || u.includes('耳机') || u.includes('XM4')) pfx = 'XM4'
  else if (u.includes('SWITCH') || u.includes('佳明') || u.includes('GARMIN')) pfx = 'SW'
  else if (u.includes('索尼') || u.includes('相机') || u.includes('镜头')) pfx = 'Z30'
  else if (u.includes('AOC')) pfx = 'MON_AOC'
  else if (u.includes('LG')) pfx = 'MON_LG'
  else if (u.includes('华硕') || u.includes('ASUS') || u.includes('ROG') || u.includes('VG27') || u.includes('XG27') || u.includes('PG2')) pfx = 'MON_ROG'
  else if (u.includes('宏碁') || u.includes('ACER')) pfx = 'MON_ACER'
  else if (u.includes('24') || u.includes('25') || u.includes('XL2')) pfx = 'MON2'
  const n = (Math.abs(idxSeed) % 8) + 1
  return `/api/demo-img/library/${pfx}-lib-${n}.jpg`
}

async function loadPhys() {
  const snap = await (await fetch('/data/catalog-snapshot.json')).json()
  snapDate.value = snap.date
  const bySpu = new Map(snap.spu.map((s) => [norm(`${s.b || ''}${s.m || ''}`), s]))
  const items = state.items.filter((i) => i.kind === 'phys')
  const codes = new Map(); for (const s of snap.spu) for (const k of s.k || []) codes.set(k, s)
  const stock = new Map(); for (const it of items) { const s = codes.get(it.code); if (s) stock.set(s.c, (stock.get(s.c) || 0) + 1) }
  const out = [], seen = new Set(), byN = new Map()
  for (const m of snap.mk) { const k = norm(m.n), o = byN.get(k); if (!o || (!o.p && m.p) || (o.p && m.p && (m.d || '') > (o.d || ''))) byN.set(k, m) }
  dupN.value = snap.mk.length - byN.size
  let seq = 0
  for (const m of byN.values()) {
    seq += 1
    const c = classify(m.n, m.s), sp = bySpu.get(norm(m.n)), key = 'm:' + m.i
    if (sp) seen.add(sp.c)
    const br = c.brand || (sp?.b || '')
    const spObj = parseSpec(m.s, c.model)
    // 典型防呆样板同步：P2710S 演示 2K 240Hz 错爬成 ¥200 被基准防呆尺标红拦截
    const isErrDemo = norm(c.model) === 'p2710s' && !m.p
    const rawPrice = isErrDemo ? 200 : (m.p ? Math.round(+m.p) : null)
    const mev = c.cat === '显示器' ? evalMonitorModel(br, c.model, spObj, rawPrice) : null
    out.push({
      key,
      cleanCode: isErrDemo ? 'SEL-2K240-ERR200' : (c.model || m.n),
      name: m.n,
      brand: br,
      model: c.model,
      big: c.big,
      cat: c.cat,
      spec: spObj,
      specText: spObj ? `${spObj.size}″/${spObj.res}/${spObj.hz}Hz/${spObj.panel}` : '',
      price: rawPrice,
      priceDate: m.d || (isErrDemo ? '2026-11-18' : ''),
      enabled: m.e,
      spu: sp || null,
      inStock: sp ? stock.get(sp.c) || 0 : 0,
      mev,
      img: physThumbOf(m.n, br, c.model, seq)
    })
  }
  for (const s of snap.spu) {
    if (!seen.has(s.c)) {
      seq += 1
      const nm = `${s.b || ''} ${s.m || ''}`.trim(), c = classify(nm, ''), br = s.b || c.brand
      const spObj = parseSpec('', s.m || c.model)
      const mev = c.cat === '显示器' ? evalMonitorModel(br, s.m || c.model, spObj, null) : null
      out.push({
        key: 's:' + s.c,
        cleanCode: s.m || nm || s.c,
        name: nm || s.c,
        brand: br,
        model: s.m || '',
        big: c.big,
        cat: c.cat,
        spec: spObj,
        specText: '',
        price: null,
        priceDate: '',
        enabled: false,
        spu: s,
        inStock: stock.get(s.c) || 0,
        mev,
        img: physThumbOf(nm, br, s.m, seq)
      })
    }
  }
  all.value = out
}

async function loadVirt() {
  const r = await api('/virtual/products')
  all.value = (r.items || []).map((p) => ({ key: 'v:' + p.id, id: p.id, kind: p.kind, name: p.name, brand: p.brand, model: p.face, path: p.path.slice(0, -1), price: p.price, step: p.step, live: p.step >= 8, lt: p.listing_type, delivery: p.delivery || p.delivery_label || '', region: p.region || '', platforms: p.platforms || [], img: `/api/demo-img/V-${p.cover}.jpg` }))
  try {
    const gs = await (await fetch('/data/games.json')).json(), im = await (await fetch('/data/source-images.json')).json()
    for (const g of gs) all.value.push({ key: 'game:' + g.id, kind: 'game', id: g.id, pid: g.pid || '', name: g.name, brand: '游戏', model: '', path: ['D 游戏', 'D1 游戏技术服务'], price: null, step: 0, live: false, lt: 'game', note: g.note, logo: true, img: im[g.img.replace(/\.\w+$/, '')] ? '/img/sources/' + im[g.img.replace(/\.\w+$/, '')].file : '' })
    all.value.push({ key: 'game:cards', kind: 'gap', id: 'cards', name: '游戏卡榜（闲鱼 60002）', brand: '游戏', model: '', path: ['D 游戏', 'D2 游戏卡'], price: null, step: 0, live: false, lt: 'gap', note: '榜单还没采集：要程序员接（B11）', logo: true, img: im.xianyu ? '/img/sources/' + im.xianyu.file : '' })
  } catch { /* 没有游戏数据就不显示这个大类 */ }
}

onMounted(async () => { try { if (!state.items.length) await import('./store.js').then((m) => m.loadAll()); await (isPhys.value ? loadPhys() : loadVirt()) } catch (e) { toast('读不到：' + e.message) } finally { loading.value = false } })
watch(() => props.kind, async () => { loading.value = true; all.value = []; path.value = parsePath(); q.value = ''; vTrack.value = 'all'; vf.value = ''; flatHere.value = false; toolsOpen.value = false; await (isPhys.value ? loadPhys() : loadVirt()); loading.value = false })

function groupCover(key, sampleImg = '') {
  const k = String(key || '')
  if (k.includes('显示器') || k.includes('卓威') || k.includes('ZOWIE')) return '/img/cat-100/monitor_esports.jpg'
  if (k.includes('OLED')) return '/img/cat-100/smart_tv_oled.jpg'
  if (k.includes('MiniLED') || k.includes('VA')) return '/img/cat-100/lcd_oled_panel.jpg'
  if (k.includes('IPS') || k.includes('TN') || k.includes('2K') || k.includes('4K') || k.includes('1K') || k.includes('300') || k.includes('带鱼')) return '/img/cat-100/monitor_esports.jpg'
  if (k.includes('电脑硬件')) return '/img/cat-100/gpu_desktop.jpg'
  if (k.includes('键盘外设')) return '/img/cat-100/hall_mech_keyboard.jpg'
  if (k.includes('手机')) return '/img/cat-100/android_flagship_phone.jpg'
  if (k.includes('智能穿戴') || k.includes('佳明')) return '/img/cat-100/garmin_multisport.jpg'
  if (k.includes('苹果配件') || k.includes('苹果')) return '/img/cat-100/apple_iphone_ipad.jpg'
  if (k.includes('数码影像') || k.includes('索尼')) return '/img/cat-100/mirrorless_body.jpg'
  if (k.includes('音响') || k.includes('SONOS') || k.includes('哈曼')) return '/img/cat-100/studio_monitors_mic.jpg'
  if (k.includes('空气净化器')) return '/img/cat-100/air_purifier_humidifier.jpg'
  if (k.includes('吹风机') || k.includes('戴森')) return '/img/cat-100/hair_dryer_styling.jpg'
  if (k.includes('脱毛仪')) return '/img/cat-100/beauty_oral_care.jpg'
  if (k.includes('扫地机器人')) return '/img/cat-100/robot_vacuum.jpg'
  if (k.includes('在库')) return '/img/cat-100/apple_macbook.jpg'
  if (k.includes('拦截')) return '/img/cat-100/precision_test_gear.jpg'
  if (k.includes('高端')) return '/img/cat-100/server_workstation.jpg'
  if (k.includes('走量') || k.includes('兜底')) return '/img/cat-100/bestseller_radar_hot.jpg'
  if (k.includes('餐饮') || k.includes('快餐') || k.includes('3步直发')) return '/img/cat-100/fastfood_drink_voucher.jpg'
  if (k.includes('景区') || k.includes('门票')) return '/img/cat-100/movie_live_ticket.jpg'
  if (k.includes('会员') || k.includes('代充') || k.includes('GPT')) return '/img/cat-100/cloud_ai_account.jpg'
  if (k.includes('AI 操作') || k.includes('赛马') || k.includes('CAD')) return '/img/cat-100/cad_engineering_race.jpg'
  if (k.includes('游戏') || k.includes('排障') || k.includes('刷机') || k.includes('远程')) return '/img/cat-100/game_vm_fix.jpg'
  if (k.includes('高客单') || k.includes('大于')) return '/img/cat-100/ai_ecom_photo_race.jpg'
  if (k.includes('已在售')) return '/img/cat-100/bestseller_radar_hot.jpg'
  return sampleImg || '/img/cat-100/bestseller_radar_hot.jpg'
}

function virtTrackOf(m) {
  const raw = [...(m.path || []), m.name || ''].join(' ')
  if (/餐饮|麦当劳|肯德基|必胜客|达美乐|华莱士|日料|地方活动/.test(raw)) return '餐饮与地方票券'
  if (/门票|会员|GPT|ChatGPT|数字权益/.test(raw)) return '景区与数字会员'
  if (/CAD|精修|PPT|小红书|短视频|AI 操作/.test(raw)) return 'AI 操作服务'
  return '设备与游戏排障'
}

function virtDeliveryGroup(m) {
  if (m.kind === 'game' || m.kind === 'gap' || /刷机|三角洲/.test(m.name || '')) return '远程 Skill 技术服务'
  if (/CAD|精修|PPT|小红书|短视频/.test(m.name || '')) return 'AI 工作流赛马服务'
  if (m.delivery === 'topup' || m.lt === 'topup' || /代充|月卡/.test(m.name || '')) return '代充与直充'
  return '3步直发电子券 / 门票'
}

function virtPriceBand(m) {
  const p = Number(m.price || 0)
  if (!p) return '待定价线索 / 游戏榜'
  if (p <= 50) return '引流走量 (≤¥50)'
  if (p <= 150) return '主力利润 (¥51~¥150)'
  return '高客单服务 (>¥150)'
}

function virtStatusGroup(m) {
  if (m.kind === 'gap') return '线索 / 缺口待建卡'
  if (m.live || (m.kind === 'game' && m.pid)) return '已在售'
  return '筹备中待上架'
}

function onGroupImgErr(ev) {
  const el = ev?.target
  if (el && !el.dataset.fb) {
    el.dataset.fb = '1'
    el.src = '/img/cat-100/bestseller_radar_hot.jpg'
  }
}

function onModelImgErr(ev, m) {
  const el = ev?.target
  if (!el || el.dataset.fb) return
  el.dataset.fb = '1'
  if (isPhys.value) {
    el.src = groupCover(m.cat || '显示器')
  } else {
    el.src = groupCover(virtTrackOf(m))
  }
}

// 多视角动态层级树！6 大实物视角与 5 大虚拟视角全部在根层直接生效！
function levels(m) {
  if (!isPhys.value) {
    if (vPerspective.value === 'by_cat') return [virtTrackOf(m)]
    if (vPerspective.value === 'by_delivery') return [virtDeliveryGroup(m)]
    if (vPerspective.value === 'by_price') return [virtPriceBand(m)]
    if (vPerspective.value === 'by_status') return [virtStatusGroup(m)]
    return []
  }
  const br = m.brand || '品牌待补'
  const mv = m.mev || {}
  if (perspective.value === 'by_brand') return [br, m.cat]
  if (perspective.value === 'spec_bucket') {
    return [m.cat === '显示器' ? (mv.specBucketLabel || '常规规格') : `非显示器标品（${m.cat}）`, br]
  }
  if (perspective.value === 'panel_type') {
    return [m.cat === '显示器' ? (mv.panelGroup || '未知面板') : `非显示器标品（${m.cat}）`, br]
  }
  if (perspective.value === 'track_split') {
    return [m.cat === '显示器' ? (mv.trackShort || '规格待补') : `非显示器标品（${m.cat}）`, br]
  }
  if (perspective.value === 'price_state') {
    const ps = m.inStock ? '在库现货' : (mv.priceState || (m.price ? '实爬真价已核' : '无行情待实爬'))
    return [ps, m.cat]
  }
  // 默认：按品类目录（立即展开所有 12+ 具体实物大类，不笼统隐藏在 3 个盒子后面）
  if (m.cat === '显示器') return [m.cat, br, mv.specBucketLabel || '常规规格']
  return [m.cat, br]
}

const inPath = (m) => path.value.every((s, i) => levels(m)[i] === s)
const searched = computed(() => {
  const t = norm(q.value)
  if (!t) return null
  return all.value.filter((m) => norm(`${m.name}${m.brand || ''}${m.model || ''}${m.specText || ''}${m.mev?.trackShort || ''}`).includes(t))
})

const groups = computed(() => {
  const d = path.value.length, map = new Map()
  for (const m of all.value) {
    if (!inPath(m)) continue
    const k = levels(m)[d]; if (k == null) continue
    if (!map.has(k)) map.set(k, { key: k, n: 0, priced: 0, fallback: 0, blocked: 0, inStock: 0, noBrand: 0, live: 0, clue: 0, sampleImg: '', sub: new Set() })
    const g = map.get(k)
    g.n++
    if (!g.sampleImg && m.img) g.sampleImg = m.img
    if (m.mev?.priceState === '异常低价拦截') g.blocked++
    else if (m.price) g.priced++
    else if (m.mev?.fallbackPrice) g.fallback++
    if (m.inStock) g.inStock++
    if (!m.brand) g.noBrand++
    if (m.live) g.live++
    if ((m.kind === 'game' && !m.pid) || m.kind === 'gap') g.clue++
    const nx = levels(m)[d + 1]; if (nx != null && g.sub.size < 4) g.sub.add(nx)
  }
  const catOrder = isPhys.value && d === 0 && perspective.value === 'by_cat'
    ? TAX.flatMap((t) => t.cats).concat(UN)
    : null
  return [...map.values()].map((g) => ({
    ...g,
    cover: groupCover(g.key, g.sampleImg),
    sub: g.sub.size ? [...g.sub].join('、') + (g.n > 4 ? ' …' : '') : ''
  })).sort((a, b) => {
    if (catOrder) {
      const ia = catOrder.indexOf(a.key)
      const ib = catOrder.indexOf(b.key)
      if (ia !== -1 && ib !== -1) return ia - ib
    }
    if (a.key === '品牌待补' || a.key === UN) return 1
    if (b.key === '品牌待补' || b.key === UN) return -1
    return b.n - a.n
  })
})

const leafModels = computed(() => all.value.filter((m) => inPath(m) && (flatHere.value || levels(m).length === path.value.length)))
const bucket = (sz) => SIZES.reduce((a, b) => (Math.abs(+b - sz) < Math.abs(+a - sz) ? b : a))
const models = computed(() => {
  let l = searched.value || leafModels.value
  if (fs.value) l = l.filter((m) => m.spec && bucket(m.spec.size) === fs.value)
  if (fr.value) l = l.filter((m) => m.spec?.res === fr.value)
  if (fhz.value) {
    l = l.filter((m) => {
      const hz = m.spec?.hz || 0
      if (fhz.value === 'office') return hz > 0 && hz <= 110
      if (fhz.value === '180') return hz > 110 && hz <= 200
      if (fhz.value === '240') return hz > 200 && hz <= 280
      return hz >= 300
    })
  }
  if (ftrack.value) l = l.filter((m) => m.mev?.track === ftrack.value)
  if (onlyGap.value) l = l.filter((m) => !m.price)
  if (!isPhys.value && vTrack.value !== 'all') l = l.filter((m) => virtTrackOf(m) === vTrack.value)
  if (!isPhys.value && vf.value) l = l.filter((m) => String(m.delivery || m.lt || '').toLowerCase().includes(vf.value))
  return l.slice().sort((a, b) => ((b.inStock || 0) - (a.inStock || 0)) || ((b.mev?.priceState === '异常低价拦截') - (a.mev?.priceState === '异常低价拦截')) || (!!b.price - !!a.price) || (a.name < b.name ? -1 : 1))
})
const shown = computed(() => models.value.slice(0, page.value * PAGE))

const gapChips = computed(() => {
  if (!isPhys.value) {
    const n = all.value.filter((m) => m.kind !== 'game' && m.kind !== 'gap').length
    return [{ n, t: '张产品卡（演示 + 草稿）', who: '真 ERP 里没有虚拟线', cls: '' }, { n: 0, t: '榜单需求信号', who: '要程序员（B11）', cls: 'red' }, { n: 0, t: '线索池（智能体长跑产物）', who: '要程序员（B12）', cls: 'red' }, { n: 0, t: '供货同行 / 群台账', who: '见 CRM（C02）', cls: 'amb' }]
  }
  const a = all.value
  const mons = a.filter((m) => m.cat === '显示器')
  const volN = mons.filter((m) => m.mev?.track === 'volume_95').length
  const fbN = mons.filter((m) => !m.price && m.mev?.fallbackPrice).length
  const hiN = mons.filter((m) => m.mev?.track === 'highend_5').length
  const zowN = mons.filter((m) => m.mev?.track === 'zowie').length
  return [
    { n: a.length, t: '个去重型号（双格式规格已全解）', who: '垂类站+在库SPU', cls: 'grn' },
    { n: volN, t: '款 95%千元内走量屏', who: `已同档兜底 ${fbN} 款无样本`, cls: 'acc' },
    { n: hiN, t: '款 5%千元上高端屏', who: '不套公式·直接按闲鱼实爬算', cls: 'amb' },
    { n: zowN, t: '款 卓威 ZOWIE', who: '独立保值价格表', cls: 'amb' },
    { n: a.filter((m) => m.price && m.mev?.priceState !== '异常低价拦截').length, t: '有实爬真价', who: '通过防呆核验', cls: 'grn' },
    { n: a.filter((m) => m.inStock).length, t: '在库型号', who: '真 WMS', cls: 'grn' },
    { n: a.filter((m) => !m.brand).length, t: '模糊短码待补品牌', who: '不硬猜·从垂类厂商库补', cls: 'amb' }
  ]
})

const missing = (m) => [
  !m.brand && { t: '品牌缺失：模糊短码未硬猜，待从垂类厂商库补齐', who: '程序员', cls: 'amb' },
  (!m.price && m.mev?.track === 'highend_5') && { t: '5%高端稀缺款暂无闲鱼在售（严格不套走量公式，需多词重爬或人工单议）', who: '业务员 / 爬虫', cls: 'red' },
  (!m.price && m.mev?.track === 'volume_95') && { t: `暂无闲鱼实爬样本（当前使用 95% 走量同档兜底价 ¥${m.mev.fallbackPrice}）`, who: '系统已兜底', cls: 'acc' },
  !m.spu && { t: '没有 SPU：不在 WMS 的 SPU 对照表里（要进库才有）', who: '仓管 / 采购', cls: '' },
  !m.spec && { t: '规格缺失', who: '程序员', cls: 'amb' }
].filter(Boolean)

const open = (m) => { if (isPhys.value) { sel.value = m; state2.value = selectionOf(m.key).stage || '未选'; Object.assign(selMeta, { series: selectionOf(m.key).series || '', config: selectionOf(m.key).config || '', region: selectionOf(m.key).region || '', ean: selectionOf(m.key).ean || '', theme: selectionOf(m.key).theme || '' }); Object.assign(mineForm, finalDb.mining[m.key] || { by: '', budget: null, rule: '', valid: '', observe: '' }) } else if (m.kind === 'gap') { toast(m.note) } else if (m.kind === 'game' && !m.pid) { toast('这款游戏还没立项：去「Skill 台账」立项（游戏报错处理）'); location.hash = '#/skills' } else if (m.kind === 'game') location.hash = `#/item/svc/${encodeURIComponent(m.pid)}`; else location.hash = `#/item/${m.kind}/${encodeURIComponent(m.id)}` }
function setStage(s) { state2.value = s; const r = selectionOf(sel.value.key); r.stage = s; r.at = new Date().toISOString().slice(5, 10); toast('选品状态已存：' + s) }
function saveMeta() { Object.assign(selectionOf(sel.value.key), { series: selMeta.series, config: selMeta.config, region: selMeta.region, ean: selMeta.ean }); toast('身份补充已存（演示）') }
function joinTheme() { if (!curTheme.value) return; const r = selectionOf(sel.value.key); r.theme = curTheme.value.week; selMeta.theme = curTheme.value.week; toast('已加入本周主题：' + curTheme.value.theme) }
function saveMining() { if (!mineForm.by.trim()) return toast('先写派给谁采购'); finalDb.mining[sel.value.key] = { ...mineForm, at: new Date().toISOString().slice(5, 10) }; toast('开采决定已存，可直接推进采购') }
function exportCsv() {
  const head = '型号,品牌,大类,品类,规格,分流轨道,闲鱼实爬价,同档兜底价,手册收货底价,在库,选品状态\n'
  const body = models.value.map((m) => [m.name, m.brand, m.big, m.cat, m.specText, m.mev?.trackShort || '', m.price || '', m.mev?.fallbackPrice || '', m.mev?.buyBaseline || '', m.inStock || 0, selectionOf(m.key).stage || '未选'].map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + head + body], { type: 'text/csv;charset=utf-8' })); a.download = '实物选品清单_含规格兜底.csv'; a.click(); toast('已导出当前清单（含分流与兜底价）')
}
async function assign() { try { const r = await post('/demo/tasks', { cat: sel.value.cat === '显示器' ? '显示器' : '手机', req: `调研 ${sel.value.name}：找卖家、核行情、判断能不能采购`, to: to.value, files: [] }); toast(r.tb || '已加入') } catch (e) { toast(e.message) } }
const pbRows = ref([])
fetch('/api/demo/pricebook', { headers: { Authorization: 'Bearer ' + (localStorage.getItem('erp_token') || '') } })
  .then((r) => (r.ok ? r.json() : null))
  .then((d) => { if (d?.items) pbRows.value = d.items })
  .catch(() => {})
function pbMatch(m) {
  if (!m) return null
  const key = (m.model || m.name || '').toLowerCase()
  return pbRows.value.find((r) => r.model && (key.includes(r.model.toLowerCase()) || r.model.toLowerCase().includes(key))) || null
}
function goClean(m) {
  const code = m?.cleanCode || m?.model || m?.name || m?.key
  if (code) location.hash = '#/price-cleaning/' + encodeURIComponent(code)
}
function goBaselineHub() { location.hash = '#/spec-baseline' }
function goVirtNew() { location.hash = '#/virt-new' }
function goVirtIntel() { location.hash = '#/virt-intel' }
</script>

<style scoped>
.sg { padding: 14px 28px 56px; max-width: 1640px; width: 100%; min-width: 0; box-sizing: border-box; }
.head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.head-left { min-width: 0; }
.sg h1 { font-size: 26px; margin: 0 0 2px; letter-spacing: -.02em; }
.eyebrow { margin: 0; font-size: 13px; font-weight: 700; color: var(--acc); }
.sub { margin: 0; color: var(--mute); max-width: 760px; line-height: 1.45; font-size: 13px; }
.srch { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.srch-box input { width: 220px; height: 34px; border: 1px solid var(--line); border-radius: 10px; padding: 0 12px; background: var(--panel); color: var(--ink); font: inherit; font-size: 13px; }
.sg-seg { display: inline-flex; background: var(--soft); padding: 3px; border-radius: 10px; border: 1px solid var(--line); }
.sg-seg button { height: 26px; padding: 0 10px; border-radius: 7px; font-size: 12.5px; font-weight: 700; color: var(--ink2); background: transparent; white-space: nowrap; }
.sg-seg button.on { background: var(--panel); color: var(--ink); box-shadow: var(--sh); }
.sg-menu-wrap { position: relative; }
.sg-popover { position: absolute; right: 0; top: 38px; width: 205px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--sh-up); padding: 6px; display: grid; gap: 2px; z-index: 40; }
.sg-popover button { text-align: left; padding: 8px 10px; border-radius: 8px; background: transparent; color: var(--ink); font-size: 13px; font-weight: 600; }
.sg-popover button:hover { background: var(--soft); }
.gaps { margin: 10px 0 6px; padding: 12px 16px; border-radius: 16px; background: var(--soft); } .gaps.hot { background: var(--amb-soft); } .gh { display: flex; gap: 10px; align-items: baseline; font-size: 14px; flex-wrap: wrap; } .gc { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
.gp { display: inline-flex; align-items: baseline; gap: 6px; padding: 5px 12px; border-radius: 12px; background: var(--panel); font-size: 13px; } .gp b { font-size: 18px; } .gp small { color: var(--mute); font-size: 11.5px; } .gp.red b { color: var(--red); } .gp.grn b { color: var(--grn); } .gp.amb b { color: var(--amb); } .gp.acc b { color: var(--acc); }

.persp-bar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 6px 12px; border-radius: 12px; background: var(--panel); border: 1px solid var(--line); box-shadow: var(--sh); margin: 8px 0; }
.p-lbl { font-size: 12.5px; font-weight: 700; color: var(--mute); margin-right: 4px; }
.p-btn { height: 30px; padding: 0 11px; border-radius: 9px; background: var(--soft); font-size: 12.5px; font-weight: 700; color: var(--ink2); }
.p-btn.on { background: var(--acc); color: #fff; }
.p-jump { margin-left: auto; font-size: 12.5px; font-weight: 700; color: var(--acc); background: var(--acc-soft); padding: 4px 10px; border-radius: 999px; }

.cat-slot-banner { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 10px 16px; border-radius: 14px; background: var(--acc-soft); margin-bottom: 10px; font-size: 13.5px; }
.cat-slot-banner.simple { background: var(--soft); }
.cat-slot-banner div { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.crumb { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin: 4px 0 10px; font-size: 14px; } .crumb button { font-weight: 700; color: var(--acc); padding: 3px 8px; border-radius: 8px; } .crumb button:hover { background: var(--acc-soft); } .crumb span { color: var(--mute); } .dict { margin-left: auto; } .flat-btn { margin-left: 8px; color: var(--ink) !important; }
.grid.g { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; min-width: 0; width: 100%; }
.gcard { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; cursor: pointer; box-shadow: var(--sh); transition: transform .14s ease, border-color .14s ease; display: grid; grid-template-rows: auto 1fr; min-width: 0; }
.gcard:hover { transform: translateY(-2px); border-color: var(--acc); }
.gcard.warn { border-color: var(--red); }
.gc-cover { position: relative; aspect-ratio: 16 / 10; background: #141926; overflow: hidden; }
.gc-cover img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s ease; }
.gcard:hover .gc-cover img { transform: scale(1.03); }
.gc-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,14,24,.18) 0%, rgba(10,14,24,0) 45%, rgba(10,14,24,.72) 100%); pointer-events: none; }
.gc-cnt { position: absolute; top: 9px; left: 9px; padding: 3px 10px; border-radius: 999px; background: rgba(15, 20, 32, .76); backdrop-filter: blur(6px); color: #f8fafc; font-size: 12px; font-weight: 800; border: 1px solid rgba(255,255,255,.15); }
.gc-ok-pill { position: absolute; top: 9px; right: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(22, 163, 74, .88); color: #fff; font-size: 11px; font-weight: 700; }
.gc-warn-pill { position: absolute; top: 9px; right: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(220, 38, 38, .92); color: #fff; font-size: 11px; font-weight: 700; }
.gc-body { padding: 12px 14px 13px; display: grid; gap: 6px; align-content: space-between; min-width: 0; }
.gc-body h3 { margin: 0; font-size: 16px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub2 { margin: 0; font-size: 12.5px; color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gst { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; padding-top: 6px; border-top: 1px dashed var(--line); }
.gc-go { margin-left: auto; font-size: 12px; font-weight: 700; color: var(--acc); white-space: nowrap; }
.facets { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 4px 0 10px; } .facets .lb { color: var(--mute); font-size: 13px; } .facets button { height: 30px; padding: 0 12px; border-radius: 999px; background: var(--soft); font-weight: 600; font-size: 13px; color: var(--ink2); } .facets button.on { background: var(--acc); color: #fff; }
.cnt { margin: 0 0 10px; font-size: 13.5px; } .grid.m { display: grid; grid-template-columns: repeat(auto-fill, minmax(248px, 1fr)); gap: 16px; min-width: 0; width: 100%; } .mcard { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; cursor: pointer; box-shadow: var(--sh); transition: transform .14s ease, border-color .14s ease; } .mcard:hover { transform: translateY(-2px); border-color: var(--acc); }
.mcard.warn-card { outline: 2px solid var(--red); }
.mimg { position: relative; aspect-ratio: 4 / 3; background: var(--soft); } .mimg img { width: 100%; height: 100%; object-fit: cover; display: block; } .mimg.ph { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background: linear-gradient(135deg, var(--soft), var(--acc-soft)); text-align: center; padding: 10px; } .mimg.ph b { font-size: 13px; color: var(--mute); } .mimg.ph span { font-size: 22px; font-weight: 800; letter-spacing: -.02em; word-break: break-all; } .ib { position: absolute; right: 10px; top: 10px; } .mimg.lg { background: linear-gradient(135deg, #f3f4f8, #dfe3ee); display: flex; align-items: center; justify-content: center; } .mimg.lg img { width: 38%; height: auto; object-fit: contain; filter: drop-shadow(0 3px 8px rgba(0, 0, 0, .2)); }
.mbody { padding: 12px 14px 14px; } .mbody h3 { margin: 0 0 8px; font-size: 15.5px; line-height: 1.35; } .mst { display: flex; gap: 5px; flex-wrap: wrap; } .more { text-align: center; margin: 20px 0; } .pad { padding: 20px; }
.mask { position: fixed; inset: 0; z-index: 70; background: rgba(8, 12, 22, .5); display: flex; justify-content: flex-end; } .drawer { width: min(580px, 100%); height: 100%; overflow-y: auto; background: var(--panel); padding: 24px 26px 60px; box-shadow: var(--sh-up); } .dh { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; } .dh h2 { margin: 4px 0 8px; font-size: 24px; } .drawer h4 { margin: 20px 0 8px; font-size: 15px; display: flex; justify-content: space-between; align-items: center; }
.kv { display: grid; grid-template-columns: 78px 1fr; gap: 6px 12px; font-size: 14px; margin: 0; } .kv dt { color: var(--mute); } .kv dd { margin: 0; }
.base-eval-box { padding: 12px 14px; border-radius: 14px; background: var(--soft); display: grid; gap: 8px; }
.base-eval-box.bad { background: var(--red-soft); border: 1px solid var(--red); }
.base-eval-box.hi { background: var(--acc-soft); }
.beb-top { display: flex; gap: 6px; flex-wrap: wrap; }
.beb-warn { margin: 0; font-size: 13px; font-weight: 700; color: var(--red-ink); line-height: 1.5; }
.beb-nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.beb-nums div { padding: 8px 10px; border-radius: 10px; background: var(--panel); display: grid; gap: 2px; }
.beb-nums span { font-size: 11.5px; color: var(--mute); }
.beb-nums b { font-size: 16px; }
.pbox { padding: 12px 16px; border-radius: 14px; background: var(--grn-soft); color: var(--grn-ink); display: grid; gap: 4px; } .pbox > b { font-size: 24px; } .pbox span { font-size: 13px; line-height: 1.5; } .pbox.none { background: var(--red-soft); color: var(--red-ink); } .sm { font-size: 12.5px; }
.idf, .mine { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
.idf label, .mine label { display: grid; gap: 4px; font-size: 12.5px; color: var(--mute); }
.idf input, .mine input { height: 34px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--soft); color: var(--ink); }
.steps { display: flex; gap: 6px; flex-wrap: wrap; } .steps button { height: 34px; padding: 0 14px; border-radius: 10px; background: var(--soft); font-weight: 700; font-size: 13.5px; } .steps button.on { background: var(--acc); color: #fff; } .asg { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; } .asg select { height: 38px; border: 1px solid var(--line); border-radius: 10px; padding: 0 10px; background: var(--soft); color: var(--ink); }
.miss { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 13.5px; } .miss li { display: flex; gap: 8px; align-items: baseline; }
</style>
