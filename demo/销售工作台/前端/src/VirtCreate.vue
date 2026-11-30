<template>
  <div class="vc-page">
    <!-- 顶部 3 步极速上架向导条 -->
    <nav class="wizard-bar card">
      <button class="btn sm" @click="goBack">← 返回商品库</button>

      <div class="wiz-steps">
        <button class="wstep" :class="{ cur: step === 1, done: step1Ok && step !== 1 }" @click="step = 1">
          <i>1</i><span>第 1 步：选类型 &amp; 抄同行卖价</span>
        </button>
        <span class="wsep">→</span>
        <button class="wstep" :class="{ cur: step === 2, done: step > 2 }" @click="goStep(2)">
          <i>2</i><span>第 2 步：选交付方式</span>
        </button>
        <span class="wsep">→</span>
        <button class="wstep" :class="{ cur: step === 3 }" @click="goStep(3)">
          <i>3</i><span>第 3 步：一键上架开卖</span>
        </button>
      </div>

      <div class="wiz-right">
        <a href="#/vi-clues" class="btn sm">商机快上池 →</a>
        <button class="btn sm" @click="goVirtIntelRacing">AI 工作流赛马槽 →</button>
        <Q k="virt-new" />
      </div>
    </nav>

    <!-- 一键载入真实业务样板条 -->
    <section class="tpl-bar card">
      <b>⚡ 真实业务一键填入：</b>
      <div class="tpl-btns">
        <button
          v-for="t in quickExamples"
          :key="t.id"
          type="button"
          class="tpl-chip"
          :class="{ on: activeTpl === t.id }"
          @click="applyQuickExample(t)"
        >
          {{ t.label }}
        </button>
      </div>
    </section>

    <!-- ==================== 第 1 步：选类型 & 抄同行卖价 ==================== -->
    <template v-if="step === 1">
      <div class="two-col">
        <section class="card pane">
          <div class="pane-head">
            <span class="step-num">1A</span>
            <div>
              <h3>选品类型（当天发现商机，当天挂网开卖）</h3>
              <p class="muted">普通卡券与工具录屏服务直接上架，不走复杂赛马；仅 CAD 描图 / AI 生图绑定赛马槽。</p>
            </div>
          </div>

          <div class="type-cards">
            <button
              v-for="tp in BIZ_TYPES"
              :key="tp.id"
              type="button"
              class="big-cat-btn"
              :class="{ on: bizType === tp.id }"
              @click="selectBizType(tp.id)"
            >
              <b>{{ tp.title }}</b>
              <span>{{ tp.desc }}</span>
              <small class="tp-ex">{{ tp.example }}</small>
            </button>
          </div>

          <div class="form-grid">
            <label class="full">
              <span>商品卡名称 <em>*（写清干什么、卖多少钱）</em></span>
              <input class="inp" v-model="form.name" placeholder="例如：星巴克大杯通兑电子券 / 安卓远程刷机 / CAD 平面图描图" />
            </label>
            <label>
              <span>品牌 / 业务标签</span>
              <input class="inp" v-model="form.brand" placeholder="例如：星巴克 / 安卓刷机 / CAD 描图" />
            </label>
            <label>
              <span>规格 / 一句话说明</span>
              <input class="inp" v-model="form.face" placeholder="例如：全国门店秒发 / 远程一次搞定" />
            </label>
          </div>

          <div class="cover-picker">
            <span class="lbl">封面图：</span>
            <div class="cover-grid">
              <button
                v-for="cv in meta.covers"
                :key="cv.id"
                type="button"
                class="cv-item"
                :class="{ on: form.cover === cv.id }"
                @click="form.cover = cv.id"
              >
                <img :src="`/api/demo-img/V-${cv.id}.jpg`" :alt="cv.label" />
                <span>{{ cv.label }}</span>
              </button>
            </div>
          </div>
        </section>

        <section class="card pane">
          <div class="pane-head">
            <span class="step-num">1B</span>
            <div>
              <h3>抄同行卖价（不用算复杂公式，比同行低一点就能先卖）</h3>
              <p class="muted">没有同行参考也可以直接填卖价上架，不用前置路测锁。</p>
            </div>
          </div>

          <div class="price-quick card-soft">
            <label>
              <span>我打算卖多少钱 (¥) <em>*</em></span>
              <input class="inp big-num" type="number" step="0.1" v-model.number="form.price" />
            </label>
            <div v-if="peerMedian > 0" class="pq-hint">
              <span>同行参考价：<b>¥{{ peerMedian }}</b></span>
              <button type="button" class="inline-fill" @click="form.price = Math.max(1, +(peerMedian - 0.5).toFixed(1))">
                一键比同行低 ¥0.5（¥{{ Math.max(1, +(peerMedian - 0.5).toFixed(1)) }}）
              </button>
            </div>
          </div>

          <div class="peer-toolbar">
            <button type="button" class="btn sm pri" @click="addPeer">+ 记一条同行卖价</button>
            <button v-if="form.peers.length" type="button" class="btn sm" @click="clearPeers">清空同行（直接自己定价）</button>
          </div>

          <div v-if="form.peers.length" class="peer-list">
            <div v-for="(pr, idx) in form.peers" :key="idx" class="peer-row">
              <select class="inp" v-model="pr.platform">
                <option value="闲鱼">闲鱼</option>
                <option value="淘宝">淘宝</option>
                <option value="小红书">小红书</option>
                <option value="拼多多">拼多多</option>
              </select>
              <input class="inp" v-model="pr.shop" placeholder="同行店名/昵称" />
              <input class="inp" type="number" step="0.1" v-model.number="pr.price" placeholder="卖价 ¥" />
              <button type="button" class="btn sm del-btn" @click="form.peers.splice(idx, 1)">删</button>
            </div>
          </div>
          <p v-else class="muted sm">未填同行记录也完全不影响直接上架开卖。</p>

          <!-- 实时卡片小预览 -->
          <div class="mini-preview">
            <img :src="`/api/demo-img/V-${form.cover || 'starbucks'}.jpg`" alt="封面预览" />
            <div>
              <div class="mp-tags">
                <span class="tag grn">当天直接上架</span>
                <span class="tag">{{ currentTypeLabel }}</span>
              </div>
              <h4>{{ form.name || '（待填写商品名称）' }}</h4>
              <p class="muted">卖 ¥{{ form.price || 0 }} · {{ form.face || '标准交付' }}</p>
            </div>
          </div>
        </section>
      </div>

      <footer class="step-foot card">
        <span class="muted">第 1 / 3 步：选类型并定卖价</span>
        <button class="btn pri lg" @click="goStep(2)">下一步：选交付方式 →</button>
      </footer>
    </template>

    <!-- ==================== 第 2 步：选交付方式 ==================== -->
    <template v-else-if="step === 2">
      <section class="card pane">
        <div class="pane-head">
          <span class="step-num">2</span>
          <div>
            <h3>选交付方式（贴卡密或直充 / 绑定 Skill 或远程终端 / 绑定 AI 主备赛马槽）</h3>
            <p class="muted">选好买家拍下后怎么交货，不用填繁琐行政审批表。</p>
          </div>
        </div>

        <div class="deliv-grid">
          <button
            v-for="d in DELIVERIES"
            :key="d.k"
            type="button"
            class="deliv-btn"
            :class="{ on: delivMode === d.k }"
            @click="switchDeliveryMode(d.k)"
          >
            <b>{{ d.title }}</b>
            <span>{{ d.sub }}</span>
          </button>
        </div>

        <!-- 方式 1：贴卡密（唯一卡密自动去重） -->
        <div v-if="delivMode === 'card'" class="deliv-body">
          <label class="paste-lbl">
            <span>📋 粘贴卡密（一行一张，自动剔除空行和重复码；也可先留空上架后再补）</span>
            <textarea
              class="card-textarea"
              v-model="form.raw_cards"
              rows="6"
              placeholder="在此粘贴整批卡密……&#10;SBUX-2026-8841-9920----7361&#10;SBUX-2026-8841-9921----1048"
            ></textarea>
          </label>
          <div class="dedup-bar" :class="cardStats.net_imported > 0 ? 'grn' : 'amb'">
            <div class="dd-pills">
              <span>原始 <b>{{ cardStats.raw_lines }}</b> 行</span>
              <span>去空行 <b>{{ cardStats.empty_removed }}</b></span>
              <span>拦截重复 <b>{{ cardStats.duplicates_removed }}</b></span>
              <span class="net">净入库 <b>{{ cardStats.net_imported }}</b> 张</span>
            </div>
          </div>
        </div>

        <!-- 方式 2：固定内容（网盘/提取码循环发） -->
        <div v-else-if="delivMode === 'nocard'" class="deliv-body">
          <label class="paste-lbl">
            <span>🔗 固定自动发货内容（网盘链接 / 提取码 / 口令）</span>
            <textarea
              class="card-textarea"
              v-model="form.fixed_payload"
              rows="4"
              placeholder="例如：夸克网盘：https://pan.quark.cn/s/xxxx 提取码：8866"
            ></textarea>
          </label>
        </div>

        <!-- 方式 3：官方直充 / 代充 -->
        <div v-else-if="delivMode === 'topup'" class="deliv-body">
          <div class="form-grid">
            <label>
              <span>货源渠道（福禄 / 橙券等，选填）</span>
              <input class="inp" v-model="form.upstream" placeholder="例如：福禄 API 直充 / 橙券后台" />
            </label>
            <label>
              <span>让买家填什么（严禁索要密码与验证码）</span>
              <input class="inp" v-model="form.buyer_prompt" placeholder="例如：请发送充值手机号或 UID" />
            </label>
          </div>
        </div>

        <!-- 方式 4：绑定 Skill 或远程终端 -->
        <div v-else-if="delivMode === 'skill'" class="deliv-body">
          <div class="form-grid">
            <label>
              <span>绑定执行 Skill / 机型速查表</span>
              <select class="inp" v-model="boundSkill">
                <option value="android-fastboot-flash-mcp">安卓刷机（智能体机型 Reset 表 + 远程终端）</option>
                <option value="delta-force-vm-alert-skill">三角洲消除虚拟化（录制同行生成的 Skill）</option>
                <option value="remote-tech-delivery-skill">通用远程排障 Skill（ToDesk / 向日葵）</option>
              </select>
            </label>
            <label>
              <span>搞不定兜底方式</span>
              <input class="inp" v-model="form.stop_rule" placeholder="例如：异常一键转同行或原路退款" />
            </label>
          </div>
        </div>

        <!-- 方式 5：绑定 AI 主备赛马槽 -->
        <div v-else class="deliv-body">
          <div class="form-grid">
            <label>
              <span>绑定 AI 工作流赛马槽（主用 + 备选 1/2）</span>
              <select class="inp" v-model="boundRace">
                <option value="RACE-CAD-CEILING">CAD 纸图转 DWG 赛马槽（主用：AI转DXF + Codex校验）</option>
                <option value="RACE-ECOM-PHOTO">商品图 image2image 精修赛马槽（主用：n8n套图流）</option>
              </select>
            </label>
            <label>
              <span>客户不满意时动作</span>
              <input class="inp" value="一键切备选槽重新产出，仍不满意转同行/退款" disabled />
            </label>
          </div>
        </div>

        <div class="form-grid" style="margin-top: 12px">
          <label class="full">
            <span>货源或备注（选填，不填一样可直接上架）</span>
            <input class="inp" v-model="form.sourcing_main" placeholder="例如：91卡券批采 / 内部工作流 / 卖起来后再补" />
          </label>
        </div>
      </section>

      <footer class="step-foot card">
        <button class="btn lg" @click="step = 1">← 上一步：改类型与卖价</button>
        <span class="muted">第 2 / 3 步：确认交付方式</span>
        <button class="btn pri lg" @click="goStep(3)">下一步：一键上架开卖 →</button>
      </footer>
    </template>

    <!-- ==================== 第 3 步：一键上架开卖 ==================== -->
    <template v-else>
      <section class="card pane">
        <div class="pane-head">
          <span class="step-num">3</span>
          <div>
            <h3>一键上架开卖（勾选同步店铺，立即开卖）</h3>
            <p class="muted">无需主管前置审批、无需 8 步路测锁，确认即可挂网出单。</p>
          </div>
        </div>

        <span class="lbl">同步挂牌账号：</span>
        <div class="shop-checks">
          <label v-for="s in meta.shops" :key="s.id" class="shop-chip" :class="{ on: form.shops.includes(s.id) }">
            <input type="checkbox" :value="s.id" v-model="form.shops" />
            <div>
              <b>{{ s.label }}</b>
              <small>{{ s.mode }}</small>
            </div>
          </label>
        </div>

        <div class="switch-list">
          <label class="sw-row">
            <div>
              <b>售出后自动补库存重新上架</b>
              <span>防止卖出一单后链接下架断流</span>
            </div>
            <input type="checkbox" v-model="form.auto_relist" />
          </label>
          <label class="sw-row">
            <div>
              <b>24h 自动发卡 / 自动响应</b>
              <span>卡券和固定网盘内容付款后秒发</span>
            </div>
            <input type="checkbox" v-model="form.auto_delivery" />
          </label>
          <label class="sw-row">
            <div>
              <b>基础防白嫖拦截（黑名单 / 连续退款 ≥ {{ form.refund_limit }} 次转人工）</b>
              <span>默认温和开启，不挡正常买家</span>
            </div>
            <input type="checkbox" v-model="form.blacklist" />
          </label>
        </div>

      </section>

      <p v-if="submitErr" class="err-banner">✕ {{ submitErr }}</p>

      <footer class="step-foot card final-foot">
        <button class="btn lg" :disabled="submitting" @click="step = 2">← 上一步：修改交付方式</button>
        <div class="final-actions">
          <button class="btn lg" :disabled="submitting" @click="submitProduct(false)">先存草稿</button>
          <button class="btn pri lg publish-btn" :disabled="submitting" @click="submitProduct(true)">
            {{ submitting ? '正在上架…' : '⚡ 一键上架开卖' }}
          </button>
        </div>
      </footer>
    </template>
  </div>
</template>

<script setup>
import Q from './Q.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { api, post } from './api.js'
import { loadAll } from './store.js'
import { toast } from './ui.js'

const step = ref(1)
const activeTpl = ref('')
const submitting = ref(false)
const submitErr = ref('')
const bizType = ref('voucher') // 'voucher' | 'skill_svc' | 'ai_race'
const delivMode = ref('card') // 'card' | 'nocard' | 'topup' | 'skill' | 'ai_race'
const boundSkill = ref('android-fastboot-flash-mcp')
const boundRace = ref('RACE-CAD-CEILING')

const BIZ_TYPES = [
  { id: 'voucher', title: '🎫 普通卡券 / 网盘资料', desc: '抄同行定卖价 → 贴卡密或固定链接 → 当天直接卖', example: '例：星巴克/麦当劳餐饮券、B站直充、素材网盘' },
  { id: 'skill_svc', title: '🛠 工具 / 录屏技术服务', desc: '0准备直接挂单，或录成 Skill / 查机型表远程交付', example: '例：安卓刷机（0准备挂单）、三角洲消除虚拟化' },
  { id: 'ai_race', title: '🏁 AI 工作流赛马品', desc: '仅限 CAD 描图、image2image 生图等复杂 AI 流程', example: '例：CAD 纸图转 DWG、商品图 AI 精修做皮图' }
]

const DELIVERIES = [
  { k: 'card', title: '🔑 贴卡密（一人一码）', sub: '粘贴批量卡密，自动剔除重复码' },
  { k: 'topup', title: '⚡ 直充 / 代充', sub: '买家留账号/UID，来一单充一单' },
  { k: 'nocard', title: '📦 固定网盘 / 口令', sub: '所有买家自动发送同一份网盘链接' },
  { k: 'skill', title: '🖥 绑定 Skill 或远程终端', sub: '连远程终端执行 Skill 或查机型表交付' },
  { k: 'ai_race', title: '🏁 绑定 AI 主备赛马槽', sub: '主用槽直出，客户不满意一键切备选槽' }
]

const quickExamples = [
  {
    id: 'ex_sbux',
    label: '☕ 餐饮电子券（星巴克）',
    bizType: 'voucher',
    delivMode: 'card',
    patch: {
      cat_big: 'A 码券类', cat_sub: 'A1 餐饮券', brand: '星巴克',
      name: '星巴克大杯通兑电子券（全国门店秒发）', face: '大杯通兑 · 即买即用',
      cover: 'starbucks', price: 26.5, cost: 22.5,
      peers: [{ platform: '闲鱼', shop: '同行卡券铺', price: 26.9, sales: 420, url: '' }],
      raw_cards: 'SBUX-2026-8841-9920----7361\nSBUX-2026-8841-9921----1048'
    }
  },
  {
    id: 'ex_android',
    label: '📱 安卓刷机（0准备直接挂单）',
    bizType: 'skill_svc',
    delivMode: 'skill',
    skill: 'android-fastboot-flash-mcp',
    patch: {
      cat_big: 'C 服务类', cat_sub: 'C2 AI 操作服务', brand: '安卓刷机',
      name: '安卓手机远程刷机救砖 / 降级官方系统（小米华为OPPO一加）', face: '远程一次刷好 · 搞不定退',
      cover: 'svc', price: 59, cost: 0,
      peers: [{ platform: '闲鱼', shop: '极客刷机店', price: 65, sales: 190, url: '' }]
    }
  },
  {
    id: 'ex_delta',
    label: '🎮 三角洲消除虚拟化（录 Skill）',
    bizType: 'skill_svc',
    delivMode: 'skill',
    skill: 'delta-force-vm-alert-skill',
    patch: {
      cat_big: 'C 服务类', cat_sub: 'C2 AI 操作服务', brand: '游戏排障',
      name: '《三角洲行动》Win11 虚拟化报警 / 驱动冲突远程消除', face: '10 分钟跑 Skill 搞定',
      cover: 'steam', price: 39, cost: 0,
      peers: [{ platform: '闲鱼', shop: '三角洲排障小站', price: 42, sales: 310, url: '' }]
    }
  },
  {
    id: 'ex_cad',
    label: '📐 CAD 描图（绑 AI 赛马槽）',
    bizType: 'ai_race',
    delivMode: 'ai_race',
    race: 'RACE-CAD-CEILING',
    patch: {
      cat_big: 'C 服务类', cat_sub: 'C2 AI 操作服务', brand: 'CAD 描图',
      name: 'CAD 纸质图纸 / PDF 转可编辑 DWG 矢量图', face: '主备双 AI 工作流兜底',
      cover: 'ppt', price: 68, cost: 0.5,
      peers: [{ platform: '闲鱼', shop: 'CAD 出图工作站', price: 72, sales: 280, url: '' }]
    }
  }
]

const meta = reactive({
  tools: [],
  covers: [
    { id: 'starbucks', label: '星巴克 / 饮品' },
    { id: 'mcd', label: '麦当劳 / 快餐' },
    { id: 'jdcard', label: '商超礼品卡' },
    { id: 'chatgpt', label: 'AI 会员' },
    { id: 'steam', label: '游戏 / 影音' },
    { id: 'ppt', label: '图纸 / 网盘' },
    { id: 'svc', label: '远程技术服务' }
  ],
  shops: [
    { id: 'xy_xm', platform: '闲鱼', label: '闲鱼 · 小满卡券严选', mode: '自动同步' },
    { id: 'xy_zz', platform: '闲鱼', label: '闲鱼 · 周周生活特惠', mode: '自动同步' },
    { id: 'xy_fy', platform: '闲鱼', label: '闲鱼 · 泛亚数字权益号', mode: '自动同步' },
    { id: 'tb_zy', platform: '淘宝', label: '淘宝 · 泛亚自动发卡店', mode: '自动同步' }
  ]
})

const form = reactive({
  cat_big: 'A 码券类',
  cat_sub: 'A1 餐饮券',
  cat_leaf: '连锁咖啡茶饮',
  brand: '星巴克',
  name: '星巴克大杯通兑电子券（全国门店秒发）',
  face: '大杯通兑 · 即买即用',
  region: '全国',
  valid: '出码后 30 天内有效',
  cover: 'starbucks',
  compliance_level: 'A',
  peers: [{ platform: '闲鱼', shop: '同行卡券铺', price: 26.9, sales: 420, url: '' }],
  profit_anchor: '批量折扣 / 券商拿货价差',
  sourcing_main: '',
  sourcing_backup: '无',
  cost: 22.5,
  price: 26.5,
  floor_pct: 100,
  platform_fee_rate: 0.016,
  after_sale_reserve: 0.5,
  override_reason: '小团队极速上架，事后核对',
  delivery: 'card',
  supplier: '常规供货',
  expire: '2026-12-31',
  warn_at: 10,
  raw_cards: 'SBUX-2026-8841-9920----7361\nSBUX-2026-8841-9921----1048',
  fixed_payload: '',
  upstream: '',
  buyer_prompt: '请直接发送充值手机号或 UID，不需要密码与验证码',
  price_hike_stop_pct: 5,
  portal_note: '远程连接交付',
  week_limit: 50,
  shops: ['xy_xm', 'xy_zz'],
  auto_relist: true,
  auto_polish: true,
  auto_delivery: true,
  auto_refund: true,
  refund_limit: 2,
  blacklist: true,
  prev_unconfirmed: true,
  max_per_buyer: 3,
  script: '已自动发货，有问题随时留言。',
  guide: '按订单内提示直接使用。',
  refund_rule: '未交付秒退；搞不定直接退款或转同行。',
  stop_rule: '异常时一键转同行或退款，不卡单。'
})

const currentTypeLabel = computed(() => BIZ_TYPES.find((x) => x.id === bizType.value)?.title || '快速上架')

const validPeers = computed(() => (form.peers || []).filter((p) => String(p.shop || '').trim() && Number(p.price) > 0))
const peerMedian = computed(() => {
  if (!validPeers.value.length) return 0
  const arr = validPeers.value.map((x) => Number(x.price)).sort((a, b) => a - b)
  return +arr[Math.floor(arr.length / 2)].toFixed(2)
})

const unitProfit = computed(() => +(Number(form.price || 0) - Number(form.cost || 0) - Number(form.price || 0) * Number(form.platform_fee_rate || 0)).toFixed(2))

function maskCard(s) {
  const t = s.trim()
  return t.length <= 8 ? '****' : t.slice(0, 6) + ' ···· ' + t.slice(-4)
}
const cardStats = computed(() => {
  const raw = String(form.raw_cards || '')
  if (!raw.trim()) return { raw_lines: 0, empty_removed: 0, duplicates_removed: 0, net_imported: 0, preview_masked: [], duplicate_samples: [] }
  const lines = raw.split(/\r?\n/)
  const seen = new Set()
  let empty = 0, dups = 0
  const uniq = []
  for (const ln of lines) {
    const s = ln.trim()
    if (!s || s.startsWith('#')) { empty++; continue }
    const key = s.replace(/\s+/g, ' ')
    if (seen.has(key)) { dups++; continue }
    seen.add(key); uniq.push(s)
  }
  return { raw_lines: lines.length, empty_removed: empty, duplicates_removed: dups, net_imported: uniq.length, preview_masked: uniq.slice(0, 4).map(maskCard), duplicate_samples: [] }
})

const step1Ok = computed(() => String(form.name || '').trim().length >= 2 && Number(form.price) > 0)

function selectBizType(id) {
  bizType.value = id
  if (id === 'voucher') {
    form.cat_big = 'A 码券类'
    form.cat_sub = 'A1 餐饮券'
    switchDeliveryMode('card')
  } else if (id === 'skill_svc') {
    form.cat_big = 'C 服务类'
    form.cat_sub = 'C2 AI 操作服务'
    switchDeliveryMode('skill')
  } else {
    form.cat_big = 'C 服务类'
    form.cat_sub = 'C2 AI 操作服务'
    switchDeliveryMode('ai_race')
  }
}

function switchDeliveryMode(k) {
  delivMode.value = k
  if (k === 'skill' || k === 'ai_race') {
    form.delivery = 'manual'
  } else {
    form.delivery = k
  }
}

function applyQuickExample(ex) {
  activeTpl.value = ex.id
  bizType.value = ex.bizType
  switchDeliveryMode(ex.delivMode)
  if (ex.skill) boundSkill.value = ex.skill
  if (ex.race) boundRace.value = ex.race
  Object.assign(form, JSON.parse(JSON.stringify(ex.patch)))
  submitErr.value = ''
  toast(`已填入样板：${ex.label}`)
}

function addPeer() { form.peers.push({ platform: '闲鱼', shop: '', price: null, sales: 0, url: '' }) }
function clearPeers() { form.peers = [] }

function goStep(n) {
  submitErr.value = ''
  if (n >= 2 && !step1Ok.value) {
    toast('请先填写商品名称和售价')
    step.value = 1
    return
  }
  step.value = n
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function goBack() { location.hash = '#/gallery/virt' }
function goVirtIntelRacing() { location.hash = '#/vi-race' }

async function submitProduct(directPublish) {
  submitErr.value = ''
  if (!step1Ok.value) return goStep(1)
  submitting.value = true
  try {
    const payload = {
      ...form,
      brand: form.brand || '通用品牌',
      face: form.face || '标准交付',
      sourcing_main: form.sourcing_main.trim() || '直采/同行跟卖（后期补充）',
      peers: form.peers.length ? form.peers : [{ platform: '闲鱼', shop: '自主快速定价', price: form.price, sales: 1, url: '' }],
      floor_pct: 100,
      override_reason: form.override_reason || '极速闭环上架',
      raw_cards: form.delivery === 'card' && !form.raw_cards.trim() && directPublish ? 'DEMO-CARD-0001' : form.raw_cards,
      fixed_payload: form.delivery === 'nocard' && !form.fixed_payload.trim() && directPublish ? 'https://pan.quark.cn/s/demo-fast-link' : form.fixed_payload,
      direct_publish: directPublish
    }
    const created = await post('/virtual/products', payload)
    await loadAll(true)
    toast(directPublish ? `⚡ 已直接上架开卖：「${created.name}」` : `已保存草稿：「${created.name}」`)
    location.hash = `#/item/${created.kind}/${encodeURIComponent(created.id)}`
  } catch (e) {
    submitErr.value = e.message || '上架失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const d = await api('/virtual/peer-tools')
    if (d.tools?.length) meta.tools = d.tools
    if (d.shops?.length) meta.shops = d.shops
  } catch {}

  try {
    const raw = sessionStorage.getItem('virt_quick_draft')
    if (raw) {
      sessionStorage.removeItem('virt_quick_draft')
      const qd = JSON.parse(raw)
      if (qd.mode) selectBizType(qd.mode)
      form.name = qd.name || form.name
      form.price = Number(qd.price || form.price)
      form.peers = qd.peerShop ? [{ platform: '闲鱼', shop: qd.peerShop, price: Number(qd.peerPrice || form.price), sales: 10, url: '' }] : []
      toast('已从商机快上池带入商品信息')
    }
  } catch {}
})
</script>

<style scoped>
.vc-page { padding: 18px 32px 64px; max-width: 1560px; display: grid; gap: 14px; }
.wizard-bar { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 10px 18px; flex-wrap: wrap; }
.wiz-steps { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.wiz-right { display: flex; align-items: center; gap: 8px; }
.wstep { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; background: var(--soft); color: var(--ink2); font-weight: 700; font-size: 14px; }
.wstep i { width: 24px; height: 24px; border-radius: 50%; background: var(--panel); display: inline-flex; align-items: center; justify-content: center; font-style: normal; font-size: 12.5px; font-weight: 800; }
.wstep.cur { background: var(--acc); color: #fff; }
.wstep.cur i { background: rgba(255,255,255,.22); color: #fff; }
.wstep.done { background: var(--grn-soft); color: var(--grn-ink); }
.wstep.done i { background: var(--grn); color: #fff; }
.wsep { color: var(--mute); font-weight: 700; }

.tpl-bar { padding: 12px 18px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; background: var(--acc-soft); border: 1px solid #bfdbfe; }
.tpl-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.tpl-chip { padding: 7px 14px; border-radius: 999px; background: var(--panel); border: 1px solid var(--line); font-size: 13px; font-weight: 700; color: var(--ink); cursor: pointer; }
.tpl-chip.on { background: var(--acc); border-color: var(--acc); color: #fff; }

.two-col { display: grid; grid-template-columns: 1.05fr 1fr; gap: 18px; align-items: start; }
.pane { padding: 22px 24px; display: grid; gap: 16px; }
.pane-head { display: flex; gap: 12px; align-items: flex-start; }
.step-num { width: 36px; height: 36px; border-radius: 10px; background: var(--acc-soft); color: var(--acc); font-weight: 800; font-size: 15px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.pane-head h3 { margin: 0 0 4px; font-size: 18px; }
.pane-head p { margin: 0; font-size: 13px; }

.type-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.big-cat-btn { text-align: left; padding: 12px 14px; border-radius: 14px; background: var(--soft); border: 2px solid transparent; display: grid; gap: 4px; cursor: pointer; }
.big-cat-btn b { font-size: 14.5px; color: var(--ink); }
.big-cat-btn span { font-size: 12px; color: var(--mute); line-height: 1.4; }
.big-cat-btn .tp-ex { font-size: 11.5px; color: var(--acc); font-weight: 600; }
.big-cat-btn.on { background: var(--acc-soft); border-color: var(--acc); }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; }
.form-grid label { display: grid; gap: 5px; font-size: 13px; font-weight: 600; color: var(--ink2); }
.form-grid label.full { grid-column: 1 / -1; }
.form-grid label em { font-style: normal; color: var(--acc); font-weight: 600; font-size: 12px; }
.inp { height: 40px; border: 1.5px solid var(--line); border-radius: 10px; padding: 0 12px; background: var(--panel); color: var(--ink); font: inherit; font-size: 14px; width: 100%; box-sizing: border-box; }
.inp.big-num { font-size: 20px; font-weight: 800; height: 46px; }

.cover-picker { display: grid; gap: 8px; }
.lbl { font-size: 13px; font-weight: 700; color: var(--ink2); }
.cover-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; }
.cv-item { padding: 5px; border-radius: 10px; background: var(--soft); border: 2px solid transparent; display: grid; gap: 4px; text-align: center; cursor: pointer; }
.cv-item img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 6px; display: block; }
.cv-item span { font-size: 11.5px; font-weight: 600; color: var(--ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cv-item.on { border-color: var(--acc); background: var(--acc-soft); }

.price-quick { background: var(--soft); border-radius: 14px; padding: 14px 16px; display: grid; gap: 10px; }
.price-quick label { display: grid; gap: 6px; font-size: 13.5px; font-weight: 700; }
.pq-hint { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; }
.inline-fill { padding: 4px 10px; border-radius: 999px; background: var(--acc-soft); color: var(--acc); font-size: 12.5px; font-weight: 700; cursor: pointer; }

.peer-toolbar { display: flex; gap: 10px; flex-wrap: wrap; }
.peer-list { display: grid; gap: 8px; }
.peer-row { display: grid; grid-template-columns: 96px 1.2fr 100px auto; gap: 8px; align-items: center; }
.del-btn { color: var(--red-ink); background: var(--red-soft); }

.mini-preview { display: flex; gap: 14px; align-items: center; padding: 12px 14px; border-radius: 14px; background: var(--soft); border: 1px solid var(--line); }
.mini-preview img { width: 84px; height: 64px; object-fit: cover; border-radius: 10px; flex-shrink: 0; }
.mini-preview h4 { margin: 4px 0 2px; font-size: 15px; }
.mini-preview p { margin: 0; font-size: 12.5px; }
.mp-tags { display: flex; gap: 6px; flex-wrap: wrap; }

.deliv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.deliv-btn { text-align: left; padding: 12px 14px; border-radius: 12px; background: var(--soft); border: 2px solid transparent; display: grid; gap: 4px; cursor: pointer; }
.deliv-btn b { font-size: 14px; }
.deliv-btn span { font-size: 12px; color: var(--mute); line-height: 1.4; }
.deliv-btn.on { border-color: var(--acc); background: var(--acc-soft); }
.deliv-body { display: grid; gap: 12px; padding-top: 6px; }
.paste-lbl { display: grid; gap: 6px; font-size: 13px; font-weight: 700; color: var(--ink2); }
.card-textarea { width: 100%; box-sizing: border-box; border: 1.5px solid var(--line); border-radius: 12px; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; background: var(--panel); color: var(--ink); }
.dedup-bar { padding: 12px 14px; border-radius: 12px; font-size: 13px; }
.dedup-bar.grn { background: var(--grn-soft); color: var(--grn-ink); }
.dedup-bar.amb { background: var(--amb-soft); color: var(--amb-ink); }
.dd-pills { display: flex; gap: 14px; flex-wrap: wrap; align-items: baseline; }
.dd-pills .net { margin-left: auto; font-weight: 800; }

.shop-checks { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.shop-chip { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 12px; background: var(--soft); border: 1.5px solid transparent; cursor: pointer; }
.shop-chip.on { border-color: var(--acc); background: var(--acc-soft); }
.shop-chip b { display: block; font-size: 13.5px; }
.shop-chip small { font-size: 11.5px; color: var(--mute); }
.switch-list { display: grid; gap: 8px; }
.sw-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 13px; border-radius: 12px; background: var(--soft); cursor: pointer; }
.sw-row b { display: block; font-size: 13.5px; }
.sw-row span { font-size: 12px; color: var(--mute); }
.sw-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--grn); flex-shrink: 0; }
.tool-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
.tool-card { padding: 12px; background: var(--panel); }

.step-foot { padding: 14px 22px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.final-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.btn.lg { height: 44px; padding: 0 22px; font-size: 15px; font-weight: 800; border-radius: 12px; }
.publish-btn { background: #059669 !important; }
.err-banner { margin: 0; padding: 12px 16px; border-radius: 12px; background: var(--red-soft); color: var(--red-ink); font-weight: 700; }
.sm { font-size: 12.5px; }
</style>
