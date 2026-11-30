<template>
  <div class="dpage">
    <div class="ph">
      <div>
        <h1>验货标准库 · 爱回收实采 {{ STANDARD_TEMPLATES.length }} 大品类 <Q k="standards" /></h1>
        <p class="sub">逐类剔除回收报价 · 点选成色即传对应实拍凭证 · 主管复核发布锁定历史版本</p>
      </div>
      <div class="row">
        <span class="tag acc">生效品类 {{ STANDARD_TEMPLATES.length }} 类（m.aihuishou.com 现场实采）</span>
        <span class="tag" :class="pendingDraftCount > 0 ? 'amb' : 'grn'">
          {{ pendingDraftCount > 0 ? `! 待主管审核草稿 ${pendingDraftCount} 条` : '✓ 增量草稿已全部审结' }}
        </span>
      </div>
    </div>

    <!-- 1. 爱回收实采 21 品类采集池与分组切换 -->
    <div class="card" style="margin-bottom:14px">
      <div class="ch" style="flex-wrap:wrap;gap:10px">
        <div>
          <h2>爱回收问卷路径采集与「最长超集」基准选定台账</h2>
          <p class="muted" style="font-size:13px">按「手机与穿戴 / 平板电脑办公 / 摄影航拍 / 游戏声学 / DIY家电」五大分组收录全部 {{ STANDARD_TEMPLATES.length }} 个品类，直接复现步入式验货与传凭证要求</p>
        </div>
        <div class="row" style="gap:8px">
          <button class="btn sm" @click="go('inspect', 'directory')">逛全品类目录 ›</button>
          <button class="btn sm pri" @click="go('inspect', curTree.stdId)">去验货台体验「{{ curTree.category }}」 ›</button>
        </div>
      </div>

      <div class="seg" style="margin-bottom:12px;flex-wrap:wrap">
        <button :class="{ on: activeGroup === 'ALL' }" @click="selectGroup('ALL')">
          全部 {{ STANDARD_TEMPLATES.length }} 类
        </button>
        <button
          v-for="grp in AIHUISHOU_CATEGORY_GROUPS"
          :key="grp.id"
          :class="{ on: activeGroup === grp.id }"
          @click="selectGroup(grp.id)"
        >
          {{ grp.icon }} {{ grp.name }} <em>{{ countInGroup(grp.id) }}</em>
        </button>
      </div>

      <div class="superset-grid">
        <div
          v-for="tpl in filteredTemplates"
          :key="tpl.id"
          class="sup-card"
          :class="{ on: curId === tpl.id }"
          @click="curId = tpl.id"
        >
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <b>{{ tpl.category }}</b>
            <span class="tag acc">{{ treeOf(tpl.id).version }}</span>
          </div>
          <div style="display:flex;align-items:baseline;gap:8px;margin:6px 0">
            <span style="font-size:20px;font-weight:800;color:var(--acc)">{{ treeOf(tpl.id).baselineStats.crawledModels }}</span>
            <small style="font-size:12px;color:var(--mute)">款机型归并 · {{ stepSummaryOf(tpl.id) }}</small>
          </div>
          <p style="font-size:12px;color:var(--ink2);line-height:1.45">
            <b>实采基准：</b>{{ treeOf(tpl.id).crawledMeta?.primarySampledModel || tpl.category }}
          </p>
          <p class="muted" style="font-size:11.5px;margin-top:4px;line-height:1.4">
            {{ treeOf(tpl.id).baselineStats.mergedUniqueItems }}
          </p>
        </div>
      </div>
    </div>

    <!-- 2. 当前选中品类完整步骤与选项定义 -->
    <div class="card">
      <div class="ch" style="flex-wrap:wrap;gap:10px">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <h2 style="margin:0">{{ curTree.category }} · 完整步入式检查树与凭证标准</h2>
          <span class="tag acc">{{ curTree.version }}</span>
          <span class="tag dark">{{ curTree.crawledMeta?.sealedBranchSummary }}</span>
        </div>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <span class="muted" style="font-size:12px">来源：{{ curStd.source }} · 采集：{{ curStd.updatedAt }}</span>
          <button class="btn sm pri" @click="go('inspect', curTree.stdId)">进入此品类验货 ›</button>
        </div>
      </div>

      <div class="why-box amb" style="margin-bottom:12px">
        <b>防串版锁死规则（WH02 / G11）：</b>外部采集草稿仅作参考素材，须经仓管主管审核发布后才对新验货单生效；正在检验中的单据继续锁定开单版本，不自动覆盖历史验货记录。
      </div>

      <table class="tbl">
        <thead>
          <tr>
            <th style="width:140px">适用状态分支</th>
            <th style="width:220px">标准检查步骤</th>
            <th>分级选项与瑕疵判定口径（零估价 · 必传凭证）</th>
            <th style="width:130px">对应实拍凭证</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><span class="tag dark">第1步起点分流</span></td>
            <td><b>{{ curTree.entryStep.title }}</b></td>
            <td>{{ curTree.entryStep.options.map(o => o.label).join('  /  ') }}</td>
            <td><span class="tag acc">{{ curTree.entryStep.options[0]?.proofPrompt?.slice(0, 12) || '点选即传' }}…</span></td>
          </tr>
          <tr v-for="st in curTree.sealedSteps" :key="st.key">
            <td><span class="tag amb">原封未拆封分支</span></td>
            <td><b>{{ st.title }}</b></td>
            <td>{{ st.options.map(o => o.label).join('  /  ') }}</td>
            <td><span class="tag amb">防后封UV/克重</span></td>
          </tr>
          <tr v-for="st in curTree.usedSteps" :key="st.key">
            <td><span class="tag acc">常规全检步骤</span></td>
            <td><b>{{ st.title }}</b></td>
            <td>{{ st.options.map(o => o.label).join('  /  ') }}</td>
            <td><span class="tag red">点选即传 ≥1 张</span></td>
          </tr>
          <tr v-if="curTree.multiFaults?.length">
            <td><span class="tag acc">末步异常多选</span></td>
            <td><b>{{ curTree.multiFaultsTitle }}</b></td>
            <td>{{ curTree.multiFaults.map(m => m.label).join(' ； ') }}</td>
            <td><span class="tag red">异常必传截屏</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 3. 外部采集增量草稿（主管人工审核发布池） -->
    <div class="card" style="margin-top:14px">
      <div class="ch">
        <div>
          <h2>外部采集增量修订提议池（仓管主管审核后发布）</h2>
          <p class="muted" style="font-size:13px">采集到爱回收新机型独有测试项时自动对比差异生成提议，未经主管确认绝不自动覆盖线上标准</p>
        </div>
        <span class="tag acc">21 类基准已同步 · 生产定时采集对比管道待挂接</span>
      </div>

      <div class="draft-list">
        <div v-for="d in drafts" :key="d.id" class="draft-row" :class="{ pub: d.status === 'PUBLISHED' }">
          <div>
            <div class="row" style="gap:8px;margin-bottom:6px">
              <span class="tag" :class="d.status === 'PUBLISHED' ? 'grn' : 'amb'">
                {{ d.status === 'PUBLISHED' ? '✓ 已审核发布' : '! 待主管审核' }}
              </span>
              <span class="mono"><b>{{ d.id }}</b></span>
              <span class="tag acc">{{ stdName(d.targetStdId) }}：{{ d.currentVer }} → {{ d.nextVer }}</span>
              <span class="muted" style="font-size:12px">来源：{{ d.crawlSource }}</span>
            </div>
            <div style="font-size:15px;font-weight:600;margin-bottom:4px">{{ d.changeTitle }}</div>
            <p class="muted" style="font-size:13px">
              影响评估：当前在库同品类商品共 <b>{{ d.impactedInStock }} 件</b>（发布后仅新单启用新版本，在办单不串版）。
              <span v-if="d.publishedBy"> · 审核发布人：{{ d.publishedBy }}</span>
            </p>
          </div>

          <div style="flex-shrink:0">
            <Lock
              v-if="d.status !== 'PUBLISHED'"
              :ok="isSupervisor && !locked"
              :reason="locked ? '新同事未完成 3 项练习前禁止操作' : '外部采集草稿须由「仓管主管」人工审核后发布（右上角可切换周卫东体验）'"
              @go="publishStandardDraft(d)"
            >审核通过并升版至 {{ d.nextVer }}</Lock>
            <span v-else class="tag grn">已升版生效</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import { AIHUISHOU_TREES, AIHUISHOU_CATEGORY_GROUPS } from '../data/aihuishouTrees.js'
import {
  store, currentUser, isSupervisor, go, STANDARD_TEMPLATES, publishStandardDraft
} from '../store/warehouseStore.js'

const activeGroup = ref('ALL')
const curId = ref(STANDARD_TEMPLATES[0].id)

const filteredTemplates = computed(() => {
  if (activeGroup.value === 'ALL') return STANDARD_TEMPLATES
  return STANDARD_TEMPLATES.filter(t => t.groupId === activeGroup.value)
})

function countInGroup(grpId) {
  return STANDARD_TEMPLATES.filter(t => t.groupId === grpId).length
}

function selectGroup(grpId) {
  activeGroup.value = grpId
  const list = filteredTemplates.value
  if (list.length && !list.some(t => t.id === curId.value)) {
    curId.value = list[0].id
  }
}

const curStd = computed(() => STANDARD_TEMPLATES.find(s => s.id === curId.value) || STANDARD_TEMPLATES[0])
const curTree = computed(() => AIHUISHOU_TREES[curId.value] || AIHUISHOU_TREES['STD-PHONE'])
const drafts = computed(() => store.data.standardDrafts || [])
const pendingDraftCount = computed(() => drafts.value.filter(d => d.status !== 'PUBLISHED').length)
const locked = computed(() => false)

function treeOf(id) {
  return AIHUISHOU_TREES[id] || AIHUISHOU_TREES['STD-PHONE']
}

function stepSummaryOf(id) {
  const tr = treeOf(id)
  const n = 1 + (tr.usedSteps?.length || 0)
  return tr.multiFaults?.length ? `${n}单选+${tr.multiFaults.length}多选` : `${n}步检验`
}

function stdName(id) {
  const s = STANDARD_TEMPLATES.find(x => x.id === id)
  return s ? s.category : id
}
</script>

<style scoped>
.superset-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.sup-card {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--soft);
  cursor: pointer;
  transition: border-color .15s, background .15s;
}
.sup-card.on {
  border-color: var(--acc);
  background: var(--acc-soft);
  box-shadow: 0 0 0 1px var(--acc);
}
.draft-list { display: flex; flex-direction: column; gap: 12px; }
.draft-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-left: 4px solid var(--amb);
  border-radius: 10px;
  background: var(--panel);
}
.draft-row.pub {
  border-left-color: var(--grn);
}
</style>
