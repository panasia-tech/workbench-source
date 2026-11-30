<template>
  <div class="page ops">
    <header class="head">
      <div><p class="eyebrow">经营 · 交付</p><h1>经营中枢 Gallery<Q k="ops-main" /></h1>
        <p class="sub">群控矩阵、选品与价格、交付与经营全部入口一图直达。</p></div>
      <div class="ops-flt">
        <button v-for="f in CATS" :key="f.k" :class="{ on: cat === f.k }" @click="cat = f.k">{{ f.t }}</button>
        <span class="tag amb">演示数据 · 不写生产</span>
      </div>
    </header>

    <div class="grid">
      <article v-for="c in shownCards" :key="c.k" class="card oc" :class="c.cls" tabindex="0" @click="go(c.k)" @keydown.enter="go(c.k)">
        <div class="oc-cover">
          <img :src="c.cover" :alt="c.t" />
          <div class="oc-scrim"></div>
          <span class="oc-pill">{{ c.groupLabel }}</span>
          <span class="oc-metric"><b>{{ c.n }}</b> {{ c.u }}</span>
        </div>
        <div class="ob">
          <h3><Icon :name="c.icon" /> {{ c.t }}</h3>
          <p>{{ c.d }}</p>
          <div class="oc-foot">
            <span class="muted sm">点击进入工作台</span>
            <span class="go">打开 ›</span>
          </div>
        </div>
      </article>
    </div>

    <section class="card quick">
      <h3>本周要盯的三件事</h3>
      <div class="q"><span class="tag red">价格</span><div><b>采购价格表有 {{ pendingPrice }} 行待核 / 维护中</b><p class="muted">采购参考价与价格清洗已全面联网闭环，两步法人工二审后直接生效。</p></div><button class="btn sm" @click="go('pricebook')">去价格表</button></div>
      <div class="q"><span class="tag amb">交付</span><div><b>{{ pendingCycle ? '下一期 ' + pendingCycle.id + ' 还没交' : '本期已交付' }}</b><p class="muted">周一 09:00；漏跑要写原因和补跑计划。</p></div><button class="btn sm" @click="go('cycles')">去周期</button></div>
      <div class="q"><span class="tag acc">自检</span><div><b>禅道 62 条：{{ closed }} 条 UI 已闭环，{{ external }} 条待外部</b><p class="muted">演示闭环不等于生产完成，逐条看归属。</p></div><button class="btn sm" @click="go('readiness')">去自检</button></div>
    </section>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import Q from './Q.vue'
import Icon from './Icon.vue'
import { finalDb as db } from './demoFinal.js'
import { auditRows } from './auditData.js'

const cat = ref('all')
const CATS = [
  { k: 'all', t: '全部 12' },
  { k: 'gc', t: '群控矩阵' },
  { k: 'sel', t: '选品与价格' },
  { k: 'ops', t: '交付与经营' },
]

const cards = computed(() => [
  { k: 'gc-matrix', cat: 'gc', groupLabel: '群控矩阵', cover: '/img/cat-100/apple_iphone_ipad.jpg', t: 'AdsPower 账号矩阵', d: '全浏览器执行端对账、防发错号软闸、单号主页、动态码与派单均衡。', n: 8, u: '个环境', icon: 'grid', cls: 'acc' },
  { k: 'gc-queue', cat: 'gc', groupLabel: '群控矩阵', cover: '/img/cat-100/bestseller_radar_hot.jpg', t: '群控上下架与联动队列', d: '同号 25 分钟错峰排期、孤品锁单全号联动下架、失败截图重试。', n: 2, u: '单待联动', icon: 'spark', cls: '' },
  { k: 'gc-reprice', cat: 'gc', groupLabel: '群控矩阵', cover: '/img/cat-100/monitor_esports.jpg', t: '在售智能调价复核', d: '按行情+库龄生成涨/降/观察建议，人工确认即下发（零主管审批）。', n: 5, u: '条待复核', icon: 'ledger', cls: '' },
  { k: 'gc-metrics', cat: 'gc', groupLabel: '群控矩阵', cover: '/img/cat-100/dev_automation_skill.jpg', t: '15:30 小铺数据看板', d: '曝光→浏览→询单→支付漏斗、掉流>30%标红、原始截图与日报。', n: '15:30', u: '每日抓拍', icon: 'today', cls: '' },
  { k: 'inquiry', cat: 'ops', groupLabel: '交付与经营', cover: '/img/cat-100/win_mac_setup.jpg', t: '询单与报价', d: '归属、报价版本、有效期、客户接受哪版、丢单原因、订单回原询单。', n: db.inquiries.filter((q) => !['已成交', '已丢单'].includes(q.state)).length, u: '条在跟', icon: 'chat', cls: '' },
  { k: 'cycles', cat: 'ops', groupLabel: '交付与经营', cover: '/img/cat-100/study_materials_pack.jpg', t: '周期交付 / 复盘', d: '每周一期：全量清单、图片快照、原始价格、漏跑补跑与复盘池。', n: db.cycles.filter((c) => c.status !== '已交付' && c.status !== '已补跑').length, u: '期待交', icon: 'today', cls: '' },
  { k: 'price-cleaning', cat: 'sel', groupLabel: '选品与价格', cover: '/img/cat-100/gpu_desktop.jpg', t: '两步法价格清洗', d: '抓拍闲鱼真实快照机器初审 → 人工二审直接生效并上架。', n: Object.keys(db.priceCleaning).length, u: '个待二审', icon: 'ledger', cls: '' },
  { k: 'pricebook', cat: 'sel', groupLabel: '选品与价格', cover: '/img/cat-100/apple_macbook.jpg', t: '采购价格表', d: '参考价、建议报价、授权上限、谈妥价、实付、净成本与版本生效。', n: db.pricebook.filter((r) => ['待核', '维护中'].includes(r.status)).length, u: '行待核', icon: 'ledger', cls: '' },
  { k: 'program', cat: 'ops', groupLabel: '交付与经营', cover: '/img/cat-100/fastfood_drink_voucher.jpg', t: '服务程序化交付', d: '服务包装成卡券 / 预约码：时段、占位、核销、取消释放、回执回订单。', n: db.programs.reduce((n, p) => n + p.booked, 0), u: '单已占', icon: 'ticket', cls: '' },
  { k: 'commission', cat: 'ops', groupLabel: '交付与经营', cover: '/img/cat-100/gift_prepaid_card.jpg', t: '提成账本', d: '成交提成、建卡人分成、上新奖；按订单算，退款扣回。', n: '¥' + db.commission.filter((r) => r.state === '待确认').reduce((s, r) => s + r.amount, 0).toFixed(2), u: '待确认', icon: 'order', cls: '' },
  { k: 'bookoff', cat: 'sel', groupLabel: '选品与价格', cover: '/img/cat-100/tcg_pokemon_cards.jpg', t: 'BOOKOFF 全量库', d: '日本 BOOKOFF 611 万条商品：书名/作者/品类/价格/库存/发售日/图片。', n: '611万', u: '条', icon: 'book', cls: '' },
  { k: 'readiness', cat: 'ops', groupLabel: '交付与经营', cover: '/img/cat-100/cad_engineering_race.jpg', t: '交付自检', d: '禅道 62 条逐条：UI 已闭环 / 已覆盖 / 待外部，点进去看页面。', n: closed.value + '/' + auditRows.length, u: '已闭环', icon: 'skill', cls: 'acc' }
])
const shownCards = computed(() => cat.value === 'all' ? cards.value : cards.value.filter((c) => c.cat === cat.value))
const closed = computed(() => auditRows.filter((r) => r.owner === 'sales-ui').length)
const external = computed(() => auditRows.filter((r) => r.owner !== 'sales-ui').length)
const pendingPrice = computed(() => db.pricebook.filter((r) => ['待核', '维护中'].includes(r.status)).length)
const opsHdr = () => ({ Authorization: 'Bearer ' + (localStorage.getItem('erp_token') || '') })
Promise.all([
  fetch('/api/demo/pricebook', { headers: opsHdr() }).then((r) => (r.ok ? r.json() : null)),
  fetch('/api/demo/commission', { headers: opsHdr() }).then((r) => (r.ok ? r.json() : null)),
  fetch('/api/demo/inquiries', { headers: opsHdr() }).then((r) => (r.ok ? r.json() : null)),
  fetch('/api/price-clean/skus', { headers: opsHdr() }).then((r) => (r.ok ? r.json() : null)),
]).then(([pb, cm, iq, pc]) => {
  if (pb?.items) db.pricebook = pb.items
  if (cm?.items) db.commission = cm.items
  if (iq?.items) db.inquiries = iq.items
  if (pc?.items) db.priceCleaning = Object.fromEntries(pc.items.filter((x) => x.step !== 'active').map((x) => [x.code, x]))
}).catch(() => {})
const pendingCycle = computed(() => db.cycles.find((c) => c.status === '未开始'))
const go = (k) => { location.hash = '#/' + k }
</script>

<style scoped>
.ops { padding: 24px 36px 72px; max-width: 1560px; width: 100%; min-width: 0; box-sizing: border-box; }
.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.eyebrow { margin: 0; font-size: 13px; font-weight: 700; color: var(--acc); }
.ops h1 { font-size: 30px; margin: 4px 0; letter-spacing: -.02em; }
.sub { margin: 0; color: var(--mute); max-width: 720px; line-height: 1.5; font-size: 13.5px; }
.ops-flt { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.ops-flt button { height: 30px; padding: 0 12px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); font-size: 12.5px; font-weight: 700; color: var(--ink2); cursor: pointer; }
.ops-flt button.on { background: var(--acc); color: #fff; border-color: var(--acc); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(268px, 1fr)); gap: 16px; margin-top: 18px; }
.oc { padding: 0; overflow: hidden; display: flex; flex-direction: column; cursor: pointer; border: 1px solid var(--line); border-radius: 16px; transition: transform .14s ease, border-color .14s ease; }
.oc:hover { transform: translateY(-2px); border-color: var(--acc); }
.oc.acc { border-color: var(--acc); }
.oc-cover { position: relative; aspect-ratio: 16 / 9; background: #141926; overflow: hidden; }
.oc-cover img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.oc:hover .oc-cover img { transform: scale(1.03); }
.oc-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,14,24,.15) 0%, rgba(10,14,24,0) 45%, rgba(10,14,24,.8) 100%); pointer-events: none; }
.oc-pill { position: absolute; top: 9px; left: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(15,23,42,.74); color: #f8fafc; font-size: 11px; font-weight: 700; }
.oc-metric { position: absolute; left: 10px; bottom: 8px; color: #fff; font-size: 12.5px; font-weight: 600; }
.oc-metric b { font-size: 20px; font-weight: 800; letter-spacing: -.02em; }
.ob { padding: 12px 15px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; min-width: 0; }
.ob h3 { margin: 0; font-size: 15.5px; display: flex; align-items: center; gap: 7px; }
.ob h3 svg { width: 17px; height: 17px; color: var(--acc); flex: none; }
.ob p { margin: 0; color: var(--mute); font-size: 12.5px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.oc-foot { display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 8px; border-top: 1px dashed var(--line); }
.go { color: var(--acc); font-weight: 700; font-size: 12.5px; white-space: nowrap; }
.quick { margin-top: 18px; } .quick h3 { margin: 0 0 10px; } .q { display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-top: 1px solid var(--line); flex-wrap: wrap; } .q > div { flex: 1; min-width: 220px; } .q b { font-size: 14.5px; } .q p { font-size: 12.5px; margin: 2px 0 0; } .q .btn { margin-left: auto; }
</style>
