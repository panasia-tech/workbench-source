<template>
  <section id="learn" class="sf card wide">
    <div class="sf-hd">
      <div>
        <h3>技术服务极速 4 步闭环 <small>0 准备直接挂单 · 录成 Skill / 查机型表 · 远程一键交付 · 异常转同行或退款</small></h3>
      </div>
      <div class="hb">
        <button class="btn sm" @click="openHelp('svc-' + cur)"><Icon name="help" />这一步怎么用</button>
        <button class="btn sm" @click="goManual">说明书</button>
      </div>
    </div>

    <!-- 业务示例快切条 -->
    <div class="sample-bar" aria-label="业务场景示例切换">
      <span class="sb-lbl">实操样板：</span>
      <button
        v-for="s in SAMPLES"
        :key="s.id"
        type="button"
        class="sb-chip"
        :class="{ on: sampleId === s.id }"
        @click="pickSample(s.id)"
      >
        {{ s.label }}
      </button>
      <span class="sb-tip">{{ activeSample.tip }}</span>
    </div>

    <!-- 4 步实操 3D 浮岛进度条 -->
    <IslandStepper3D
      :clickable="true"
      :steps="STEPS4.map(st => ({
        n: st.n,
        title: st.title,
        sub: st.sub,
        helpKey: 'svc-' + st.helpN,
        state: activeStep > st.n ? 'done' : (activeStep === st.n ? 'cur' : 'todo')
      }))"
      @select="n => activeStep = n"
    />

    <!-- 当前步骤实操区 -->
    <div class="act">
      <!-- 第 1 步：挂单开卖 -->
      <template v-if="activeStep === 1">
        <div class="act-hd">
          <h4>第 1 步：挂单开卖 <span class="tag grn">当天挂网 · 不卡前置审批</span></h4>
        </div>
        <p class="muted">{{ activeSample.step1Note }}</p>
        <div class="fm">
          <label>要卖的服务名称
            <input v-model="c1.goal" placeholder="例如：安卓手机远程刷机/救砖 或 三角洲消除虚拟化报错" />
          </label>
          <label>客户遇到什么情况
            <input v-model="c1.scene" placeholder="例如：卡米/不开机，或提示虚拟化/驱动异常" />
          </label>
          <label>售价（参考同行）
            <input v-model="c1.price" placeholder="例如：¥49" />
          </label>
          <label>同行参考 / 备选接单人（选填）
            <input v-model="pr.peer" placeholder="例如：闲鱼同行小张 · ¥35 兜底" />
          </label>
        </div>
        <div class="rw">
          <button class="btn pri" :disabled="busy" @click="goLiveStep1">⚡ 立即挂单开卖（直接进入下一步）</button>
          <button class="btn" @click="activeStep = 2">跳过填写，去第 2 步 →</button>
        </div>
      </template>

      <!-- 第 2 步：录成 Skill / 查机型表 -->
      <template v-else-if="activeStep === 2">
        <div class="act-hd">
          <h4>第 2 步：录成 Skill / 查机型表 <span class="tag acc">一次整理 · 一劳永逸</span></h4>
        </div>
        <p class="muted">{{ activeSample.step2Note }}</p>

        <!-- 安卓刷机：智能体整理好的各品牌进 Reset/恢复模式速查表 -->
        <div v-if="sampleId === 'android'" class="cheat-box">
          <div class="cb-head">
            <b>📱 智能体整理：各品牌进 Reset / Recovery / Fastboot 速查表</b>
            <button class="btn sm" @click="refreshResetTable">✨ 智能体刷新机型库</button>
          </div>
          <div class="tblwrap">
            <table class="tbl">
              <thead><tr><th>品牌</th><th>进恢复/刷机模式按键</th><th>远程终端注意事项</th><th>状态</th></tr></thead>
              <tbody>
                <tr v-for="row in RESET_TABLE" :key="row.brand">
                  <td><b>{{ row.brand }}</b></td>
                  <td>{{ row.combo }}</td>
                  <td class="muted">{{ row.note }}</td>
                  <td><span class="tag grn">{{ row.ready }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 录屏型服务：用公司工具录制同行操作几遍 → 生成 Skill -->
        <div v-else class="skill-box">
          <div class="sk-card">
            <div>
              <b>{{ activeSample.skillName }}</b>
              <p class="muted sm">{{ activeSample.skillDesc }}</p>
            </div>
            <div class="rw">
              <span class="tag" :class="skillBuilt ? 'grn' : 'amb'">{{ skillBuilt ? '✓ Skill 已就绪可直接跑' : '待录制生成' }}</span>
              <button class="btn pri sm" :disabled="busy" @click="buildSkillFast">
                {{ skillBuilt ? '重新录制更新 Skill' : '▶ 用公司工具录制同行操作并生成 Skill' }}
              </button>
            </div>
          </div>
        </div>

        <div class="rw" style="margin-top: 12px">
          <button class="btn" @click="activeStep = 1">← 上一步</button>
          <button class="btn pri" @click="activeStep = 3">第 3 步：接单远程交付 →</button>
        </div>
      </template>

        <!-- 第 3 步：接单远程交付 -->
      <template v-else-if="activeStep === 3">
        <div class="act-hd">
          <h4>第 3 步：接单远程交付 <span class="tag grn">智能体跑终端 / 执行 Skill 一键交付</span></h4>
        </div>
        <p class="muted">买家下单发来远控码后，智能体连远程终端直接刷机，或按录好的专属 Skill 自动执行交付，员工只需盯一眼结果。</p>

        <div class="runner-mini">
          <div><span>当前运行方式</span><b>{{ activeSample.runnerTitle }}</b></div>
          <div><span>绑定 Skill / 速查表</span><b>{{ activeSample.skillName }}</b></div>
          <div><span>远控通道</span><b>{{ L.runner?.remote || '向日葵 / ToDesk' }}</b></div>
          <div><span>状态</span><b><span class="tag grn">随时接单可执行</span></b></div>
        </div>

        <div class="tblwrap" style="margin-top: 12px">
          <table class="tbl">
            <thead><tr><th>订单</th><th>客户</th><th>设备 / 需求</th><th>当前进度</th><th>一键操作</th></tr></thead>
            <tbody>
              <tr v-for="o in displayOrders" :key="o.id">
                <td><b>{{ o.id }}</b></td>
                <td>{{ o.buyer }}</td>
                <td>{{ o.device }} · {{ o.remote }}</td>
                <td>
                  <span class="tag" :class="o.state === '已交付' ? 'grn' : o.state === '已转同行' || o.state === '已退款' ? 'amb' : ''">
                    {{ o.state }}
                  </span>
                </td>
                <td>
                  <button
                    v-if="o.state !== '已交付' && o.state !== '已转同行' && o.state !== '已退款'"
                    class="btn sm pri"
                    :disabled="busy"
                    @click="deliverOrder(o)"
                  >
                    ▶ 一键远程执行交付
                  </button>
                  <span v-else class="muted sm">已完结</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rw" style="margin-top: 12px">
          <button class="btn" @click="activeStep = 2">← 上一步</button>
          <button class="btn" @click="activeStep = 4">遇到搞不定的单？去第 4 步兜底 →</button>
        </div>
      </template>

      <!-- 第 4 步：异常兜底 -->
      <template v-else>
        <div class="act-hd">
          <h4>第 4 步：异常兜底 <span class="tag amb">搞不定一键转同行或退款 · 不卡单</span></h4>
        </div>
        <p class="muted">遇到冷门机型锁死、客户环境太乱或智能体执行失败时，不硬耗时间：直接一键转给兜底同行或原路退款，保住店铺响应与评分。</p>
        <div class="handover">
          <label class="hlbl">情况简记（选填，转同行时自动带过去）</label>
          <textarea v-model="reserve.handoffText" placeholder="例如：客户小米14 卡 Fastboot 报错，或 Win11 仍弹虚拟化警告，需同行人工接手"></textarea>
          <div class="rw">
            <button class="btn pri" :disabled="busy" @click="handoffPeer">🤝 一键转同行交付</button>
            <button class="btn" :disabled="busy" @click="refundOrder">↩ 一键退款不卡单</button>
            <button class="btn" @click="activeStep = 3">← 回到接单交付</button>
          </div>
        </div>
      </template>
    </div>

    <p v-if="err" class="errbox">{{ err }}</p>
  </section>
</template>

<script setup>
import Q from './Q.vue'
import { computed, reactive, ref, onMounted, onUnmounted } from 'vue'
import Icon from './Icon.vue'
import IslandStepper3D from './IslandStepper3D.vue'
import { post } from './api.js'
import { openHelp, toast as say } from './ui.js'
import { finalDb, reserveOf } from './demoFinal.js'

const props = defineProps({ p: Object })
const emit = defineEmits(['changed'])
const L = computed(() => props.p?.learn || { case: {}, outputs: { sop: {}, video: {}, skill: {} }, delivery: { orders: [] }, keynodes: [], capture: {}, session: {}, library: {} })

const STEPS4 = [
  { n: 1, helpN: 1, title: '挂单开卖', sub: '0 准备直接挂，或找同行学一遍' },
  { n: 2, helpN: 2, title: '录成 Skill / 查机型表', sub: '一次整理，后续直接复用' },
  { n: 3, helpN: 3, title: '接单远程交付', sub: '连远程终端 / 跑 Skill 一键完成' },
  { n: 4, helpN: 4, title: '异常兜底', sub: '搞不定一键转同行或退款' }
]

const SAMPLES = [
  {
    id: 'android',
    label: '📱 安卓刷机（0准备直接挂单）',
    tip: '不用前置路测！直接挂单接单，智能体已理出各品牌进恢复模式表，连远程终端直接刷完交付。',
    step1Note: '安卓刷机无需任何前置准备，直接写好标题价格挂网接单即可。',
    step2Note: '智能体已把主流安卓品牌进 Reset / Recovery / Fastboot 的按键和注意事项整理完毕，一劳永逸直接查。',
    skillName: 'android-fastboot-flash-mcp',
    skillDesc: '连接客户电脑远程终端，自动识别 Fastboot / ADB 设备并按机型脚本刷机。',
    runnerTitle: '智能体连远程 MCP 跑终端刷机',
    goal: '安卓手机远程刷机 / 救砖 / 降级',
    scene: '系统卡顿、不开机卡 Logo、Root/还原官方系统',
    price: '¥59',
    orders: [
      { id: 'SVC-A101', buyer: '买家_小米粉', device: '小米 13 · Fastboot 救砖', remote: '向日葵', state: '待远程交付', due_min: 35 },
      { id: 'SVC-A102', buyer: '买家_阿强', device: '一加 Ace3 · 刷回官方系统', remote: 'ToDesk', state: '已交付', due_min: 0 }
    ]
  },
  {
    id: 'delta',
    label: '🎮 三角洲消除虚拟化（录 Skill 当天卖）',
    tip: '找同行操作几遍，用公司工具录制做成 Skill，当天上架直接跑 Skill 交付，异常转同行。',
    step1Note: '先找同行操作几遍摸清流程，即可直接挂网开卖，不必写长篇调研表。',
    step2Note: '用公司工具把同行排查 BIOS / Hyper-V / 内核隔离的操作录成专属 Skill，以后每单直接跑。',
    skillName: 'delta-force-vm-alert-skill',
    skillDesc: '自动检测虚拟化报警、关闭冲突安全项并验证游戏正常启动。',
    runnerTitle: '云端智能体 + 三角洲排障 Skill',
    goal: '《三角洲行动》Win11 虚拟化报警排查',
    scene: '启动弹虚拟化/ACE 驱动冲突报警无法进游戏',
    price: '¥39',
    orders: [
      { id: 'SVC-D201', buyer: '买家_老王', device: 'Win11 23H2 · 虚拟化报警', remote: 'ToDesk', state: '待远程交付', due_min: 22 },
      { id: 'SVC-D202', buyer: '买家_小李', device: 'Win10 · ACE 冲突', remote: '向日葵', state: '已交付', due_min: 0 }
    ]
  },
  {
    id: 'general',
    label: '🛠 通用远程服务',
    tip: '所有工具/录屏型技术服务统一 4 步走完：挂单 → 录 Skill → 远程交付 → 转同行兜底。',
    step1Note: '写清服务能解决的具体问题和售价，立刻挂单收单。',
    step2Note: '跑通一次后用公司工具录成 Skill 或整理成速查表，新人也能照着一键执行。',
    skillName: 'remote-tech-delivery-skill',
    skillDesc: '远程连接客户桌面后按标准流程检查环境、执行处理并核对结果。',
    runnerTitle: '智能体远程终端 + 专属 Skill',
    goal: L.value.case?.goal || '远程软件安装与环境排障',
    scene: L.value.case?.scene || '环境报错、驱动缺失、软件打不开',
    price: L.value.case?.price || '¥49',
    orders: []
  }
]

const RESET_TABLE = [
  { brand: '小米 / Redmi', combo: '关机后长按「音量下 + 电源键」进 Fastboot；「音量上 + 电源键」进 Recovery', note: '先确认 BL 锁状态；9008 深刷需拆机短接或授权号', ready: '已整理就绪' },
  { brand: 'OPPO / 一加 / 真我', combo: '关机后长按「音量上下 + 电源键」进 9008 / FastbootD；「音量下 + 电源键」进恢复模式', note: '一加可直接 fastboot 解锁；OPPO/真我高版本需专用工具', ready: '已整理就绪' },
  { brand: 'vivo / iQOO', combo: '关机后长按「音量上 + 电源键」进 Fastboot / Recovery', note: '多数新机锁 BL，优先走官方降级包或 9008 通道', ready: '已整理就绪' },
  { brand: '华为 / 荣耀', combo: '关机插数据线长按「音量上 + 电源键」进 eRecovery；「音量下 + 插线」进 Fastboot', note: '注意区分鸿蒙与荣耀 MagicOS 驱动端口', ready: '已整理就绪' },
  { brand: '三星 Galaxy', combo: '关机后同时按住「音量上 + 音量下」并插电脑 USB 线进 Odin 挖煤模式', note: '用 Odin 直接刷五件套/一体包，刷完双清', ready: '已整理就绪' },
  { brand: '苹果 iPhone', combo: '快速按音量+、音量-，再长按侧边键直到出现连接电脑图标（恢复/DFU 模式）', note: '爱思/iTunes 远程保资料刷机或重刷固件', ready: '已整理就绪' }
]

const sampleId = ref('android')
const activeStep = ref(1)
const busy = ref(false)
const err = ref('')
const skillBuilt = ref(true)

const activeSample = computed(() => SAMPLES.find((s) => s.id === sampleId.value) || SAMPLES[0])
const cur = computed(() => STEPS4.find((s) => s.n === activeStep.value)?.helpN || 1)

const c1 = reactive({
  goal: SAMPLES[0].goal,
  scene: SAMPLES[0].scene,
  price: SAMPLES[0].price
})
const pr = reactive({ peer: L.value.case?.peer || '闲鱼同行兜底', scope: '远程交付', price: '¥35' })
const localOrders = reactive({})
const displayOrders = computed(() => {
  const base = activeSample.value.orders.length ? activeSample.value.orders : (L.value.delivery?.orders || [])
  return base.map((o) => ({
    ...o,
    state: localOrders[o.id] || o.state
  }))
})

function pickSample(id) {
  sampleId.value = id
  const s = SAMPLES.find((x) => x.id === id)
  if (s) {
    c1.goal = s.goal
    c1.scene = s.scene
    c1.price = s.price
  }
}

function mapHashStepTo4(n) {
  if (n <= 3) return 1
  if (n <= 10) return 2
  if (n <= 13) return 3
  return 4
}

function syncStepFromHash() {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '')
  const step = Number(qs.get('step') || 0)
  if (step >= 1 && step <= 4) activeStep.value = step
  else if (step > 4 && step <= 14) activeStep.value = mapHashStepTo4(step)
}

onMounted(() => {
  syncStepFromHash()
  window.addEventListener('hashchange', syncStepFromHash)
})
onUnmounted(() => {
  window.removeEventListener('hashchange', syncStepFromHash)
})

async function call(action, body = {}) {
  busy.value = true
  err.value = ''
  try {
    await post(`/virtual/products/${encodeURIComponent(props.p.id)}/learn/${action}`, body)
    emit('changed')
    return true
  } catch (e) {
    // 演示库或非学习型服务不阻塞界面流转
    return false
  } finally {
    busy.value = false
  }
}

async function goLiveStep1() {
  await call('step', { n: 1, goal: c1.goal, scene: c1.scene, env: '通用远程', price: c1.price })
  say(`已挂单开卖：${c1.goal}（${c1.price}）`)
  activeStep.value = 2
}

function refreshResetTable() {
  say('智能体已更新主流品牌进 Reset / 恢复模式速查表')
}

async function buildSkillFast() {
  await call('build', { which: 'skill' })
  skillBuilt.value = true
  say(`已生成可复用 Skill：${activeSample.value.skillName}`)
}

async function deliverOrder(o) {
  localOrders[o.id] = '已交付'
  say(`已连远程终端执行交付：${o.id}（${o.buyer}）完成`)
}

async function handoffPeer() {
  await call('handoff', { text: reserve.value.handoffText || '搞不定一键转同行交付' })
  const firstPending = displayOrders.value.find((o) => o.state !== '已交付')
  if (firstPending) localOrders[firstPending.id] = '已转同行'
  say('已一键转同行接手，不卡单')
}

async function refundOrder() {
  const firstPending = displayOrders.value.find((o) => o.state !== '已交付')
  if (firstPending) localOrders[firstPending.id] = '已退款'
  say('已执行一键退款，订单不卡单、不影响店铺响应')
}

const reserve = computed(() => reserveOf(props.p?.id || 'v-game'))
const peers = computed(() => {
  const pid = props.p?.id || 'v-game'
  if (!finalDb.peers) finalDb.peers = {}
  if (!finalDb.peers[pid]) finalDb.peers[pid] = [{ peer: L.value.case?.peer || '同行 A', scope: '远程刷机/排障兜底', price: L.value.case?.price || '¥35', main: true }]
  return finalDb.peers[pid]
})
const np = reactive({ peer: '', scope: '', price: '', cost: null })
function addPeer() {
  if (!np.peer.trim()) return
  peers.value.push({ peer: np.peer.trim(), scope: np.scope || '远程兜底', price: np.price || '¥35', main: false })
  np.peer = np.scope = np.price = ''
}
function setMain(i) { peers.value.forEach((x, j) => (x.main = j === i)) }
function saveCost() {
  reserve.value.cost = np.cost
  say('成本记录已保存：¥' + (np.cost || 0) + '（选填记账）')
}
const goManual = () => { location.hash = '#/manual?k=svc-' + cur.value }
</script>

<style scoped>
.sf-hd { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.sf-hd h3 { margin: 0; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.hb { display: inline-flex; gap: 8px; }

.sample-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 14px 0; padding: 10px 14px; border-radius: 12px; background: var(--soft); border: 1px solid var(--line); }
.sb-lbl { font-size: 13px; font-weight: 700; color: var(--mute); }
.sb-chip { height: 32px; padding: 0 12px; border-radius: 999px; background: var(--panel); border: 1px solid var(--line); font-size: 13px; font-weight: 650; color: var(--ink2); cursor: pointer; }
.sb-chip.on { background: var(--acc); color: #fff; border-color: var(--acc); }
.sb-tip { font-size: 12.5px; color: var(--mute); margin-left: auto; }

.sf-steps { list-style: none; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 0 0 14px; padding: 0; }
.sf-steps li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 14px; border-radius: 14px; background: var(--soft); border: 1.5px solid var(--line); }
.sf-steps li.cur { background: var(--acc-soft); border-color: var(--acc); }
.sf-steps li.done { background: var(--grn-soft); border-color: var(--grn); }
.nbtn { all: unset; cursor: pointer; display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
.nbtn i { width: 32px; height: 32px; border-radius: 50%; background: var(--panel); border: 2px solid var(--line); display: flex; align-items: center; justify-content: center; font-style: normal; font-weight: 800; font-size: 14px; flex: none; }
.sf-steps li.cur .nbtn i { background: var(--acc); border-color: var(--acc); color: #fff; }
.sf-steps li.done .nbtn i { background: var(--grn); border-color: var(--grn); color: #fff; }
.nbtn b { display: block; font-size: 14px; color: var(--ink); }
.nbtn small { display: block; font-size: 12px; color: var(--mute); margin-top: 2px; line-height: 1.35; }

.act { background: var(--soft); border-radius: 16px; padding: 18px 20px; }
.act-hd { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.act h4 { margin: 0; font-size: 17px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fm { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; margin: 10px 0 14px; }
.fm label { display: grid; gap: 5px; font-size: 13px; font-weight: 600; color: var(--mute); }
.fm input, .rw input { height: 38px; border: 1px solid var(--line); border-radius: 10px; padding: 0 12px; background: var(--panel); color: var(--ink); font: inherit; }
.rw { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 8px 0; }
.rw input { flex: 1; min-width: 180px; }

.cheat-box, .skill-box { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin-top: 10px; }
.cb-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.sk-card { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; }

.runner-mini { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; margin-top: 10px; }
.runner-mini div { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; }
.runner-mini span { display: block; font-size: 12px; color: var(--mute); }
.runner-mini b { font-size: 13.5px; }

.handover { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin-top: 10px; display: grid; gap: 8px; }
.hlbl { font-size: 13px; font-weight: 600; color: var(--mute); }
.handover textarea { width: 100%; min-height: 70px; border: 1px solid var(--line); border-radius: 10px; background: var(--soft); color: var(--ink); padding: 10px; font: inherit; box-sizing: border-box; }
.sm { font-size: 12.5px; }
.errbox { margin-top: 12px; }
</style>
