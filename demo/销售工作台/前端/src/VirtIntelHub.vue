<template>
  <div class="page vi-page" @click="toolsOpen = false">
    <!-- 顶部单行聚焦页头 -->
    <header class="vi-head">
      <div class="vi-title-row">
        <h1>{{ pageHeading }}<Q :k="helpKeyForView" /></h1>
        <p class="vi-sub">{{ pageSubline }}</p>
      </div>

      <div class="vi-actions" @click.stop>
        <button class="btn pri" @click="onPrimaryAction">{{ primaryLabel }}</button>
        <div class="vi-menu-wrap">
          <button class="btn" @click="toolsOpen = !toolsOpen" aria-label="更多操作">⋯</button>
          <div v-if="toolsOpen" class="vi-pop">
            <button @click="openNewClue(); toolsOpen = false">+ 记一条新线索</button>
            <button @click="openAddGroup(); toolsOpen = false">+ 加一个群或同行</button>
            <button @click="copyAgentPacket(); toolsOpen = false">复制发给 AI 的汇总包</button>
            <button @click="resetDemo(); toolsOpen = false">恢复初始演示数据</button>
          </div>
        </div>
      </div>
    </header>

    <!-- 3 项极简导航条 -->
    <nav class="vi-subnav" aria-label="虚拟业务流程">
      <div class="subnav-tabs">
        <button
          v-for="t in SUB_VIEWS"
          :key="t.k"
          type="button"
          class="sn-tab"
          :class="{ on: activeSubView === t.k }"
          @click="switchView(t.k, t.route)"
        >
          <span>{{ t.label }}</span>
          <em>{{ t.count }}</em>
        </button>
      </div>
      <label class="vi-search">
        <Icon name="search" />
        <input v-model="kw" placeholder="搜业务、关键词、同行名…" />
      </label>
    </nav>

    <!-- ================= 1. 商机快上池 (#/vi-clues / #/vi-listings) ================= -->
    <section v-if="activeTab === 'pool'" class="vi-stage">
      <div class="filter-strip">
        <div class="pills-row">
          <button type="button" class="fchip" :class="{ on: poolMode === 'all' }" @click="poolMode = 'all'">
            全部商机 ({{ filteredClues.length + filteredListings.length }})
          </button>
          <button type="button" class="fchip" :class="{ on: poolMode === 'clues' }" @click="poolMode = 'clues'">
            外部线索 ({{ filteredClues.length }})
          </button>
          <button type="button" class="fchip" :class="{ on: poolMode === 'listings' }" @click="poolMode = 'listings'">
            同行在售 ({{ filteredListings.length }})
          </button>
        </div>
        <div class="strip-right">
          <select v-if="poolMode !== 'listings'" v-model="cluePlat" class="clean-sel" aria-label="线索来源">
            <option v-for="f in CLUE_PLAT_FILTERS" :key="f.k" :value="f.k">{{ f.t }}</option>
          </select>
          <select v-if="poolMode !== 'clues'" v-model="listPlat" class="clean-sel" aria-label="在售平台">
            <option v-for="p in LISTING_PLAT_TABS" :key="p.k" :value="p.k">{{ p.t }}</option>
          </select>
          <span class="strip-price" v-if="poolMode !== 'clues' && comparableStats.median !== null">
            同类中位价 <b>¥{{ comparableStats.median }}</b>
          </span>
        </div>
      </div>

      <!-- 赛道筛选与节点 ? 入口 -->
      <div class="filter-strip">
        <div class="pills-row">
          <button
            v-for="cat in SIMPLE_TRACKS"
            :key="cat.id"
            type="button"
            class="fchip"
            :class="{ on: selectedNode === cat.id }"
            @click="pickNode(cat.id)"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <details class="track-guide-fold">
        <summary>细分赛道与群池操作教程（点开按节点看「？」）</summary>
        <div class="track-guide-strip" aria-label="赛道与群池指南">
          <div class="tg-row">
            <span class="tg-lbl">细分赛道</span>
            <span v-for="t in TRACK_L2_CHIPS" :key="t.helpKey" class="tg-pill" :class="{ on: selectedNode === t.filterKey }">
              <button type="button" class="tg-btn" @click="pickNode(t.filterKey)">{{ t.label }}</button>
              <Q :k="t.helpKey" />
            </span>
          </div>
          <div class="tg-row">
            <span class="tg-lbl">具体线 / 群</span>
            <span v-for="t in TRACK_L3_CHIPS" :key="t.helpKey" class="tg-pill" :class="{ on: selectedNode === t.filterKey || activeGroupHelp === t.helpKey }">
              <button type="button" class="tg-btn" @click="pickTrackOrGroup(t)">{{ t.label }}</button>
              <Q :k="t.helpKey" />
            </span>
          </div>
        </div>
      </details>

      <!-- 商机快上卡片墙：每卡仅 1 个主按钮「⚡ 当天直接上架」，免前置算账直接挂网 -->
      <div v-if="poolCards.length" class="gallery-grid cols-3">
        <article
          v-for="card in poolCards"
          :key="card._uid"
          class="g-card"
          :class="{ sel: (card._type === 'clue' && drawerClue?.id === card.id) || (card._type === 'listing' && drawerListing?.id === card.id) }"
          @click="openPoolItem(card)"
        >
          <div class="g-thumb">
            <img :src="card.image" :alt="card.title" />
            <span class="badge-tl">{{ card.platformLabel }}</span>
            <span v-if="card._type === 'listing' && card.isPeerNew7d" class="badge-tr acc">7天新上</span>
            <span v-else-if="card._type === 'clue'" class="badge-tr">外部线索</span>
          </div>
          <div class="g-body">
            <div v-if="card._type === 'listing'" class="price-row">
              <strong class="p-num">{{ card.priceText }}</strong>
              <span class="unit-pill">{{ card.wantCount || 12 }} 人想要 · {{ card.sellerName }}</span>
            </div>
            <h3>{{ card.title }}</h3>
            <p class="g-summary">{{ card._type === 'clue' ? (card.reusableMethod || card.summary) : (card.deliveryScope || card.description) }}</p>
            <div class="g-foot">
              <span class="foot-track">{{ nodeLabel(card.nodeId) }}</span>
              <button type="button" class="btn sm pri" @click.stop="quickLaunch(card)">
                ⚡ 当天直接上架
              </button>
            </div>
          </div>
        </article>
      </div>
      <div v-else class="empty-card card">当前筛选下还没有商机，点右上角「+ 记一条线索」或切回「全部商机」。</div>
    </section>

    <!-- ================= 2. AI 工作流赛马槽（仅 CAD / 生图等复杂 AI 业务） (#/vi-race) ================= -->
    <section v-else-if="activeTab === 'racing'" class="vi-stage">
      <!-- 醒目范围铁律提示 -->
      <div class="race-scope-banner">
        <div>
          <b>🏁 赛马精准适用范围：</b>
          只有依赖复杂 AI / Agent 工作流的品类（<b>GitHub CAD 描图、image2image 生图/做皮图</b>）才进赛马；
          <b>餐饮券、安卓刷机、三角洲排障不走赛马，直接上架！</b>
        </div>
        <button type="button" class="btn sm" @click="goHash('#/virt-new')">非 AI 品去直接上架 ›</button>
      </div>

      <!-- 切换复杂 AI 工作流赛道 -->
      <div class="filter-strip">
        <div class="pills-row">
          <button
            v-for="r in aiWorkflowRaces"
            :key="r.id"
            type="button"
            class="fchip fchip-media"
            :class="{ on: currentRace?.id === r.id }"
            @click="pickRace(r)"
          >
            <img :src="raceInputThumb(r)" alt="" class="fchip-thumb" />
            <span>{{ r.shortTitle }}</span>
          </button>
        </div>
        <button
          v-if="currentRace"
          type="button"
          class="btn pri"
          @click="switchToBackupAndRerun"
        >
          🔄 客户不满意 → 一键切备选槽重出
        </button>
      </div>

      <template v-if="currentRace">
        <!-- 同一样本输入（配可放大原图） & 当前生效槽位状态 -->
        <div class="race-brief race-brief-visual card">
          <button type="button" class="rb-sample-btn" @click="previewImg = { src: raceInputThumb(currentRace), title: currentRace.inputSample }" title="点击放大查看输入样本">
            <img :src="raceInputThumb(currentRace)" :alt="currentRace.shortTitle" class="rb-sample-img" />
            <span class="rb-zoom">输入样本 · 放大</span>
          </button>
          <div class="rb-main">
            <div class="rb-row">
              <b>同一样本测试：{{ currentRace.inputSample }}</b>
              <Q v-if="currentRace.nodeId === 'cad-trace'" k="cad-trace" />
              <span class="tag grn" style="margin-left: auto">当前主用槽：{{ activeMainCand?.name || '未指定' }}</span>
            </div>
            <p class="muted sm" style="margin: 0">
              同行参考价：{{ currentRace.comparableRef }} ｜ 兜底方案：{{ currentRace.backupPlan }}
            </p>
            <div v-if="rerunBanner" class="rerun-banner">
              ✓ {{ rerunBanner }}
            </div>
          </div>
        </div>

        <!-- 赛马槽位产出图对比墙（16:10 图文 Gallery：主用槽 + 备选 1 + 备选 2） -->
        <div class="cand-grid">
          <article
            v-for="cand in currentRaceCandidates"
            :key="cand.id"
            class="cand-card card"
            :class="slotClass(candSlot(currentRace.id, cand.id))"
          >
            <div class="cand-thumb" @click="previewImg = { src: candThumb(currentRace, cand), title: cand.name }" title="点击放大看该工作流产出效果">
              <img :src="candThumb(currentRace, cand)" :alt="cand.name" />
              <div class="cand-scrim"></div>
              <span class="badge-tl" :class="slotTagClass(candSlot(currentRace.id, cand.id))">
                {{ slotLabel(candSlot(currentRace.id, cand.id)) }}
              </span>
              <span class="badge-tr">⏱ {{ cand.durationMin }} 分钟</span>
              <span class="cand-q-pill">{{ cand.qualityScore || '点击查看大图对比' }}</span>
            </div>

            <div class="cand-body">
              <h3>{{ cand.name }}</h3>
              <div class="out-preview">
                <div class="op-row"><span>工具 / 仓库</span><b>{{ cand.tool }}</b></div>
                <div class="op-row"><span>实测评价</span><span>{{ cand.verdict }}</span></div>
              </div>

              <!-- 槽位指派按钮组 -->
              <div class="slot-actions">
                <button
                  type="button"
                  class="btn sm"
                  :class="{ pri: candSlot(currentRace.id, cand.id) === 'main' }"
                  @click="assignSlot(currentRace.id, cand.id, 'main')"
                >
                  设为主用槽
                </button>
                <button
                  type="button"
                  class="btn sm"
                  :class="{ pri: candSlot(currentRace.id, cand.id) === 'backup1' }"
                  @click="assignSlot(currentRace.id, cand.id, 'backup1')"
                >
                  设为备选 1
                </button>
                <button
                  type="button"
                  class="btn sm"
                  :class="{ pri: candSlot(currentRace.id, cand.id) === 'backup2' }"
                  @click="assignSlot(currentRace.id, cand.id, 'backup2')"
                >
                  设为备选 2
                </button>
                <button
                  type="button"
                  class="btn sm"
                  @click="assignSlot(currentRace.id, cand.id, 'dropped')"
                >
                  淘汰
                </button>
              </div>
            </div>
          </article>
        </div>
      </template>
    </section>

    <!-- ================= 3. 同行与 AI 助手 (#/vi-crm / #/vi-agent / #/crm) ================= -->
    <section v-else class="vi-stage">
      <div class="filter-strip">
        <div class="pills-row">
          <button type="button" class="fchip" :class="{ on: crmSubMode === 'groups' }" @click="crmSubMode = 'groups'">
            我们加的群 ({{ filteredGroups.length }})
          </button>
          <button type="button" class="fchip" :class="{ on: crmSubMode === 'peers' }" @click="crmSubMode = 'peers'">
            盯着的同行 ({{ filteredPeers.length }})
          </button>
          <button type="button" class="fchip" :class="{ on: crmSubMode === 'agent' }" @click="crmSubMode = 'agent'">
            AI 参谋雷达 ({{ filteredBriefs.length }})
          </button>
        </div>
        <div class="strip-right">
          <div class="vi-seg" role="group" aria-label="视图切换" v-if="crmSubMode !== 'agent'">
            <button type="button" :class="{ on: crmView === 'gallery' }" @click="crmView = 'gallery'">Gallery</button>
            <button type="button" :class="{ on: crmView === 'table' }" @click="crmView = 'table'">表格</button>
          </div>
          <button v-if="crmSubMode === 'peers'" type="button" class="btn sm pri" @click="batchCrawlHomes">
            刷新同行店铺上新
          </button>
        </div>
      </div>

      <!-- 多维度赛道筛选条 -->
      <div class="filter-strip">
        <div class="pills-row">
          <button
            v-for="tf in CRM_TRACK_FILTERS"
            :key="tf.k"
            type="button"
            class="fchip"
            :class="{ on: crmTrackFilter === tf.k }"
            @click="crmTrackFilter = tf.k"
          >
            {{ tf.t }}
          </button>
        </div>
      </div>

      <!-- 3A. 我们加的群：16:10 视觉 Gallery + 右侧详情推演抽屉 -->
      <template v-if="crmSubMode === 'groups'">
        <div v-if="crmView === 'gallery'" class="vi-gal-grid cols-3">
          <article
            v-for="g in filteredGroups"
            :key="g.groupId"
            class="vi-gal-card"
            :class="{ sel: drawerGroup?.groupId === g.groupId }"
            @click="drawerGroup = g"
          >
            <div class="vg-thumb">
              <img :src="groupCover(g)" :alt="g.name" />
              <span class="badge-tl">{{ g.groupTier === 'macro_top' ? '大综合交流群' : `专群 · ${nodeLabel(g.nodeId)}` }}</span>
              <span class="badge-tr">
                <i class="dot" :class="g.cursorColor === 'red' ? 'red' : (g.stage === '已合作兜底' || g.cursorColor === 'grn') ? 'grn' : 'amb'" />
                {{ g.groupTier === 'macro_top' ? (g.cursorColor === 'red' ? '断线待补' : '自动收消息') : g.stage }}
              </span>
              <span class="vg-stat-pill">消息 {{ g.totalMessages || 0 }} · 线索 {{ g.routedSlices || 0 }}</span>
            </div>
            <div class="vg-body">
              <h3>
                {{ g.name }}
                <Q v-if="String(g.groupId || g.name).includes('960955831')" k="vi-node-qq-960955831" />
                <Q v-else-if="String(g.groupId || g.name).includes('791889555')" k="vi-node-qq-791889555" />
              </h3>
              <p class="vg-desc">{{ g.supplyQuote || g.backfillNote || '自动过滤闲聊并切出可抄单线索与同行报价。' }}</p>
              <div class="vg-foot">
                <span class="muted sm">更新 {{ shortTime(g.lastCutoff) }}</span>
                <button
                  v-if="g.groupTier === 'macro_top'"
                  type="button"
                  class="btn sm pri"
                  @click.stop="actGroup(g, 'tick')"
                >
                  收一次新消息
                </button>
                <button
                  v-else
                  type="button"
                  class="btn sm"
                  @click.stop="drawerGroup = g"
                >
                  {{ nextStage(g.stage) ? '推进合作 ›' : '看群档案 ›' }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="card" style="padding:0;overflow:hidden">
          <table class="tbl compact-tbl">
            <thead><tr><th>群名称</th><th>类型与归属</th><th>累计消息</th><th>有效线索</th><th>状态</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="g in filteredGroups" :key="g.groupId" style="cursor:pointer" @click="drawerGroup = g">
                <td><b>{{ g.name }}</b></td>
                <td>{{ g.groupTier === 'macro_top' ? '大综合交流群' : nodeLabel(g.nodeId) }}</td>
                <td>{{ g.totalMessages || 0 }} 条</td>
                <td>{{ g.routedSlices || 0 }} 条</td>
                <td>{{ g.stage }}</td>
                <td @click.stop><button type="button" class="btn sm" @click="drawerGroup = g">详情 ›</button></td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- 3B. 盯着的同行：16:10 视觉 Gallery + 右侧店铺抽屉 + 折叠全量卖家图墙 -->
      <template v-else-if="crmSubMode === 'peers'">
        <div v-if="crmView === 'gallery'" class="vi-gal-grid cols-3">
          <article
            v-for="p in filteredPeers"
            :key="p.peerId"
            class="vi-gal-card"
            :class="{ sel: drawerPeer?.peerId === p.peerId }"
            @click="drawerPeer = p"
          >
            <div class="vg-thumb">
              <img :src="peerCover(p)" :alt="p.name" />
              <span class="badge-tl">{{ nodeLabel(p.primaryTrack) }}</span>
              <span class="badge-tr" :class="{ acc: p.watchEnabled }">{{ p.watchEnabled ? '✓ 正在盯新品' : '待盯盘' }}</span>
              <span class="vg-stat-pill">关联 {{ shopsForPeer(p.peerId).length }} 店 · {{ p.roleType }}</span>
            </div>
            <div class="vg-body">
              <h3>{{ p.name }}</h3>
              <p class="vg-desc">{{ p.quoteTerms || p.trustStatus || '跟踪同行最近 7 天上架与价格带变化。' }}</p>
              <div class="vg-foot">
                <span class="muted sm">7天新上 {{ peerNew7dCount(p.peerId) }} 件</span>
                <button
                  type="button"
                  class="btn sm"
                  :class="{ pri: !p.watchEnabled }"
                  @click.stop="togglePeerWatch(p)"
                >
                  {{ p.watchEnabled ? '✓ 已在盯' : '+ 开始盯新品' }}
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="card" style="padding:0;overflow:hidden">
          <table class="tbl compact-tbl">
            <thead><tr><th>同行名称</th><th>主营赛道</th><th>角色</th><th>关联店铺</th><th>状态</th></tr></thead>
            <tbody>
              <tr v-for="p in filteredPeers" :key="p.peerId" style="cursor:pointer" @click="drawerPeer = p">
                <td><b>{{ p.name }}</b></td>
                <td>{{ nodeLabel(p.primaryTrack) }}</td>
                <td>{{ p.roleType }}</td>
                <td>{{ shopsForPeer(p.peerId).length }} 店</td>
                <td>{{ p.watchEnabled ? '✓ 正在盯' : '待盯盘' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <details class="crm-fold">
          <summary>展开全量闲鱼同行店铺图墙（{{ (data.sellers || []).length }} 家实体与服务卖家）</summary>
          <div class="crm-fold-body">
            <div class="vi-gal-grid cols-4">
              <article v-for="(s, idx) in (data.sellers || []).slice(0, 12)" :key="s.sellerId" class="vi-gal-card mini">
                <div class="vg-thumb">
                  <img :src="sellerThumb(s, idx)" :alt="s.sellerName" />
                  <span class="badge-tl">在售 {{ s.listedCount }} 件</span>
                  <span class="badge-tr">{{ s.homeCollectionStatus }}</span>
                </div>
                <div class="vg-body">
                  <h3>{{ s.sellerName }}</h3>
                  <p class="vg-desc">{{ s.sampleTitles?.[0] || '高周转同类商品在售中' }}</p>
                </div>
              </article>
            </div>
          </div>
        </details>
      </template>

      <!-- 3C. AI 参谋：16:10 情报线索 Gallery + 右侧自然语言派任务 -->
      <template v-else>
        <div class="agent-grid">
          <div class="ag-gal-grid">
            <article
              v-for="b in filteredBriefs"
              :key="b.briefId"
              class="vi-gal-card"
              :class="{ sel: drawerBrief?.briefId === b.briefId }"
              @click="drawerBrief = b"
            >
              <div class="vg-thumb">
                <img :src="briefCover(b)" :alt="b.title" />
                <span class="badge-tl">{{ nodeLabel(b.nodeId) }}</span>
                <span class="badge-tr" :class="{ acc: b.status === '待决策' }">{{ b.status }}</span>
                <span class="vg-stat-pill">{{ b.createdAt }}</span>
              </div>
              <div class="vg-body">
                <h3>{{ b.title }}</h3>
                <p class="vg-desc">{{ b.recommendedAction }}</p>
                <div class="vg-foot">
                  <button v-if="b.status === '待决策'" type="button" class="txt-act" @click.stop="actAgentBrief(b, '已采纳执行')">标为已处理</button>
                  <span v-else class="muted sm">✓ 已处理</span>
                  <button type="button" class="btn sm pri" @click.stop="quickLaunchFromBrief(b)">⚡ 当天直接上架</button>
                </div>
              </div>
            </article>
          </div>

          <aside class="ag-side">
            <div class="card ag-box">
              <h3>让 AI 帮我多查查</h3>
              <label>查哪个业务
                <select v-model="grokTask.nodeId">
                  <option value="cad-trace">CAD 画图</option>
                  <option value="ecom-photo">AI 商品图</option>
                  <option value="dining-double">餐饮电子券</option>
                  <option value="delta-force">游戏排障</option>
                </select>
              </label>
              <label>你想知道什么（写人话就行）
                <textarea v-model="grokTask.prompt" rows="4" placeholder="例如：帮我看看闲鱼上卖 CAD 消防图纸的几家店，他们卖多少钱、我们能不能跟着卖？"></textarea>
              </label>
              <button type="button" class="btn pri" @click="submitGrokTask">发给 AI 去查</button>
            </div>
          </aside>
        </div>
      </template>
    </section>

    <!-- ================= 右侧浮层滑出抽屉 ================= -->
    <div v-if="drawerClue" class="slide-mask" @click.self="drawerClue = null">
      <aside class="slide-panel">
        <div class="dr-head">
          <b>线索详情</b>
          <button type="button" class="btn sm" @click="drawerClue = null">关闭</button>
        </div>
        <img class="dr-img" :src="drawerClue.image" :alt="drawerClue.title" />
        <h3>{{ drawerClue.title }}</h3>
        <p class="muted sm">{{ drawerClue.author }} · {{ drawerClue.date }}</p>
        <dl class="kv compact">
          <dt>怎么赚钱</dt><dd>{{ drawerClue.reusableMethod }}</dd>
          <dt>还差什么</dt><dd>{{ drawerClue.openQuestions }}</dd>
          <dt>归到哪类</dt>
          <dd>
            <div class="triage-row">
              <select v-model="triageTarget">
                <option value="cad-trace">CAD 画图</option>
                <option value="ecom-photo">AI 商品图</option>
                <option value="dining-double">餐饮电子券</option>
                <option value="delta-force">游戏排障</option>
                <option value="pending-triage">先放待归类</option>
              </select>
              <button type="button" class="btn sm" @click="saveClueTriage(drawerClue)">改分类</button>
            </div>
          </dd>
        </dl>
        <p class="unrev-note">⚠ 此内容未经过审查：网上或群里看来的做法，直接试或当天挂单测。</p>
        <div class="dr-acts">
          <button type="button" class="btn pri" @click="quickLaunch(drawerClue)">⚡ 当天直接上架</button>
          <a v-if="drawerClue.sourceUrl && drawerClue.sourceUrl.startsWith('http')" :href="drawerClue.sourceUrl" target="_blank" rel="noopener" class="btn">看原帖（未审查）↗</a>
        </div>
      </aside>
    </div>

    <div v-if="drawerListing" class="slide-mask" @click.self="drawerListing = null">
      <aside class="slide-panel">
        <div class="dr-head">
          <b>同行商品详情</b>
          <button type="button" class="btn sm" @click="drawerListing = null">关闭</button>
        </div>
        <img class="dr-img sq" :src="drawerListing.image" :alt="drawerListing.title" />
        <h3>{{ drawerListing.title }}</h3>
        <div class="dr-price-bar">
          <strong>{{ drawerListing.priceText }}</strong>
          <span class="muted sm">{{ drawerListing.sellerName }}（{{ drawerListing.platformLabel }}）</span>
        </div>
        <dl class="kv compact">
          <dt>交付内容</dt><dd>{{ drawerListing.deliveryScope }}</dd>
          <dt>同组比价</dt><dd>{{ drawerListing.comparableGroup }}</dd>
          <dt>商品说明</dt><dd>{{ drawerListing.description }}</dd>
        </dl>
        <details v-if="drawerListing.observations?.length" class="dr-fold">
          <summary>历史价格记录（{{ drawerListing.observations.length }} 条）</summary>
          <div v-for="(ob, idx) in drawerListing.observations" :key="idx" class="ob-row">
            <b>{{ ob.price }}</b> · {{ ob.status }} · <span class="muted">{{ ob.time }}</span>
          </div>
        </details>
        <p class="unrev-note">⚠ 此内容未经过审查：外部商品仅供参考。</p>
        <div class="dr-acts">
          <button type="button" class="btn pri" @click="quickLaunch(drawerListing)">⚡ 照这个价当天直接上架</button>
          <a v-if="drawerListing.itemUrl" :href="drawerListing.itemUrl" target="_blank" rel="noopener" class="btn">原商品页 ↗</a>
        </div>
      </aside>
    </div>

    <!-- 右侧抽屉：群档案与推进 -->
    <div v-if="drawerGroup" class="slide-mask" @click.self="drawerGroup = null">
      <aside class="slide-panel">
        <div class="dr-head">
          <b>群与渠道档案</b>
          <button type="button" class="btn sm" @click="drawerGroup = null">关闭</button>
        </div>
        <img class="dr-img" :src="groupCover(drawerGroup)" :alt="drawerGroup.name" />
        <h3>{{ drawerGroup.name }}</h3>
        <div class="crm-nums">
          <div><span>累计消息</span><b>{{ drawerGroup.totalMessages || 0 }} 条</b></div>
          <div><span>挑出线索</span><b>{{ drawerGroup.routedSlices || 0 }} 条</b></div>
          <div><span>当前阶段</span><b>{{ drawerGroup.stage }}</b></div>
        </div>
        <p class="crm-note">{{ drawerGroup.supplyQuote || drawerGroup.backfillNote || '自动从群聊里筛选报价、接单样本和同行切入点。' }}</p>
        <div v-if="drawerGroup.groupTier === 'macro_top'" class="dr-acts">
          <button type="button" class="btn pri" @click="actGroup(drawerGroup, 'tick')">收一次新消息</button>
        </div>
        <div v-else-if="nextStage(drawerGroup.stage)" style="display:grid;gap:8px">
          <input v-model="groupNotes[drawerGroup.groupId]" class="clean-inp" placeholder="写一句试单或报价（≥4字）" />
          <button type="button" class="btn pri" @click="actGroup(drawerGroup, 'advance')">
            推进到「{{ nextStage(drawerGroup.stage) }}」
          </button>
        </div>
      </aside>
    </div>

    <!-- 右侧抽屉：同行店铺与在售监控 -->
    <div v-if="drawerPeer" class="slide-mask" @click.self="drawerPeer = null">
      <aside class="slide-panel">
        <div class="dr-head">
          <b>同行店铺详情</b>
          <button type="button" class="btn sm" @click="drawerPeer = null">关闭</button>
        </div>
        <img class="dr-img" :src="peerCover(drawerPeer)" :alt="drawerPeer.name" />
        <h3>{{ drawerPeer.name }}</h3>
        <p class="muted sm">主做 {{ nodeLabel(drawerPeer.primaryTrack) }} · {{ drawerPeer.roleType }}</p>
        <p class="crm-note">{{ drawerPeer.quoteTerms || drawerPeer.trustStatus }}</p>
        <div class="shop-list">
          <div v-for="sh in shopsForPeer(drawerPeer.peerId)" :key="sh.shopId" class="shop-row">
            <div>
              <b>{{ sh.shopName }}</b>
              <small>在售 {{ sh.listedCount }} 件 · 近7天新上 {{ sh.new7dCount }} 件</small>
            </div>
            <button v-if="sh.homeStatus.includes('待')" type="button" class="btn sm" @click="crawlOneShop(sh.shopId)">看店里上新</button>
            <span v-else class="muted sm">已同步</span>
          </div>
        </div>
        <div class="dr-acts">
          <button type="button" class="btn pri" @click="togglePeerWatch(drawerPeer)">
            {{ drawerPeer.watchEnabled ? '✓ 正在盯新品（点击暂停）' : '+ 开始盯新品' }}
          </button>
        </div>
      </aside>
    </div>

    <!-- 右侧抽屉：AI 参谋情报详情 -->
    <div v-if="drawerBrief" class="slide-mask" @click.self="drawerBrief = null">
      <aside class="slide-panel">
        <div class="dr-head">
          <b>AI 参谋情报详情</b>
          <button type="button" class="btn sm" @click="drawerBrief = null">关闭</button>
        </div>
        <img class="dr-img" :src="briefCover(drawerBrief)" :alt="drawerBrief.title" />
        <h3>{{ drawerBrief.title }}</h3>
        <p class="muted sm">{{ nodeLabel(drawerBrief.nodeId) }} · {{ drawerBrief.status }} · {{ drawerBrief.createdAt }}</p>
        <p class="crm-note">{{ drawerBrief.summary }}</p>
        <p class="ag-act-txt"><b>建议怎么干：</b>{{ drawerBrief.recommendedAction }}</p>
        <div class="dr-acts">
          <button type="button" class="btn pri" @click="quickLaunchFromBrief(drawerBrief)">⚡ 当天直接上架</button>
          <button v-if="drawerBrief.status === '待决策'" type="button" class="btn" @click="actAgentBrief(drawerBrief, '已采纳执行'); drawerBrief = null">标为已处理</button>
        </div>
      </aside>
    </div>

    <!-- 图片大图预览浮层 -->
    <div v-if="previewImg" class="img-lightbox" @click="previewImg = null">
      <div class="lb-box card" @click.stop>
        <div class="dr-head">
          <b>{{ previewImg.title }}</b>
          <button type="button" class="btn sm" @click="previewImg = null">关闭</button>
        </div>
        <img :src="previewImg.src" :alt="previewImg.title" />
      </div>
    </div>

    <!-- 弹窗：记线索 -->
    <div v-if="clueModal" class="vi-modal-bg" @click.self="clueModal = false">
      <div class="vi-modal card">
        <div class="dr-head"><h3>记一条新线索</h3><button type="button" class="btn sm" @click="clueModal = false">取消</button></div>
        <div class="form-grid">
          <label class="fg-wide">标题 *<input v-model="newClue.title" placeholder="例如：某博主分享照片转 CAD 方法" /></label>
          <label>哪里看到的
            <select v-model="newClue.platform">
              <option value="X">推特 / 外网</option>
              <option value="QQ">QQ 群里</option>
              <option value="Web">小红书 / 网页</option>
              <option value="Workflow">现成工具流程</option>
            </select>
          </label>
          <label>归到哪个业务
            <select v-model="newClue.nodeId">
              <option value="cad-trace">CAD 画图</option>
              <option value="ecom-photo">AI 商品图</option>
              <option value="dining-double">餐饮电子券</option>
              <option value="delta-force">游戏排障</option>
              <option value="pending-triage">先放待归类</option>
            </select>
          </label>
          <label class="fg-wide">原链接或群消息 *<input v-model="newClue.sourceUrl" placeholder="贴链接或写了哪条群消息" /></label>
          <label class="fg-wide">简短记一下怎么做<textarea v-model="newClue.summary" rows="3" placeholder="买家给什么、我们交什么、大概卖多少"></textarea></label>
        </div>
        <div class="calc-acts"><button type="button" class="btn pri" @click="submitNewClue">保存</button></div>
      </div>
    </div>

    <!-- 弹窗：加群/加同行 -->
    <div v-if="groupModal" class="vi-modal-bg" @click.self="groupModal = false">
      <div class="vi-modal card">
        <div class="dr-head"><h3>加一个群或合作渠道</h3><button type="button" class="btn sm" @click="groupModal = false">取消</button></div>
        <div class="form-grid">
          <label class="fg-wide">群名或同行名字 *<input v-model="newGroup.name" placeholder="例如：CAD 画图接单群" /></label>
          <label>这个群是干嘛的
            <select v-model="newGroup.groupTier">
              <option value="macro_top">什么都聊的大群</option>
              <option value="vertical_sub">专门做某一项或接外包</option>
            </select>
          </label>
          <label>对应业务
            <select v-model="newGroup.nodeId">
              <option value="general-groups">大群总池</option>
              <option value="cad-trace">CAD 画图</option>
              <option value="ecom-photo">AI 商品图</option>
              <option value="dining-double">餐饮电子券</option>
              <option value="delta-force">游戏排障</option>
            </select>
          </label>
          <label class="fg-wide">报价或备注<input v-model="newGroup.supplyQuote" placeholder="如：复杂施工图 ¥140/套" /></label>
        </div>
        <div class="calc-acts"><button type="button" class="btn pri" @click="submitNewGroup">保存</button></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import Q from './Q.vue'
import Icon from './Icon.vue'
import { cloneSeed } from './virtIntelData.js'
import { toast } from './ui.js'

const props = defineProps({ routeMode: { type: String, default: 'virt-intel' } })

const LS_KEY = 'panasia_virt_intel_offline_v2'
const SLOT_LS_KEY = 'panasia_ai_race_slots_v1'
const data = reactive({ ...cloneSeed(), crmPeers: [], crmPeerShops: [], crmGroups: [], agentBriefs: [] })
const activeTab = ref('pool') // 'pool' | 'racing' | 'crm_agent'
const poolMode = ref('all') // 'all' | 'clues' | 'listings'
const crmSubMode = ref('groups') // 'groups' | 'peers' | 'agent'
const crmView = ref('gallery') // 'gallery' | 'table'
const crmTrackFilter = ref('all')
const selectedNode = ref('all')
const kw = ref('')
const cluePlat = ref('all')
const listPlat = ref('all')
const drawerClue = ref(null)
const drawerListing = ref(null)
const drawerGroup = ref(null)
const drawerPeer = ref(null)
const drawerBrief = ref(null)
const previewImg = ref(null)
const triageTarget = ref('cad-trace')
const clueModal = ref(false)
const groupModal = ref(false)
const toolsOpen = ref(false)
const groupNotes = reactive({})
const rerunBanner = ref('')

// AI 工作流赛马槽位状态：{ [raceId]: { [candId]: 'main' | 'backup1' | 'backup2' | 'dropped' } }
const slotAssign = reactive({})
try {
  const savedSlots = JSON.parse(localStorage.getItem(SLOT_LS_KEY) || '{}')
  Object.assign(slotAssign, savedSlots)
} catch {}

const SIMPLE_TRACKS = [
  { id: 'all', label: '全部' },
  { id: 'cad-trace', label: 'CAD 画图' },
  { id: 'ecom-photo', label: 'AI 商品图' },
  { id: 'dining-double', label: '餐饮电子券' },
  { id: 'delta-force', label: '游戏排障' },
  { id: 'pending-triage', label: '待归类' },
]

const TRACK_L2_CHIPS = [
  { helpKey: 'vi-node-ai-service', label: 'AI 操作服务', filterKey: 'cad-trace' },
  { helpKey: 'vi-node-local-voucher', label: '本地生活票券', filterKey: 'dining-double' },
  { helpKey: 'vi-node-remote-tech', label: '远程技术服务', filterKey: 'delta-force' },
  { helpKey: 'vi-node-general-groups', label: '综合群与待分拣', filterKey: 'pending-triage' },
]

const TRACK_L3_CHIPS = [
  { helpKey: 'cad-trace', label: 'CAD 描图改图', filterKey: 'cad-trace' },
  { helpKey: 'vi-node-ecom-photo', label: 'AI 电商商图', filterKey: 'ecom-photo' },
  { helpKey: 'vi-node-dining-double', label: '餐饮双人电子券', filterKey: 'dining-double' },
  { helpKey: 'vi-node-delta-force', label: '三角洲排障线', filterKey: 'delta-force' },
  { helpKey: 'vi-node-qq-960955831', label: '交流群 960955831', filterKey: 'all', tab: 'crm' },
  { helpKey: 'vi-node-qq-791889555', label: '资料二群 791889555', filterKey: 'all', tab: 'crm' },
  { helpKey: 'vi-node-pending-triage', label: '待归类拦截池', filterKey: 'pending-triage' },
]
const activeGroupHelp = ref('')

const CLUE_PLAT_FILTERS = [
  { k: 'all', t: '全部来源' },
  { k: 'X', t: '推特 / 外网' },
  { k: 'Web', t: '小红书 / 网页' },
  { k: 'QQ', t: '群里切片' },
  { k: 'Workflow', t: '现成工具流程' },
]

const LISTING_PLAT_TABS = [
  { k: 'all', t: '全部平台' },
  { k: 'xianyu', t: '闲鱼' },
  { k: 'xhs', t: '小红书' },
  { k: 'taobao', t: '淘宝' },
  { k: 'new7d', t: '7天新上' },
]

const newClue = reactive({ title: '', platform: 'X', nodeId: 'cad-trace', evidenceLevel: 'self_claimed', sourceUrl: '', summary: '' })
const newGroup = reactive({ name: '', groupTier: 'macro_top', nodeId: 'general-groups', platform: 'QQ', supplyQuote: '', note: '' })
const grokTask = reactive({ nodeId: 'cad-trace', prompt: '' })
const currentRace = ref(null)

const ROUTE_NODE_FILTER_MAP = {
  'ai-service': 'cad-trace',
  'local-voucher': 'dining-double',
  'remote-tech': 'delta-force',
  'general-groups': 'pending-triage',
}

function applyRouteMode(mode) {
  const qs = new URLSearchParams((location.hash.split('?')[1] || ''))
  if (mode === 'vi-clues') {
    activeTab.value = 'pool'
    poolMode.value = 'clues'
  } else if (mode === 'vi-listings') {
    activeTab.value = 'pool'
    poolMode.value = 'listings'
  } else if (mode === 'vi-crm' || mode === 'crm') {
    activeTab.value = 'crm_agent'
    crmSubMode.value = qs.get('sub') === 'peers' ? 'peers' : 'groups'
  } else if (mode === 'vi-agent') {
    activeTab.value = 'crm_agent'
    crmSubMode.value = 'agent'
  } else if (mode === 'vi-race') {
    activeTab.value = 'racing'
  } else {
    const qtab = qs.get('tab')
    if (qtab === 'channels' || qtab === 'crm') {
      activeTab.value = 'crm_agent'
      crmSubMode.value = 'groups'
    } else if (qtab === 'agent') {
      activeTab.value = 'crm_agent'
      crmSubMode.value = 'agent'
    } else if (qtab === 'racing') {
      activeTab.value = 'racing'
    } else if (qtab === 'listings') {
      activeTab.value = 'pool'
      poolMode.value = 'listings'
    } else {
      activeTab.value = 'pool'
      poolMode.value = 'all'
    }
  }
  const nParam = qs.get('node')
  if (nParam) {
    if (nParam === 'qq-960955831' || nParam === 'qq-791889555') {
      activeTab.value = 'crm_agent'
      crmSubMode.value = 'groups'
      activeGroupHelp.value = `vi-node-${nParam}`
    } else {
      activeGroupHelp.value = ''
      pickNode(ROUTE_NODE_FILTER_MAP[nParam] || nParam)
    }
  }
}
watch(() => props.routeMode, (m) => applyRouteMode(m), { immediate: true })

const pageHeading = computed(() => ({
  pool: '商机快上池',
  racing: 'AI 工作流赛马槽',
  crm_agent: '同行与 AI 助手',
}[activeTab.value] || '商机快上池'))

const pageSubline = computed(() => ({
  pool: '外部线索与同行在售同屏看，看到好卖的直接点「当天直接上架」',
  racing: '专给 GitHub CAD 描图、image2image 生图/做皮图配「主用槽 + 备选槽 A/B」，客户不满意一键切换重出',
  crm_agent: '管住常看的交流群、同行店铺，随时让 AI 助手去深挖新机会',
}[activeTab.value] || ''))

const primaryLabel = computed(() => {
  if (activeTab.value === 'racing') return '⚡ 去建卡上架'
  if (activeTab.value === 'crm_agent' && crmSubMode.value !== 'agent') return '+ 加群或同行'
  return '+ 记一条线索'
})

function onPrimaryAction() {
  if (activeTab.value === 'racing') goHash('#/virt-new')
  else if (activeTab.value === 'crm_agent' && crmSubMode.value !== 'agent') openAddGroup()
  else openNewClue()
}

const helpKeyForView = computed(() => {
  if (activeTab.value === 'racing') return 'vi-race'
  if (activeTab.value === 'crm_agent') return crmSubMode.value === 'agent' ? 'vi-agent' : 'vi-crm'
  return poolMode.value === 'listings' ? 'vi-listings' : 'vi-clues'
})

const crmGroups = computed(() => (data.crmGroups?.length ? data.crmGroups : data.channels || []).map((g) => ({ ...g, groupId: g.groupId || g.id, groupTier: g.groupTier || 'macro_top', nodeId: g.nodeId || 'general-groups', stage: g.stage || '已加入在看', routedSlices: g.routedSlices ?? 0 })))
const crmPeers = computed(() => data.crmPeers?.length ? data.crmPeers : (data.peers || []).map((p) => ({ ...p, peerId: p.peerId || p.id, roleType: p.roleType || '同行', primaryTrack: p.primaryTrack || 'cad-trace', watchEnabled: !!p.watchEnabled, quoteTerms: p.quoteTerms || '' })))
const agentBriefs = computed(() => data.agentBriefs || [])

const aiWorkflowRaces = computed(() => {
  const onlyAi = (data.races || []).filter((r) => r.nodeId === 'cad-trace' || r.nodeId === 'ecom-photo')
  const list = onlyAi.length ? onlyAi : (data.races || [])
  return list.map((r) => ({
    ...r,
    shortTitle: r.nodeId === 'cad-trace' ? 'CAD 纸图转 DWG（GitHub 工作流）' : r.nodeId === 'ecom-photo' ? '商品图 image2image 精修 / 做皮图' : r.title.split('｜')[0]
  }))
})

const SUB_VIEWS = computed(() => [
  { k: 'clues', route: '#/vi-clues', label: '1. 找新线索', count: data.clues.length },
  { k: 'listings', route: '#/vi-listings', label: '2. 看同行在售', count: data.listings.length },
  { k: 'crm', route: '#/vi-crm', label: '3. 同行与群', count: crmGroups.value.length + crmPeers.value.length },
  { k: 'racing', route: '#/vi-race', label: '4. AI 工作流赛马槽', count: aiWorkflowRaces.value.length },
  { k: 'agent', route: '#/vi-agent', label: '5. AI 参谋', count: agentBriefs.value.length },
])

function switchView(k, route) {
  if (k === 'clues') { activeTab.value = 'pool'; poolMode.value = 'clues' }
  else if (k === 'listings') { activeTab.value = 'pool'; poolMode.value = 'listings' }
  else if (k === 'crm') { activeTab.value = 'crm_agent'; crmSubMode.value = 'groups' }
  else if (k === 'agent') { activeTab.value = 'crm_agent'; crmSubMode.value = 'agent' }
  else activeTab.value = 'racing'
  drawerClue.value = null
  drawerListing.value = null
  drawerGroup.value = null
  drawerPeer.value = null
  drawerBrief.value = null
  previewImg.value = null
  if (location.hash !== route && !location.hash.startsWith('#/virt-intel')) location.hash = route
}
const activeSubView = computed(() => {
  if (activeTab.value === 'racing') return 'racing'
  if (activeTab.value === 'crm_agent') return crmSubMode.value === 'agent' ? 'agent' : 'crm'
  return poolMode.value === 'listings' ? 'listings' : 'clues'
})

function nodeLabel(nid) {
  return SIMPLE_TRACKS.find((x) => x.id === nid)?.label || (data.businessTree || []).find((x) => x.id === nid)?.label || nid
}

function shortTime(val) {
  const s = String(val || '')
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return s.slice(5, 16).replace('T', ' ')
  return s || '刚刚'
}

const filteredClues = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return data.clues.filter((c) => {
    if (selectedNode.value !== 'all' && c.nodeId !== selectedNode.value) return false
    if (cluePlat.value !== 'all' && c.platform !== cluePlat.value) return false
    if (w && !`${c.title} ${c.summary} ${c.reusableMethod} ${c.author}`.toLowerCase().includes(w)) return false
    return true
  })
})

const filteredListings = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return data.listings.filter((item) => {
    if (selectedNode.value !== 'all' && item.nodeId !== selectedNode.value) return false
    if (listPlat.value === 'new7d' && !item.isPeerNew7d) return false
    else if (listPlat.value !== 'all' && listPlat.value !== 'new7d' && item.platform !== listPlat.value) return false
    if (w && !`${item.title} ${item.sellerName} ${item.comparableGroup}`.toLowerCase().includes(w)) return false
    return true
  })
})

const poolCards = computed(() => {
  const cList = poolMode.value === 'listings' ? [] : filteredClues.value.map((c) => ({ ...c, _type: 'clue', _uid: 'c_' + c.id }))
  const lList = poolMode.value === 'clues' ? [] : filteredListings.value.map((l) => ({ ...l, _type: 'listing', _uid: 'l_' + l.id }))
  return [...lList, ...cList]
})

const comparableStats = computed(() => {
  const valid = filteredListings.value.filter((x) => !x.isHookPrice && x.numericPrice > 0)
  const prices = valid.map((x) => x.numericPrice).sort((a, b) => a - b)
  if (!prices.length) return { median: null, validCount: 0 }
  const mid = Math.floor(prices.length / 2)
  const median = prices.length % 2 ? prices[mid] : ((prices[mid - 1] + prices[mid]) / 2).toFixed(0)
  return { median, validCount: prices.length }
})

const filteredGroups = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return crmGroups.value.filter((g) => {
    if (crmTrackFilter.value === 'macro' && g.groupTier !== 'macro_top') return false
    if (crmTrackFilter.value !== 'all' && crmTrackFilter.value !== 'macro' && g.nodeId !== crmTrackFilter.value) return false
    if (w && !`${g.name} ${g.supplyQuote || ''} ${g.backfillNote || ''}`.toLowerCase().includes(w)) return false
    return true
  })
})

const filteredPeers = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return crmPeers.value.filter((p) => {
    if (crmTrackFilter.value !== 'all' && crmTrackFilter.value !== 'macro' && p.primaryTrack !== crmTrackFilter.value) return false
    if (w && !`${p.name} ${p.roleType} ${p.quoteTerms}`.toLowerCase().includes(w)) return false
    return true
  })
})
const shopsForPeer = (pid) => (data.crmPeerShops || []).filter((s) => s.peerId === pid)
const peerNew7dCount = (pid) => shopsForPeer(pid).reduce((n, s) => n + Number(s.new7dCount || 0), 0)
const filteredBriefs = computed(() => {
  const w = kw.value.trim().toLowerCase()
  return agentBriefs.value.filter((b) => {
    if (crmTrackFilter.value !== 'all' && crmTrackFilter.value !== 'macro' && b.nodeId !== crmTrackFilter.value) return false
    if (w && !`${b.title} ${b.summary} ${b.recommendedAction}`.toLowerCase().includes(w)) return false
    return true
  })
})

const CRM_TRACK_FILTERS = [
  { k: 'all', t: '全部赛道' },
  { k: 'macro', t: '大综合群' },
  { k: 'cad-trace', t: 'CAD 画图' },
  { k: 'ecom-photo', t: 'AI 商品图' },
  { k: 'dining-double', t: '餐饮电子券' },
  { k: 'delta-force', t: '游戏排障' },
]

function raceInputThumb(r) {
  if (!r) return '/img/cat-100/cad_engineering_race.jpg'
  return r.nodeId === 'ecom-photo' ? '/virt-intel-thumbs/ai-ecom-workflow.png' : '/virt-intel-thumbs/cad-ceiling-pdf.png'
}

function candThumb(race, cand) {
  const id = String(cand?.id || '')
  if (id === 'CAND-A') return '/virt-intel-thumbs/cad-puer-pdf.png'
  if (id === 'CAND-B') return '/virt-intel-thumbs/cad-tank-pdf.png'
  if (id === 'CAND-C') return '/virt-intel-thumbs/cad-result-dxf.png'
  if (id === 'CAND-E1') return '/img/cat-100/ai_ecom_photo_race.jpg'
  if (id === 'CAND-E2') return '/virt-intel-thumbs/ai-ecom-workflow.png'
  if (id === 'CAND-E3') return '/img/cat-100/mirrorless_body.jpg'
  return race?.nodeId === 'ecom-photo' ? '/img/cat-100/ai_ecom_photo_race.jpg' : '/img/cat-100/cad_engineering_race.jpg'
}

function groupCover(g) {
  if (g.groupTier === 'macro_top') {
    return String(g.groupId || '').includes('WECOM') ? '/img/cat-100/bestseller_radar_hot.jpg' : '/virt-intel-thumbs/qq-rule-guard.png'
  }
  if (g.nodeId === 'cad-trace') return '/virt-intel-thumbs/cad-ceiling-pdf.png'
  if (g.nodeId === 'dining-double') return '/img/cat-100/fastfood_drink_voucher.jpg'
  if (g.nodeId === 'delta-force') return '/virt-intel-thumbs/delta-vm-repair.png'
  return '/img/cat-100/study_materials_pack.jpg'
}

function peerCover(p) {
  const pid = String(p.peerId || '')
  if (pid.includes('YOUTIAO')) return '/virt-intel-thumbs/cad-result-dxf.png'
  if (pid.includes('DIANNAN')) return '/virt-intel-thumbs/cad-puer-pdf.png'
  if (pid.includes('TIANGONG')) return '/virt-intel-thumbs/cad-tank-pdf.png'
  if (pid.includes('AI-VISUAL')) return '/virt-intel-thumbs/ai-ecom-workflow.png'
  if (p.primaryTrack === 'dining-double') return '/img/cat-100/fastfood_drink_voucher.jpg'
  return '/virt-intel-thumbs/xy-1054465155281.jpg'
}

const XY_THUMB_FALLBACKS = [
  'virt-intel-thumbs/xy-1054465155281.jpg',
  'virt-intel-thumbs/xy-1063753468982.jpg',
  'virt-intel-thumbs/xy-1092138643727.jpg',
  'virt-intel-thumbs/xy-1064718884848.jpg',
  'virt-intel-thumbs/xy-1067714477206.jpg',
  'virt-intel-thumbs/xy-1077261668375.jpg',
  'virt-intel-thumbs/xy-1083478967299.jpg',
  'virt-intel-thumbs/xy-1083955117684.jpg',
  'virt-intel-thumbs/xy-1088416883804.jpg',
  'virt-intel-thumbs/xy-1089548502203.jpg',
  'virt-intel-thumbs/xy-1090214212354.jpg',
  'virt-intel-thumbs/xy-1093626803218.jpg',
]

function sellerThumb(s, idx = 0) {
  const hit = (data.listings || []).find((l) => l.sellerName === s.sellerName && l.image)
  if (hit) return hit.image
  return XY_THUMB_FALLBACKS[idx % XY_THUMB_FALLBACKS.length]
}

function briefCover(b) {
  if (b.briefId === 'AG-BRIEF-01') return '/virt-intel-thumbs/cad-result-dxf.png'
  if (b.briefId === 'AG-BRIEF-02') return '/virt-intel-thumbs/ai-ecom-workflow.png'
  if (b.briefId === 'AG-BRIEF-03') return '/virt-intel-thumbs/cad-tank-pdf.png'
  if (b.nodeId === 'dining-double') return '/img/cat-100/fastfood_drink_voucher.jpg'
  if (b.nodeId === 'ecom-photo') return '/img/cat-100/ai_ecom_photo_race.jpg'
  return '/img/cat-100/cad_engineering_race.jpg'
}
const agentDigestPacket = computed(() => ({ generatedAt: new Date().toISOString().slice(0, 16), clues: data.clues.length, listings: data.listings.length, pendingBriefs: agentBriefs.value.filter((b) => b.status === '待决策').length }))

// 赛马槽逻辑：主用槽 + 备选 1 + 备选 2 + 淘汰
function ensureSlotsForRace(race) {
  if (!race || slotAssign[race.id]) return
  const map = {}
  const cands = race.candidates || []
  const winIdx = cands.findIndex((c) => c.winner)
  let bIdx = 1
  cands.forEach((c, idx) => {
    if (idx === winIdx || (winIdx === -1 && idx === 0)) {
      map[c.id] = 'main'
    } else if (String(c.verdict || '').includes('淘汰') && bIdx > 2) {
      map[c.id] = 'dropped'
    } else if (bIdx === 1) {
      map[c.id] = 'backup1'
      bIdx++
    } else if (bIdx === 2) {
      map[c.id] = 'backup2'
      bIdx++
    } else {
      map[c.id] = 'dropped'
    }
  })
  slotAssign[race.id] = map
}

function candSlot(raceId, candId) {
  return slotAssign[raceId]?.[candId] || 'backup2'
}

function slotLabel(slot) {
  return { main: '★ 主用槽', backup1: '备选 1', backup2: '备选 2', dropped: '已淘汰' }[slot] || '备选'
}

function slotTagClass(slot) {
  return { main: 'grn', backup1: 'acc', backup2: 'amb', dropped: 'red' }[slot] || ''
}

function slotClass(slot) {
  return { 'slot-main': slot === 'main', 'slot-backup': slot === 'backup1' || slot === 'backup2', 'slot-dropped': slot === 'dropped' }
}

function assignSlot(raceId, candId, targetSlot) {
  const race = (data.races || []).find((r) => r.id === raceId)
  if (!race) return
  ensureSlotsForRace(race)
  const map = { ...(slotAssign[raceId] || {}) }
  if (targetSlot === 'main' || targetSlot === 'backup1' || targetSlot === 'backup2') {
    const prevHolder = Object.keys(map).find((k) => map[k] === targetSlot && k !== candId)
    const oldMySlot = map[candId]
    if (prevHolder) {
      map[prevHolder] = oldMySlot && oldMySlot !== targetSlot ? oldMySlot : 'dropped'
    }
  }
  map[candId] = targetSlot
  slotAssign[raceId] = map
  try { localStorage.setItem(SLOT_LS_KEY, JSON.stringify(slotAssign)) } catch {}
  const cand = (race.candidates || []).find((c) => c.id === candId)
  toast(`已将「${cand?.name?.split('｜')[0] || candId}」设为 ${slotLabel(targetSlot)}`)
}

const currentRaceCandidates = computed(() => {
  if (!currentRace.value) return []
  const cands = [...(currentRace.value.candidates || [])]
  // 确保至少展示 3 个工作流槽位方便主/备1/备选2对比
  if (currentRace.value.nodeId === 'ecom-photo' && cands.length < 3) {
    cands.push({
      id: 'CAND-E3',
      name: '方案 3｜GitHub Flux + Redux image2image 做皮图流',
      tool: 'Flux-Redux + SDXL Refiner',
      durationMin: 11,
      apiCost: 1.2,
      laborCost: 8.5,
      qualityScore: '91 分 · 光影质感更强',
      verdict: '备选工作流（适合做高端皮图/精修）',
      winner: false,
      boundary: '文字超密包装图需叠加原图保护'
    })
  }
  ensureSlotsForRace({ ...currentRace.value, candidates: cands })
  return cands
})

const activeMainCand = computed(() => {
  if (!currentRace.value) return null
  const cands = currentRaceCandidates.value
  return cands.find((c) => candSlot(currentRace.value.id, c.id) === 'main') || cands[0] || null
})

function switchToBackupAndRerun() {
  if (!currentRace.value) return
  const cands = currentRaceCandidates.value
  const b1 = cands.find((c) => candSlot(currentRace.value.id, c.id) === 'backup1')
  const b2 = cands.find((c) => candSlot(currentRace.value.id, c.id) === 'backup2')
  const next = b1 || b2 || cands.find((c) => c.id !== activeMainCand.value?.id)
  if (!next) return toast('当前没有可切换的备选槽')
  assignSlot(currentRace.value.id, next.id, 'main')
  rerunBanner.value = `客户不满意 → 已一键切换至【${next.name}】对「${currentRace.value.inputSample.slice(0, 26)}…」重出完成（质量 ${next.qualityScore || '90+分'}）`
  toast('已切换备选槽并重新产出')
}

const briefTone = (t) => ({ peer_radar: 'grn', refund_loop: 'red', tool_upgrade: 'acc', crawler_gap: 'amb' }[t] || 'acc')
const STAGES = ['发现', '已联系', '已潜伏全量抓', '已核验', '已合作兜底']
const nextStage = (cur) => { const i = STAGES.indexOf(cur); return i >= 0 && i + 1 < STAGES.length ? STAGES[i + 1] : '' }

function pickNode(nid) { activeGroupHelp.value = ''; selectedNode.value = nid }
function pickTrackOrGroup(t) {
  if (t.tab === 'crm') {
    activeGroupHelp.value = t.helpKey
    activeTab.value = 'crm_agent'
    crmSubMode.value = 'groups'
    return
  }
  pickNode(t.filterKey)
}
function openPoolItem(card) {
  if (card._type === 'clue') openClueDrawer(card)
  else openListingDrawer(card)
}
function openClueDrawer(c) { drawerListing.value = null; drawerClue.value = c; triageTarget.value = c.nodeId || 'cad-trace' }
function openListingDrawer(l) { drawerClue.value = null; drawerListing.value = l }
function goHash(h) { location.hash = h }

function quickLaunch(item) {
  const isAi = item.nodeId === 'cad-trace' || item.nodeId === 'ecom-photo'
  const isSvc = item.nodeId === 'delta-force' || item.nodeId === 'cad-trace' || item.nodeId === 'ecom-photo'
  const draft = {
    name: item.title || '快速上架商品',
    price: item.numericPrice || (isAi ? 68 : 29.9),
    nodeId: item.nodeId || 'dining-double',
    mode: isAi ? 'ai_race' : isSvc ? 'skill_svc' : 'voucher',
    peerShop: item.sellerName || item.author || '同行参考',
    peerPrice: item.numericPrice || 29.9
  }
  try { sessionStorage.setItem('virt_quick_draft', JSON.stringify(draft)) } catch {}
  drawerClue.value = null
  drawerListing.value = null
  drawerGroup.value = null
  drawerPeer.value = null
  drawerBrief.value = null
  previewImg.value = null
  location.hash = '#/virt-new'
  toast(`已带入「${draft.name.slice(0, 16)}」，可直接上架`)
}

function quickLaunchFromBrief(b) {
  quickLaunch({ title: b.title.replace(/^【.*?】/, ''), nodeId: b.nodeId, numericPrice: 49 })
}

function pickRace(r) {
  currentRace.value = r
  rerunBanner.value = ''
}

function saveOfflineCache() { try { localStorage.setItem(LS_KEY, JSON.stringify(data)) } catch {} }
async function apiCall(url, body = null) {
  try {
    const res = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
    return { ok: res.ok, status: res.status, data: await res.json() }
  } catch { return null }
}
async function loadBootstrap() {
  const res = await apiCall('/api/virt-intel/bootstrap')
  if (res?.ok && res.data?.ok) Object.assign(data, res.data)
  else { try { const cached = localStorage.getItem(LS_KEY); if (cached) Object.assign(data, JSON.parse(cached)) } catch {} }
  if (!currentRace.value && aiWorkflowRaces.value.length) pickRace(aiWorkflowRaces.value[0])
}
async function submitNewClue() {
  if (!newClue.title.trim() || !newClue.sourceUrl.trim()) return toast('请填写标题与原链接')
  const res = await apiCall('/api/virt-intel/clue', newClue)
  if (res?.ok && res.data?.clues) data.clues = res.data.clues
  else { data.clues.unshift({ id: 'CLUE-OFF-' + Date.now(), nodeId: newClue.nodeId, platform: newClue.platform, platformLabel: newClue.platform, title: newClue.title, author: '我记的', date: new Date().toISOString().slice(0, 16).replace('T', ' '), evidenceLevel: 'self_claimed', sourceUrl: newClue.sourceUrl, image: 'virt-intel-thumbs/cad-ceiling-pdf.png', reusableMethod: newClue.summary || newClue.title }); saveOfflineCache() }
  clueModal.value = false; newClue.title = ''; newClue.sourceUrl = ''; newClue.summary = ''; activeTab.value = 'pool'; toast('已记入商机快上池')
}
async function saveClueTriage(c) {
  const res = await apiCall('/api/virt-intel/clue/triage', { id: c.id, nodeId: triageTarget.value, status: '已归类待上架' })
  if (res?.ok && res.data?.clues) { data.clues = res.data.clues; drawerClue.value = data.clues.find((x) => x.id === c.id) || null }
  else { c.nodeId = triageTarget.value; saveOfflineCache() }
  toast(`已归入「${nodeLabel(triageTarget.value)}」`)
}
async function actGroup(g, mode) {
  const gid = g.groupId || g.id
  const res = await apiCall('/api/virt-intel/group/stage', { groupId: gid, mode, note: groupNotes[gid] || '' })
  if (res && !res.ok) return toast(res.data?.error || '未通过校验')
  if (res?.ok && res.data?.crmGroups) { data.crmGroups = res.data.crmGroups; groupNotes[gid] = '' }
  else {
    if (mode === 'tick') { g.totalMessages = Number(g.totalMessages || 0) + 6; g.routedSlices = Number(g.routedSlices || 0) + 1; g.cursorColor = 'grn'; g.lastCutoff = '刚刚' }
    else { const nxt = nextStage(g.stage); if (['已核验', '已合作兜底'].includes(nxt) && (groupNotes[gid] || '').trim().length < 4) return toast('请先填 ≥4 字试单或报价'); g.stage = nxt || g.stage; groupNotes[gid] = '' }
    saveOfflineCache()
  }
  toast(mode === 'tick' ? '已同步新消息' : `已更新为「${g.stage}」`)
}
async function submitNewGroup() {
  if (!newGroup.name.trim()) return toast('请填群名或同行名字')
  const res = await apiCall('/api/virt-intel/group/add', newGroup)
  if (res?.ok && res.data?.crmGroups) data.crmGroups = res.data.crmGroups
  else { data.crmGroups.unshift({ groupId: 'GRP-OFF-' + Date.now(), groupTier: newGroup.groupTier, nodeId: newGroup.nodeId, name: newGroup.name, stage: '发现', totalMessages: 0, routedSlices: 0, lastCutoff: '刚刚', cursorColor: 'amb', supplyQuote: newGroup.supplyQuote }); saveOfflineCache() }
  groupModal.value = false; newGroup.name = ''; newGroup.supplyQuote = ''; activeTab.value = 'crm_agent'; crmSubMode.value = 'groups'; toast('已添加')
}
async function togglePeerWatch(p) {
  const res = await apiCall('/api/virt-intel/peer/watch', { peerId: p.peerId, watchEnabled: !p.watchEnabled })
  if (res?.ok && res.data?.crmPeers) { data.crmPeers = res.data.crmPeers; data.crmPeerShops = res.data.crmPeerShops }
  else { p.watchEnabled = !p.watchEnabled; saveOfflineCache() }
  toast(p.watchEnabled ? `正在盯着《${p.name}》的新品` : `已暂停盯着《${p.name}》`)
}
async function batchCrawlHomes() {
  const res = await apiCall('/api/virt-intel/peer/crawl-home', {})
  if (res?.ok && res.data?.crmPeerShops) data.crmPeerShops = res.data.crmPeerShops
  toast('已刷新同行店铺上新')
}
async function crawlOneShop(shopId) {
  const res = await apiCall('/api/virt-intel/peer/crawl-home', { shopId })
  if (res?.ok && res.data?.crmPeerShops) data.crmPeerShops = res.data.crmPeerShops
  toast('已同步该店在售商品')
}
async function actAgentBrief(b, status) {
  const res = await apiCall('/api/virt-intel/agent/act', { briefId: b.briefId, status })
  if (res?.ok && res.data?.agentBriefs) data.agentBriefs = res.data.agentBriefs
  else { b.status = status; saveOfflineCache() }
  toast('已标为已处理')
}
async function submitGrokTask() {
  if ((grokTask.prompt || '').trim().length < 4) return toast('先写一句想让 AI 查什么（≥4字）')
  const res = await apiCall('/api/virt-intel/agent/ask-grok', grokTask)
  if (res?.ok && res.data?.agentBriefs) data.agentBriefs = res.data.agentBriefs
  else { data.agentBriefs.unshift({ briefId: 'AG-OFF-' + Date.now(), briefType: 'outbound_task', nodeId: grokTask.nodeId, title: grokTask.prompt.slice(0, 26), summary: '已交给 AI 去查，稍后带回同行与价格参考。', recommendedAction: '直接点「当天直接上架」开卖', status: '待决策', createdAt: '刚刚' }); saveOfflineCache() }
  grokTask.prompt = ''; toast('已交给 AI 去查')
}
async function copyAgentPacket() {
  try { await navigator.clipboard?.writeText(JSON.stringify(agentDigestPacket.value, null, 2)); toast('已复制汇总数据包') } catch { toast('已准备就绪') }
}
async function resetDemo() {
  localStorage.removeItem(LS_KEY)
  localStorage.removeItem(SLOT_LS_KEY)
  const res = await apiCall('/api/virt-intel/reset', {})
  if (res?.ok && res.data?.listings) Object.assign(data, res.data)
  else Object.assign(data, cloneSeed())
  drawerClue.value = null; drawerListing.value = null; rerunBanner.value = ''; toast('已恢复初始演示数据')
}
function openNewClue() { clueModal.value = true }
function openAddGroup() { groupModal.value = true }
onMounted(loadBootstrap)
</script>

<style scoped>
.vi-page { padding: 20px 36px 64px; max-width: 1500px; display: grid; gap: 16px; align-content: start; }
.vi-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.vi-title-row { display: grid; gap: 6px; min-width: 0; }
.vi-title-row h1 { margin: 0; font-size: 26px; font-weight: 750; letter-spacing: -.02em; display: inline-flex; align-items: center; gap: 8px; }
.vi-sub { margin: 0; font-size: 14px; color: var(--mute); }
.vi-actions { display: flex; gap: 8px; align-items: center; flex: none; position: relative; }
.vi-menu-wrap { position: relative; }
.vi-pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 30; min-width: 190px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--sh-up); padding: 6px; display: grid; gap: 2px; }
.vi-pop button { text-align: left; padding: 8px 10px; border-radius: 8px; font-size: 13px; color: var(--ink); }
.vi-pop button:hover { background: var(--soft); }

.vi-subnav { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid var(--line); padding-bottom: 2px; }
.subnav-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.sn-tab { padding: 10px 14px; font-size: 14px; font-weight: 600; color: var(--mute); border-bottom: 2px solid transparent; display: inline-flex; align-items: center; gap: 7px; }
.sn-tab:hover { color: var(--ink); }
.sn-tab.on { color: var(--acc); border-bottom-color: var(--acc); font-weight: 700; }
.sn-tab em { font-style: normal; font-size: 11.5px; padding: 1px 7px; border-radius: 999px; background: var(--soft); color: var(--mute); }
.sn-tab.on em { background: var(--acc-soft); color: var(--acc); }
.vi-search { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 12px; border-radius: 9px; border: 1px solid var(--line); background: var(--panel); width: 240px; }
.vi-search svg { width: 15px; height: 15px; color: var(--mute); flex: none; }
.vi-search input { border: 0; background: none; outline: none; width: 100%; font-size: 13px; }

.vi-stage { display: grid; gap: 16px; }
.filter-strip { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.track-guide-fold { border: 1px solid var(--line); border-radius: 12px; background: var(--panel); padding: 8px 14px; }
.track-guide-fold summary { cursor: pointer; font-size: 13px; font-weight: 650; color: var(--mute); }
.track-guide-strip { display: grid; gap: 8px; padding-top: 10px; }
.tg-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tg-lbl { font-size: 12px; font-weight: 700; color: var(--mute); min-width: 72px; }
.tg-pill { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px 0 10px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); }
.tg-pill.on { border-color: var(--acc); background: var(--acc-soft); }
.tg-btn { font-size: 12.5px; font-weight: 600; color: var(--ink2); padding: 0; }
.tg-pill.on .tg-btn { color: var(--acc); }
.pills-row { display: flex; gap: 8px; flex-wrap: wrap; }
.fchip { height: 32px; padding: 0 14px; border-radius: 999px; background: var(--panel); border: 1px solid var(--line); font-size: 13px; font-weight: 600; color: var(--ink2); }
.fchip.on { background: var(--acc); color: #fff; border-color: var(--acc); }
.strip-right { display: flex; align-items: center; gap: 12px; font-size: 13px; color: var(--mute); }
.strip-price b { color: var(--grn-ink); font-size: 14px; }
.clean-sel { height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); font-size: 13px; }

.gallery-grid { display: grid; gap: 20px; }
.gallery-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.g-card { background: var(--panel); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; cursor: pointer; transition: transform .12s, box-shadow .12s, border-color .12s; display: flex; flex-direction: column; }
.g-card:hover { transform: translateY(-2px); box-shadow: var(--sh-up); border-color: var(--acc); }
.g-card.sel { border: 2px solid var(--acc); }
.g-thumb { position: relative; aspect-ratio: 16 / 10; background: var(--soft); overflow: hidden; }
.g-thumb img { width: 100%; height: 100%; object-fit: cover; }
.badge-tl { position: absolute; left: 10px; top: 10px; background: rgba(15, 23, 42, .78); color: #fff; font-size: 11px; font-weight: 650; padding: 3px 8px; border-radius: 6px; }
.badge-tr { position: absolute; right: 10px; top: 10px; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: rgba(15, 23, 42, .68); color: #fff; }
.badge-tr.acc { background: var(--acc); }
.g-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.g-body h3 { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.g-summary { margin: 0; font-size: 13px; color: var(--mute); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.price-row { display: flex; align-items: baseline; justify-content: space-between; }
.p-num { font-size: 18px; font-weight: 800; color: var(--red); }
.unit-pill { font-size: 12px; color: var(--mute); }
.g-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; border-top: 1px solid var(--line); font-size: 12px; }
.foot-track { color: var(--mute); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.foot-dot { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; color: var(--ink2); white-space: nowrap; }
.dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex: none; }
.dot.grn { background: #16a34a; }
.dot.amb { background: #d97706; }
.dot.red { background: #dc2626; }
.dot.acc { background: #2563eb; }

/* 赛马槽位（图文对照 Gallery） */
.fchip-media { display: inline-flex; align-items: center; gap: 7px; padding: 0 13px 0 6px; }
.fchip-thumb { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.race-scope-banner { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 16px; border-radius: 12px; background: var(--acc-soft); border: 1px solid #bfdbfe; color: var(--ink); font-size: 13.5px; line-height: 1.5; }
.race-brief { padding: 14px 18px; border: 1px solid var(--line); display: grid; gap: 8px; }
.race-brief-visual { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.rb-sample-btn { position: relative; width: 176px; aspect-ratio: 16 / 10; border-radius: 10px; overflow: hidden; border: 1px solid var(--line); padding: 0; cursor: pointer; flex: none; background: var(--soft); }
.rb-sample-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.rb-zoom { position: absolute; left: 6px; bottom: 6px; padding: 2px 7px; border-radius: 999px; background: rgba(15, 23, 42, .78); color: #fff; font-size: 10.5px; font-weight: 700; }
.rb-main { flex: 1 1 320px; display: grid; gap: 6px; min-width: 0; }
.rb-row { display: flex; align-items: center; gap: 8px; font-size: 15px; flex-wrap: wrap; }
.rerun-banner { padding: 8px 12px; border-radius: 8px; background: var(--grn-soft); color: var(--grn-ink); font-weight: 650; font-size: 13px; }
.cand-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.cand-card { padding: 0; overflow: hidden; display: flex; flex-direction: column; border: 1.5px solid var(--line); }
.cand-card.slot-main { border: 2px solid var(--grn); background: var(--panel); }
.cand-card.slot-dropped { opacity: .75; }
.cand-thumb { position: relative; aspect-ratio: 16 / 10; background: #141926; overflow: hidden; cursor: pointer; }
.cand-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.cand-thumb:hover img { transform: scale(1.03); }
.cand-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,14,24,.15) 0%, rgba(10,14,24,0) 45%, rgba(10,14,24,.78) 100%); pointer-events: none; }
.cand-q-pill { position: absolute; left: 10px; bottom: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(15, 23, 42, .78); color: #f8fafc; font-size: 11px; font-weight: 700; max-width: calc(100% - 20px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cand-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.cand-body h3 { margin: 0; font-size: 15px; line-height: 1.4; }
.out-preview { background: var(--soft); border-radius: 10px; padding: 9px 11px; display: grid; gap: 5px; font-size: 12.5px; }
.op-row { display: flex; gap: 8px; justify-content: space-between; align-items: baseline; }
.op-row span:first-child { color: var(--mute); flex: none; }
.op-row b, .op-row span:last-child { text-align: right; }
.slot-actions { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-top: auto; }

/* 同行与群 / 卖家 / AI 参谋 统一视觉 Gallery */
.vi-seg { display: inline-flex; background: var(--soft); padding: 3px; border-radius: 9px; border: 1px solid var(--line); }
.vi-seg button { height: 25px; padding: 0 10px; border-radius: 6px; font-size: 12px; font-weight: 700; color: var(--ink2); }
.vi-seg button.on { background: var(--panel); color: var(--ink); box-shadow: var(--sh); }
.vi-gal-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; min-width: 0; }
.vi-gal-grid.cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.ag-gal-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; min-width: 0; }
.vi-gal-card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; cursor: pointer; display: flex; flex-direction: column; box-shadow: var(--sh); transition: transform .14s ease, border-color .14s ease; }
.vi-gal-card:hover { transform: translateY(-2px); border-color: var(--acc); }
.vi-gal-card.sel { border: 2px solid var(--acc); }
.vg-thumb { position: relative; aspect-ratio: 16 / 10; background: #141926; overflow: hidden; }
.vg-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .25s ease; }
.vi-gal-card:hover .vg-thumb img { transform: scale(1.03); }
.vg-stat-pill { position: absolute; left: 10px; bottom: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(15, 23, 42, .76); color: #f8fafc; font-size: 11px; font-weight: 700; backdrop-filter: blur(4px); }
.vg-body { padding: 12px 15px 14px; display: flex; flex-direction: column; gap: 7px; flex: 1; min-width: 0; }
.vg-body h3 { margin: 0; font-size: 15px; line-height: 1.4; display: flex; align-items: center; gap: 6px; }
.vg-desc { margin: 0; font-size: 12.5px; color: var(--mute); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.vg-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; border-top: 1px dashed var(--line); }
.img-lightbox { position: fixed; inset: 0; z-index: 100; background: rgba(8, 12, 22, .72); display: flex; align-items: center; justify-content: center; padding: 24px; backdrop-filter: blur(4px); }
.lb-box { width: min(860px, 100%); padding: 16px 20px; display: grid; gap: 12px; }
.lb-box img { width: 100%; max-height: 75vh; object-fit: contain; border-radius: 10px; background: #0f172a; }

.crm-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.crm-card, .ag-card { padding: 18px 20px; border: 1px solid var(--line); display: flex; flex-direction: column; gap: 12px; }
.crm-c-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.nowrap-stat { white-space: nowrap; flex: none; }
.crm-c-head h3 { margin: 0 0 3px; font-size: 16px; }
.crm-nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 10px 12px; border-radius: 10px; background: var(--soft); }
.crm-nums span { display: block; font-size: 11.5px; color: var(--mute); }
.crm-nums b { font-size: 15px; }
.crm-note { margin: 0; font-size: 13px; color: var(--ink2); line-height: 1.5; }
.crm-c-acts { display: flex; gap: 8px; align-items: center; margin-top: auto; padding-top: 4px; }
.clean-inp { flex: 1; height: 32px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--soft); font-size: 12.5px; }
.shop-list { display: grid; gap: 6px; }
.shop-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 8px; background: var(--soft); }
.shop-row b { display: block; font-size: 13px; }
.shop-row small { display: block; font-size: 12px; color: var(--mute); }
.crm-fold { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 16px; }
.crm-fold summary { cursor: pointer; font-size: 13.5px; font-weight: 650; }
.crm-fold-body { margin-top: 12px; }

.calc-grid { display: grid; grid-template-columns: 1.25fr 1fr; gap: 18px; align-items: start; }
.calc-box, .my-cards-box { padding: 20px; border: 1px solid var(--line); display: grid; gap: 14px; }
.calc-box h3, .my-cards-box h3 { margin: 0; font-size: 16px; }
.my-card-list { display: grid; gap: 10px; }
.mc-item { padding: 12px 14px; border-radius: 10px; background: var(--soft); border: 1px solid var(--line); }
.mc-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.form-grid label { display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; font-weight: 600; color: var(--mute); }
.form-grid label.fg-wide { grid-column: 1 / -1; }
.form-grid input, .form-grid select, .form-grid textarea { border: 1px solid var(--line); border-radius: 8px; background: var(--soft); padding: 8px 10px; font-size: 13.5px; color: var(--ink); }
.calc-result { display: grid; grid-template-columns: repeat(3, 1fr) auto; gap: 12px; align-items: center; padding: 14px; border-radius: 10px; border: 1px solid var(--line); }
.calc-result.ok { background: var(--grn-soft); border-color: var(--grn); }
.calc-result.amb { background: var(--amb-soft); border-color: var(--amb); }
.calc-result span { display: block; font-size: 12px; color: var(--mute); }
.calc-result strong { font-size: 20px; font-weight: 800; }
.verdict-pill { font-size: 12.5px; font-weight: 700; padding: 6px 12px; border-radius: 8px; background: var(--panel); }
.calc-acts { display: flex; justify-content: flex-end; gap: 8px; }
.dir-tbl th, .dir-tbl td { padding: 10px 8px; font-size: 13px; }

.agent-grid { display: grid; grid-template-columns: 1.45fr 1fr; gap: 20px; align-items: start; }
.ag-list { display: grid; gap: 14px; }
.ag-sum { margin: 0; font-size: 13.5px; color: var(--ink2); line-height: 1.55; }
.ag-act-txt { margin: 0; font-size: 13px; color: var(--acc); line-height: 1.5; }
.txt-act { font-size: 12.5px; font-weight: 600; color: var(--acc); }
.txt-act:hover { text-decoration: underline; }
.ag-box { padding: 20px; border: 1px solid var(--line); display: grid; gap: 12px; }
.ag-box h3 { margin: 0; font-size: 16px; }
.ag-box label { display: grid; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--mute); }
.ag-box select, .ag-box textarea { border: 1px solid var(--line); border-radius: 9px; background: var(--soft); padding: 9px 11px; font-size: 13.5px; color: var(--ink); }

/* 右侧浮层滑出抽屉 */
.slide-mask { position: fixed; inset: 0; z-index: 90; background: rgba(15, 23, 42, .45); display: flex; justify-content: flex-end; backdrop-filter: blur(2px); }
.slide-panel { width: min(440px, 100%); height: 100%; background: var(--panel); border-left: 1px solid var(--line); box-shadow: var(--sh-up); padding: 20px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; }
.dr-head { display: flex; align-items: center; justify-content: space-between; }
.dr-img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 10px; background: var(--soft); }
.dr-img.sq { aspect-ratio: 1 / 1; max-height: 240px; }
.dr-price-bar { display: flex; align-items: baseline; gap: 10px; }
.dr-price-bar strong { font-size: 24px; color: var(--red); }
.kv.compact { display: grid; grid-template-columns: 74px 1fr; gap: 7px 10px; margin: 0; font-size: 13px; line-height: 1.5; }
.kv dt { color: var(--mute); }
.kv dd { margin: 0; }
.triage-row { display: flex; gap: 6px; }
.triage-row select { flex: 1; height: 32px; border: 1px solid var(--line); border-radius: 8px; padding: 0 8px; background: var(--soft); font-size: 12.5px; }
.dr-fold { border-top: 1px solid var(--line); padding-top: 8px; font-size: 12.5px; }
.dr-fold summary { cursor: pointer; font-weight: 600; color: var(--mute); margin-bottom: 6px; }
.ob-row { padding: 6px 8px; border-radius: 7px; background: var(--soft); margin-bottom: 4px; font-size: 12px; }
.unrev-note { margin: 0; font-size: 12.5px; color: var(--amb-ink); background: var(--amb-soft); padding: 9px 11px; border-radius: 9px; line-height: 1.45; }
.dr-acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; padding-top: 6px; }

.empty-card { padding: 48px; text-align: center; color: var(--mute); }
.vi-modal-bg { position: fixed; inset: 0; background: rgba(15, 23, 42, .45); display: grid; place-items: center; z-index: 95; }
.vi-modal { width: 540px; max-width: calc(100vw - 32px); padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
.sm { font-size: 12.5px; }
</style>
