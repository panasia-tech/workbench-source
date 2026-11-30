<template>
  <div class="dpage" @click="hdrMoreOpen = false">
    <div class="ph">
      <div>
        <h1>沙盒练习（选修 · 不锁真实操作）<Q k="learn" /></h1>
        <p class="sub">隔离假数据练习台，随时点开练手不改真账；新同事可直接上岗作业</p>
      </div>
      <div class="row">
        <button class="btn pri" @click="go('tutorials')"><Icon name="play" />教程与视频台账</button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button @click="hdrMoreOpen = false; resetPracticeProgress()"><Icon name="refresh" />一键从头再学（只重置练习记录）</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 选修沙盒说明条（无强制门禁阻断） -->
    <div class="why-box grn" style="margin-bottom:14px">
      <b>✓ 已取消新人强制锁：</b>当前账号「{{ currentUser.name }}」可直接操作全部真实入库、打单与发货页面；以下 3 项隔离沙盒供新同事按需练手 <Q k="learn-practice" />。
    </div>

    <!-- 3张交互沙盒练习卡（与销售工作台 Learn.vue 同构） -->
    <div class="p-grid">
      <div v-for="c in cases" :key="c.key" class="card p-card" :class="{ done: stepOf(c.key) >= 3 }">
        <div class="row" style="justify-content:space-between">
          <span class="tag" :class="stepOf(c.key) >= 3 ? 'grn' : 'acc'">
            {{ stepOf(c.key) >= 3 ? '✓ 做完了（3/3）' : `演练进度 ${stepOf(c.key)}/3` }}
          </span>
          <span class="muted" style="font-size:12px">隔离沙盒 · 不动真账</span>
        </div>

        <h2 style="margin-top:10px">{{ c.title }}</h2>
        <p class="muted" style="font-size:13px;margin:6px 0 12px;flex:1">{{ c.desc }}</p>

        <div class="pbar">
          <i :style="{ width: Math.round((stepOf(c.key) / 3) * 100) + '%' }"></i>
        </div>

        <ul class="pts">
          <li v-for="(pt, idx) in c.points" :key="idx">
            <span>{{ stepOf(c.key) > idx ? '✓' : (idx + 1) + '.' }}</span> {{ pt }}
          </li>
        </ul>

        <button class="btn" :class="stepOf(c.key) >= 3 ? '' : 'pri'" style="width:100%;margin-top:12px" @click="openPractice(c.key)">
          {{ stepOf(c.key) >= 3 ? '再练一遍' : (stepOf(c.key) > 0 ? `继续第 ${stepOf(c.key) + 1} 步` : '开始练习') }}
        </button>
      </div>
    </div>

    <!-- 分段实操视频微课库 -->
    <details class="compact-fold" style="margin-top:16px">
      <summary>
        <span>🎬 仓管岗位实操示范短片（6 节分步示范 · 点开按需观看）</span>
        <span class="muted">展开选片 ▾</span>
      </summary>
      <div class="cf-body"><div class="card" style="margin-top:16px">
      <div class="ch">
        <div>
          <h2>各关键工位独立节点视频直达（从 00:00 起播）</h2>
          <p class="muted" style="font-size:13px">每个节点独立成片配专属 Wiki 子页，点击即播真实桌面演示（不跳转长片时间码）</p>
        </div>
      </div>

      <div class="v-grid">
        <div v-for="v in videos" :key="v.title" class="v-card" @click="playVideo(v)">
          <div class="v-icon"><Icon name="play" /></div>
          <div style="flex:1">
            <b>{{ v.title }}</b>
            <p class="muted" style="font-size:12px;margin-top:2px">{{ v.note }}</p>
          </div>
          <span class="tag acc mono">00:00 · {{ v.dur }}</span>
        </div>
      </div>
    </div></div>
    </details>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Q from '../components/Q.vue'
import Icon from '../components/Icon.vue'
import { TUTORIAL_NODES } from '../data/tutorialCatalog.js'
import { store, currentUser, go, openPractice, resetPracticeProgress } from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)

const cases = [
  {
    key: 'case1',
    title: '练习 1：拆封录像与碎屏手机「坏货全检」',
    desc: '演练包裹到台先开顶拍连续录像、检出右上角碎屏后不准停手省测其余项目、回放确认可读后分流入隔离区。',
    points: ['拆封前先开高拍仪连续录制', '碎屏仍把面容/相机/ID锁一次测完', '回放确认非坏片并入异常隔离区']
  },
  {
    key: 'case2',
    title: '练习 2：10分钟货不对版与货钱双轨结案',
    desc: '演练发现 27 寸错发成 24 寸后的 10 分钟三路并发首报、全检完才交快递退回、运费差额 ¥35 核清才结案。',
    points: ['10分钟内拒签+通知采购（催办不重置）', '全量验货完成前禁止把货退走', '网点签收+运费差额核清双清结案']
  },
  {
    key: 'case3',
    title: '练习 3：出库齐套双复核与扫码防串件',
    desc: '演练主机+专用编号附件袋+原盒三件齐套核对、现场模拟扫错同型号串件码被硬拦、买家改址立即暂停退回销售。',
    points: ['核实主机 + 编号附件袋 + 原盒齐套', '机身条码防串件强校验', '发现新增瑕疵或改址立即暂停出库']
  }
]

const videos = [
  { nodeId: 'WH-06', title: '1. 收货：爱回收 100 款跨品类步入式验货与点选传凭证', dur: '01:42', note: '演示 48px 极窄单行顶栏一屏免拖动验货、点选成色立刻高拍/本地上传凭证、原封防后封分支与碎屏继续全检。' },
  { nodeId: 'WH-13', title: '2. 沙盒练习（选修 · 无新人硬锁）与「？」独立帮助', dur: '01:45', note: '演示隔离假数据练手（已取消新人 3 关硬锁，新员工可直接上岗）及各页面蓝色「？」独立帮助。' },
  { nodeId: 'WH-09', title: '3. 历史存量当日清零与 10 秒轮播视频切多店图', dur: '01:22', note: '演示四灯转绿清零老库存，以及拍 10 秒壁纸轮播自动剔废帧分给多闲鱼店。' },
  { nodeId: 'WH-12', title: '4. 10 分钟异常三路首报与货钱双轨/4 项反悔锁', dur: '01:23', note: '演示快递拒签、采购首轮凭证核验、双清核平与折让留货四锁主管解锁。' },
  { nodeId: 'WH-07', title: '5. 波次四码防串件出库与退单红屏拦截归架', dur: '01:19', note: '演示主机 + 附件袋码 + 原盒码 + 机身序列号四码全绿打面单，以及突发退单撕单扫回原架。' },
  { nodeId: 'WH-11', title: '6. 权责分离 10 分钟循环盲盘与激光枪抗金属兜底', dur: '01:21', note: '演示盲盘隐藏账面防假打勾、工位暂借自动对冲、相邻串位纠偏与激光点扫。' }
]

function stepOf(key) {
  return (currentUser.value.steps && currentUser.value.steps[key]) || 0
}

function playVideo(v) {
  const n = TUTORIAL_NODES.find(x => x.nodeId === v.nodeId) || TUTORIAL_NODES[0]
  store.videoModal = {
    title: v.title,
    videoSrc: n?.localVideoUrl || '',
    srtSrc: n?.srtUrl || '',
    wikiUrl: n?.wikiUrl || '',
    videoUrl: n?.videoUrl || '',
    sourceArchiveUrl: n?.sourceArchiveUrl || '',
    humanReviewStatus: n?.humanReviewStatus || '待人工复核',
    note: `${v.note}（独立节点 ${n?.nodeId || v.nodeId} · 00:00 起播）`
  }
}
</script>

<style scoped>
.p-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  align-items: stretch;
}
.p-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-top: 3px solid var(--acc);
}
.p-card.done {
  border-top-color: var(--grn);
}
.pbar {
  height: 8px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
  margin-bottom: 10px;
}
.pbar i {
  display: block;
  height: 100%;
  background: var(--grn);
  transition: width 0.25s ease;
}
.pts {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
  color: var(--ink-2);
}
.pts span {
  font-weight: 700;
  color: var(--acc);
  margin-right: 4px;
}
.p-card.done .pts span { color: var(--grn); }
.v-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.v-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  cursor: pointer;
  background: #fff;
  transition: border-color 0.15s, background 0.15s;
}
.v-card:hover {
  border-color: var(--acc);
  background: var(--acc-soft);
}
.v-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--acc-soft);
  color: var(--acc);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
</style>
