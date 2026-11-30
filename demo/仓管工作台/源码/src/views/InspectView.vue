<template>
  <!-- 视图一：外层待验包裹画廊 & 爱回收实采 21 大品类步入式目录 -->
  <div v-if="!activeId" class="gal" @click="hdrMoreOpen = false">
    <header class="head">
      <div class="ttl">
        <h1>收货验货入库<Q k="inspect" /></h1>
        <p class="sum">
          <button class="big red" @click="viewMode = 'queue'; flt = flt === 'PENDING' ? 'ALL' : 'PENDING'">
            <b>{{ pendingInspections.length }}</b> 件待验货入库
          </button>
          <button class="big amb" @click="viewMode = 'queue'; flt = flt === 'SEALED' ? 'ALL' : 'SEALED'">
            <b>{{ sealedInspections.length }}</b> 件原封未拆分支
          </button>
          <button class="big" style="border-color:#bfdbfe;background:var(--acc-soft)" @click="viewMode = 'directory'; dirCategoryFilter = 'ALL'">
            <b style="color:var(--acc)">{{ catalogList.length }}</b> 款跨品类实采样本（{{ catalogCategoriesCount }} 类）
          </button>
          <button class="big grn" @click="viewMode = 'queue'; flt = flt === 'DONE' ? 'ALL' : 'DONE'">
            <b>{{ doneInspections.length }}</b> 件已验归档入库
          </button>
        </p>
      </div>

      <div class="tools">
        <label class="search">
          <Icon name="search" />
          <input
            v-model="searchKw"
            placeholder="扫运单号，或搜 100 款跨品类实采机型（哈苏/扫地机/VR/金砖/显卡）"
            @keydown.enter="openTopSearchMatch"
          />
        </label>
        <button class="btn pri" @click="viewMode = viewMode === 'directory' ? 'queue' : 'directory'">
          <Icon name="scan" />{{ viewMode === 'directory' ? '返回待验队列' : `100 款跨品类样本 (${catalogCategoriesCount}类)` }}
        </button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button @click="hdrMoreOpen = false; go('asn')"><Icon name="inbound" />到货签收与无主包裹</button>
            <button @click="hdrMoreOpen = false; go('standards')"><Icon name="book" />查看 21 类验收标准</button>
            <button @click="hdrMoreOpen = false; openHelp('inspect')"><Icon name="help" />打开本页操作帮助</button>
          </div>
        </div>
      </div>
    </header>

    <!-- 一级切换条：待验包裹队列 vs 爱回收 21 大品类目录复现 -->
    <div class="bar2">
      <div class="seg" role="tablist" aria-label="验货视图切换">
        <button :class="{ on: viewMode === 'queue' && flt === 'ALL' }" @click="viewMode = 'queue'; flt = 'ALL'">
          📦 待验包裹队列 <em>{{ pendingInspections.length }}</em>
        </button>
        <button :class="{ on: viewMode === 'directory' }" @click="viewMode = 'directory'">
          🧭 实采 {{ catalogList.length }} 款跨品类样本库（{{ catalogCategoriesCount }} 类） <em>任选步入</em>
        </button>
        <button :class="{ on: viewMode === 'queue' && flt === 'SEALED' }" @click="viewMode = 'queue'; flt = 'SEALED'">
          <i class="dot amb"></i>原封未拆分支 <em>{{ sealedInspections.length }}</em>
        </button>
        <button :class="{ on: viewMode === 'queue' && flt === 'DONE' }" @click="viewMode = 'queue'; flt = 'DONE'">
          <i class="dot grn"></i>已验入库 <em>{{ doneInspections.length }}</em>
        </button>
      </div>
    </div>

    <!-- 模式 A：待验包裹画廊 -->
    <template v-if="viewMode === 'queue'">
      <!-- 若搜索命中 100 款实采样本中的机型/品类，顶部直达入口 -->
      <div v-if="searchKw.trim() && dirMatchedModels.length" class="card dir-search-hit">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <span>
            <b>🧭 在爱回收实采 {{ catalogList.length }} 款跨品类样本（{{ catalogCategoriesCount }} 类）中匹配到 {{ dirMatchedModels.length }} 款：</b>
          </span>
          <button class="btn sm" @click="viewMode = 'directory'">切到 100 款样本库查看全部 ›</button>
        </div>
        <div class="dir-hit-chips">
          <button
            v-for="hit in dirMatchedModels.slice(0, 6)"
            :key="hit.productId"
            class="btn sm pri"
            @click="launchSampleModel(hit)"
          >
            {{ hit.category }} · {{ hit.model }} ›
          </button>
        </div>
      </div>

      <!-- 快捷品类横条（一键逛任意实采品类） -->
      <details class="compact-fold">
        <summary>
          <span>🧭 爱回收实采 <b>{{ catalogList.length }} 款跨品类样本</b>（覆盖 {{ catalogCategoriesCount }} 个真实品类，展开按品类直达）</span>
          <span class="muted">展开选型 ▾</span>
        </summary>
        <div class="cf-body">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap">
          <span style="font-size:13px;font-weight:700">
            ⚡ 已从 m.aihuishou.com 现场实采 <b>{{ catalogList.length }} 款机型 / {{ catalogCategoriesCount }} 个品类</b>（点击任意品类逛该品类样本）：
          </span>
          <button class="btn sm" @click="viewMode = 'directory'; dirCategoryFilter = 'ALL'">浏览全部 {{ catalogList.length }} 款实采样本 ›</button>
        </div>
        <div class="cat-pill-wrap">
          <button
            v-for="cat in catalogCategoryCounts"
            :key="cat.name"
            class="cat-pill-btn"
            @click="pickCategoryFilter(cat.name)"
          >
            <span>{{ cat.name }}</span>
            <small>{{ cat.count }} 款</small>
          </button>
        </div>

        </div>
      </details>

      <!-- 待验包裹卡片网格 -->
      <section v-if="shownPending.length" class="grp">
        <h2><i class="dot red"></i>待验货入库 · 点击卡片进入爱回收步入式分步验货<em>{{ shownPending.length }}</em></h2>
        <div class="grid">
          <article
            v-for="item in shownPending"
            :key="item.id"
            class="gc"
            :class="cardLevelOf(item)"
            tabindex="0"
            @click="enterInspection(item)"
            @keydown.enter="enterInspection(item)"
          >
            <div class="img">
              <img class="ahs-contain" :src="thumbOfItem(item)" :alt="item.model" />
              <span class="badge" :class="cardLevelOf(item)">
                {{
                  usageModeOf(item) === 'SEALED_NEW'
                    ? '原封未拆分支'
                    : confirmedCountOf(item) > 0
                      ? `已传凭证 ${confirmedCountOf(item)}/${totalCountOf(item)} 步`
                      : `待从第 1 步开始 (0/${totalCountOf(item)})`
                }}
              </span>
              <span class="kind">{{ kindLabelOf(item) }}</span>
              <span class="srcb">#{{ item.skuCode }} · {{ item.locationCode || '待定' }}</span>
            </div>
            <div class="body">
              <h3>{{ displayTitleOf(item) }}</h3>
              <p class="sub mono">{{ item.orderNo }} · {{ item.waybill }}</p>
              <p class="sub">{{ item.declaredSpec }}</p>
              <div class="why" :class="cardLevelOf(item)">
                <span>
                  {{
                    confirmedCountOf(item) > 0
                      ? `已传 ${proofTotalOf(item)} 份实拍凭证 · 继续第 ${Math.min(confirmedCountOf(item) + 1, totalCountOf(item))} 步 ›`
                      : `点击进入「${kindLabelOf(item)}」第 1 步 · 选状态传实拍凭证 ›`
                  }}
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div v-else-if="flt !== 'DONE'" class="card" style="margin-top:16px;background:var(--grn-soft);border:1px solid #bfead3">
        <b style="color:var(--grn-ink)">✓ 当前筛选下待验货包裹已清零 · 可点上方 21 个品类任意发起步入验货</b>
      </div>

      <!-- 已验入库安静折叠在底部 -->
      <details v-if="shownDone.length" class="fold-done" :open="flt === 'DONE' || Boolean(searchKw.trim())">
        <summary>已验归档入库（{{ shownDone.length }} 件）· 搜单号或点击展开查看</summary>
        <div class="grid" style="margin-top:12px">
          <article
            v-for="item in shownDone"
            :key="item.id"
            class="gc grn"
            tabindex="0"
            @click="enterInspection(item)"
          >
            <div class="img">
              <img class="ahs-contain" :src="thumbOfItem(item)" :alt="item.model" />
              <span class="badge grn">✓ 已验入库</span>
              <span class="kind">{{ kindLabelOf(item) }}</span>
              <span class="srcb">#{{ item.skuCode }} · {{ item.locationCode }}</span>
            </div>
            <div class="body">
              <h3>{{ displayTitleOf(item) }}</h3>
              <p class="sub mono">{{ item.orderNo }} · {{ item.targetZone }}</p>
              <div class="why grn"><span>✓ 全部 {{ proofTotalOf(item) }} 份实拍凭证已归档，点此可复核 ›</span></div>
            </div>
          </article>
        </div>
      </details>
    </template>

    <!-- 模式 B：爱回收实采 100 款跨品类样本库（左 33 类分组导航 + 右 3 列巨卡巨图任选步入验货） -->
    <div v-else class="dir-layout">
      <!-- 左侧：6 大分组 × 33 个真实品类 -->
      <aside class="card dir-side">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <b style="font-size:15px">全部实采品类</b>
          <span class="tag acc">{{ catalogList.length }} 款</span>
        </div>
        <button
          class="dir-cat-btn"
          :class="{ on: !dirSearchKw.trim() && dirCategoryFilter === 'ALL' }"
          @click="dirCategoryFilter = 'ALL'; dirSearchKw = ''"
        >
          <span>🌟 全部跨品类样本</span>
          <span class="dir-step-tag">{{ catalogList.length }}</span>
        </button>

        <div v-for="grp in catalogGroupedCategories" :key="grp.id" class="dir-grp">
          <div class="dir-grp-title">{{ grp.icon }} {{ grp.name }}</div>
          <button
            v-for="cat in grp.cats"
            :key="cat.name"
            class="dir-cat-btn"
            :class="{ on: !dirSearchKw.trim() && dirCategoryFilter === cat.name }"
            @click="dirCategoryFilter = cat.name; dirSearchKw = ''"
          >
            <span>{{ cat.name }}</span>
            <span class="dir-step-tag">{{ cat.count }}</span>
          </button>
        </div>
      </aside>

      <!-- 右侧：跨品类大搜索 + 3 列巨图样本画廊 -->
      <div class="dir-main">
        <div class="card dir-toolbar">
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
            <label class="search" style="flex:1;min-width:280px">
              <Icon name="search" />
              <input
                v-model="dirSearchKw"
                placeholder="搜 100 款跨品类机型（如 哈苏、徕卡、扫地机器人、PS5、Pico、方向盘、金砖、ROG、戴森...）"
              />
            </label>
            <span class="tag acc" style="font-size:13.5px;padding:6px 12px">
              当前展示 {{ filteredCatalog.length }} 款 · 覆盖 {{ dirSearchKw.trim() ? filteredCategoryCount : (dirCategoryFilter === 'ALL' ? catalogCategoriesCount : 1) }} 类
            </span>
            <button v-if="dirSearchKw || dirCategoryFilter !== 'ALL'" class="btn" @click="dirSearchKw = ''; dirCategoryFilter = 'ALL'">查看全部 {{ catalogList.length }} 款</button>
            <button class="btn" @click="viewMode = 'queue'">← 返回待验包裹队列</button>
          </div>
        </div>

        <div v-if="filteredCatalog.length" class="dir-catalog-grid">
          <article
            v-for="item in filteredCatalog"
            :key="item.productId"
            class="dir-model-card big"
            @click="launchSampleModel(item)"
          >
            <div class="dir-m-imgbox">
              <img class="ahs-contain" :src="item.productImage" :alt="item.name" loading="lazy" />
              <span class="dir-cat-badge">{{ item.category }}</span>
              <span class="dir-step-badge">
                {{ item.multiFaultCount ? `${item.singleStepCount}步+${item.multiFaultCount}项` : `${item.singleStepCount}步` }}
              </span>
            </div>
            <div class="dir-m-body">
              <h3>{{ item.name }}</h3>
              <p class="muted" style="font-size:13.5px;margin:0">
                实采真实步骤 {{ item.singleStepCount }} 步
                <template v-if="item.multiFaultCount"> + {{ item.multiFaultCount }} 项功能排查</template>
                <template v-if="item.optImgCount + item.guideImgCount > 0"> · 含 {{ item.optImgCount + item.guideImgCount }} 张判别图</template>
              </p>
              <button class="btn pri" style="width:100%;font-size:15px;padding:10px 14px" @click.stop="launchSampleModel(item)">
                进入真实步入验货 ›
              </button>
            </div>
          </article>
        </div>

        <div v-else class="card muted" style="padding:28px;text-align:center;font-size:15px">
          未匹配到「{{ dirSearchKw }}」，请尝试搜索：哈苏、徕卡、扫地机器人、方向盘、PS5、Pico、金砖、ROG、戴森、iPhone、Mini 4 Pro
        </div>
      </div>
    </div>
  </div>

  <!-- 视图二：爱回收步入式分步验货界面（桌面宽屏双栏 · 极窄单行顶栏 + 左纵向步骤条 + 右一屏免拖动多列卡片） -->
  <div v-else class="ahs-shell" @click="topPopOpen = false">
    <!-- 顶部单行极窄抬头栏（切单/换模板/详情全部收进右上角「⋯」浮层，释放下方整屏） -->
    <div class="ahs-topcard card">
      <div class="ahs-top-left">
        <button class="btn sm" style="flex:none" @click="backToGallery">← 待验队列</button>
        <img
          v-if="thumbOfItem(insp)"
          :src="thumbOfItem(insp)"
          :alt="insp.model"
          class="ahs-hero-img"
          title="点击放大商品参照图"
          @click="previewProof = { label: displayTitleOf(insp), ts: insp.waybill, url: thumbOfItem(insp) }"
        />
        <span class="tag acc" style="flex:none">{{ kindLabelOf(insp) }}</span>
        <h2 class="ahs-hero-name" :title="`${displayTitleOf(insp)} · ${insp.declaredSpec}`">{{ displayTitleOf(insp) }}</h2>
        <span v-if="insp.recall24h" class="tag amb" style="flex:none">⚡ 急售优先</span>
      </div>

      <div class="ahs-top-right">
        <template v-if="usageMode === 'SEALED_NEW'">
          <span class="tag amb">📦 未拆封分支</span>
          <button v-if="!insp.submitted" class="btn sm" @click="switchBackToUsedMode">改为拆封全检</button>
        </template>
        <span class="tag" :class="insp.recordingStarted ? 'grn' : 'acc'">
          {{ insp.recordingStarted ? `● 工位顶拍 (${insp.recordingStartedAt || 'REC'})` : '● 传证即建档' }}
        </span>
        <div class="top-pop-wrap" @click.stop>
          <button class="btn sm" @click="topPopOpen = !topPopOpen">⋯ 切单 / 换模板 / 详情</button>
          <div v-if="topPopOpen" class="card ahs-top-pop" @click.stop>
            <label>
              <span>切换当前验货单</span>
              <select
                class="inp"
                :value="insp.id"
                @change="onStepSelectChange($event.target.value); topPopOpen = false"
              >
                <option v-for="it in store.data.inspections" :key="it.id" :value="it.id">
                  {{ it.id }} · {{ displayTitleOf(it) }} ({{ confirmedCountOf(it) }}/{{ totalCountOf(it) }})
                </option>
              </select>
            </label>
            <label title="若实物与申报品类不符，可现场切换为对应品类标准">
              <span>切换品类模板</span>
              <select
                class="inp"
                :value="curTree.stdId"
                :disabled="insp.submitted"
                @change="onSwitchStd($event.target.value); topPopOpen = false"
              >
                <option v-if="!AIHUISHOU_TREES[curTree.stdId]" :value="curTree.stdId">
                  {{ curTree.category }} ({{ stepCountBadge(curTree) }})
                </option>
                <optgroup v-for="grp in AIHUISHOU_CATEGORY_GROUPS" :key="grp.id" :label="`${grp.icon} ${grp.name}`">
                  <option v-for="tr in treesInGroup(grp.id)" :key="tr.stdId" :value="tr.stdId">
                    {{ tr.category }} ({{ stepCountBadge(tr) }})
                  </option>
                </optgroup>
              </select>
            </label>
            <div class="top-pop-meta">
              <div><b>单据：</b><span class="mono">运单 {{ insp.waybill }} · {{ insp.orderNo }} · 编号 #{{ insp.skuCode }}</span></div>
              <div><b>参照机型：</b>{{ curTree.crawledMeta?.primarySampledModel || displayTitleOf(insp) }}（{{ curTree.version }}）</div>
              <div><b>申报：</b>{{ insp.declaredSpec }}</div>
            </div>
            <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
              <button class="btn sm" @click="gapModal = true; topPopOpen = false">设备中断报备</button>
              <button class="btn sm" @click="openHelp('inspect'); topPopOpen = false"><Icon name="help" />怎么用</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 桌面端核心双栏：左侧纵向步骤条 + 右侧巨幅当前步骤作答台 -->
    <div class="ahs-body-split">
      <!-- 左侧纵向步骤条 -->
      <aside class="card ahs-step-rail" aria-label="纵向验货步骤条">
        <div class="rail-head">
          <div class="rail-head-top">
            <span class="rail-cap">验货步骤条</span>
            <span class="ahs-prog-num">{{ confirmedCount }} / {{ totalStepCount }} 步</span>
          </div>
          <div class="ahs-prog-track">
            <div class="ahs-prog-fill" :style="{ width: Math.round((confirmedCount / Math.max(1, totalStepCount)) * 100) + '%' }"></div>
          </div>
        </div>

        <ol class="rail-list">
          <li
            v-for="(st, sIdx) in activeSteps"
            :key="st.key"
            class="rail-item"
            :class="{
              done: isStepConfirmedItem(insp, st),
              cur: currentActiveStep?.key === st.key,
              defect: pickedOptOf(st)?.isDefect,
              unable: pickedOptOf(st)?.isUnable
            }"
            @click="selectRailStep(st)"
          >
            <div class="rail-idx">
              <span v-if="isStepConfirmedItem(insp, st)">✓</span>
              <span v-else>{{ sIdx + 1 }}</span>
            </div>
            <div class="rail-txt">
              <div class="rail-title">{{ String(st.title || '').replace(/^\d+\.\s*/, '') }}</div>
              <div v-if="isStepConfirmedItem(insp, st)" class="rail-ans">
                <span class="rail-picked">{{ pickedOptOf(st)?.label }}</span>
                <span class="rail-pf-cnt">{{ (ansOf(st.key).proofs || []).length }}图</span>
              </div>
              <div v-else-if="currentActiveStep?.key === st.key" class="rail-state-cur">
                正在操作 ›
              </div>
              <div v-else class="rail-state-todo">待核验</div>
            </div>
          </li>

          <!-- 末步：功能排查与打标入库 -->
          <li
            class="rail-item"
            :class="{
              done: insp.submitted || (showFinalSection && !curSummary.missingProofSteps.length && curSummary.multiReady),
              cur: showFinalSection && !insp.submitted
            }"
            @click="selectFinalRail"
          >
            <div class="rail-idx">
              <span v-if="insp.submitted">✓</span>
              <span v-else>{{ activeSteps.length + 1 }}</span>
            </div>
            <div class="rail-txt">
              <div class="rail-title">
                {{ usageMode !== 'SEALED_NEW' && curTree.multiFaults?.length ? `功能排查 (${curTree.multiFaults.length}项) & 入库` : '总结结论与打标入库' }}
              </div>
              <div v-if="insp.submitted" class="rail-ans">
                <span class="rail-picked">已验归档入 {{ insp.locationCode }}</span>
              </div>
              <div v-else-if="showFinalSection" class="rail-state-cur">正在操作 ›</div>
              <div v-else class="rail-state-todo">待确认入库</div>
            </div>
          </li>
        </ol>
      </aside>

      <!-- 右侧主工作区 -->
      <div class="ahs-main-stage">
        <!-- 当前正在作答的一张巨幅卡片（自适应多列一屏全览 + 底部横排凭证停靠栏，免拖动操作） -->
        <section v-if="currentActiveStep && !insp.submitted" class="card ahs-active-card">
          <div class="ahs-step-head">
            <div class="ahs-step-head-left">
              <h2 class="ahs-step-title">{{ currentActiveStep.title }}</h2>
              <button
                v-if="stepGuideOf(currentActiveStep)"
                class="guide-btn"
                @click="openStepGuide(currentActiveStep)"
              >? 看判别大图{{ guidePhotoCount(currentActiveStep) ? ` (${guidePhotoCount(currentActiveStep)} 张)` : '' }}</button>
            </div>
            <div class="ahs-step-head-right">
              <button
                v-if="editingKey && canConfirmStep(currentActiveStep)"
                class="btn sm"
                @click="editingKey = ''"
              >收起回到下一步</button>
            </div>
          </div>

          <!-- 多列图卡网格（3项单行3列 / 4项2列紧凑 / 5-6项3列紧凑，点选不撑爆卡片） -->
          <div class="ahs-opt-list" :class="optGridClass(currentActiveStep)">
            <button
              v-for="opt in currentActiveStep.options"
              :key="opt.val"
              class="ahs-opt-card"
              :class="{
                visual: Boolean(opt.thumb),
                sel: ansOf(currentActiveStep.key).val === opt.val,
                defect: ansOf(currentActiveStep.key).val === opt.val && opt.isDefect,
                unable: ansOf(currentActiveStep.key).val === opt.val && opt.isUnable
              }"
              :disabled="locked"
              @click="selectStepOption(currentActiveStep, opt)"
            >
              <div v-if="opt.thumb" class="ahs-opt-thumb" @click.stop="openThumbPreview(opt)">
                <img :src="opt.thumb" :alt="opt.label" />
                <span class="ahs-zoom-ic">🔍 放大</span>
              </div>
              <div class="ahs-opt-foot">
                <div class="ahs-opt-text">
                  <div class="ahs-opt-title">{{ opt.label }}</div>
                  <div v-if="opt.desc" class="ahs-opt-desc" :title="opt.desc">{{ opt.desc }}</div>
                </div>
                <div class="ahs-opt-right">
                  <span v-if="opt.triggersSealed" class="tag amb">未拆封</span>
                  <span v-else-if="opt.isDefect" class="tag red">瑕疵</span>
                  <span v-else-if="opt.isUnable" class="tag amb">待补测</span>
                  <span class="ahs-radio"></span>
                </div>
              </div>
            </button>
          </div>

          <!-- 底部横排固定凭证停靠栏（点选任一项后直接在本排抓拍/传图并点下一步，不拉长屏幕） -->
          <div v-if="currentPickedOpt" class="ahs-proof-dock active">
            <div class="dock-left">
              <div class="dock-prompt">
                <span>📸 <b>{{ currentPickedOpt.proofPrompt || '请上传本步实测对应照片/视频凭证' }}</b></span>
                <span class="tag" :class="(ansOf(currentActiveStep.key).proofs || []).length ? 'grn' : 'red'">
                  {{ (ansOf(currentActiveStep.key).proofs || []).length ? `已传 ${ansOf(currentActiveStep.key).proofs.length} 份` : '必传 ≥1 份' }}
                </span>
              </div>
              <div v-if="currentPickedOpt.isDefect" class="dock-extras">
                <input
                  v-model="ansOf(currentActiveStep.key).note"
                  class="inp dock-inp"
                  placeholder="补充部位描述（选填，例如：边框右下角掉漆约0.6cm）"
                />
              </div>
              <div v-else-if="currentPickedOpt.isUnable" class="dock-extras">
                <input v-model="ansOf(currentActiveStep.key).unableReason" class="inp dock-inp" placeholder="必填：无法检测原因（如 缺测试镜头）" />
                <input v-model="ansOf(currentActiveStep.key).unableOwner" class="inp dock-inp" placeholder="必填：补测责任人与时限（如 赵建国 17:30前）" />
              </div>
            </div>

            <div v-if="(ansOf(currentActiveStep.key).proofs || []).length" class="dock-thumbs">
              <div
                v-for="pf in ansOf(currentActiveStep.key).proofs"
                :key="pf.id"
                class="ahs-pf-item"
                :title="`${pf.label} · ${pf.ts}`"
              >
                <img :src="pf.url" :alt="pf.label" @click="previewProof = pf" />
                <button class="ahs-pf-del" title="删除此凭证" @click="removeStepProof(insp, currentActiveStep.key, pf.id)">×</button>
              </div>
            </div>

            <div class="dock-actions">
              <button
                class="btn sm pri"
                :disabled="locked"
                @click="quickSnapProof(currentActiveStep, currentPickedOpt)"
              >📷 一键抓拍</button>

              <label class="btn sm ahs-file-lbl" :class="{ dis: locked }">
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  :disabled="locked"
                  @change="onStepFileUpload($event, currentActiveStep, currentPickedOpt)"
                />
                📁 传图
              </label>

              <button
                class="btn pri dock-next-btn"
                :disabled="!canConfirmStep(currentActiveStep)"
                :title="!canConfirmStep(currentActiveStep) ? stepBlockReason(currentActiveStep) : ''"
                @click="confirmAndAdvance(currentActiveStep)"
              >确认 · 下一步 ›</button>
            </div>
          </div>
          <div v-else class="ahs-proof-dock idle">
            👆 点选上方任意成色/情况卡片，即可在此一键抓拍或传图并进入下一步
          </div>
        </section>

    <!-- 最后一步 + 客观结论与赋码入库（全部单选步确认后展开） -->
    <section v-if="showFinalSection" class="card ahs-active-card final">
      <!-- 多选功能情况（非原封分支） -->
      <div v-if="usageMode !== 'SEALED_NEW' && curTree.multiFaults?.length && !insp.submitted" class="ahs-multi-box">
        <div class="ahs-step-head">
          <h2 style="margin:0;font-size:18px">{{ curTree.multiFaultsTitle }}</h2>
          <span v-if="(insp.ahsMultiFaults || []).length" class="tag red">
            已勾选 {{ insp.ahsMultiFaults.length }} 项异常
          </span>
          <span v-else-if="insp.ahsMultiConfirmed" class="tag grn">✓ 已确认全部功能正常</span>
        </div>

        <div class="fault-chips">
          <button
            v-for="mf in curTree.multiFaults"
            :key="mf.code"
            class="fault-chip"
            :class="{ on: (insp.ahsMultiFaults || []).includes(mf.code) }"
            :disabled="locked"
            @click="toggleMultiFault(mf.code)"
          >
            <span>{{ (insp.ahsMultiFaults || []).includes(mf.code) ? '✓ ' : '+ ' }}{{ mf.label }}</span>
          </button>
        </div>

        <!-- 若勾选了功能异常，必须在下方传至少 1 份对应异常凭证 -->
        <div v-if="(insp.ahsMultiFaults || []).length > 0" class="ahs-proof-panel" style="margin-top:12px">
          <div class="ahs-proof-prompt">
            <span>📸 <b>已勾选 {{ insp.ahsMultiFaults.length }} 项功能异常，请上传对应的测试故障照片或录屏切片</b></span>
            <span class="tag" :class="multiProofList.length ? 'grn' : 'red'">
              {{ multiProofList.length ? `已传 ${multiProofList.length} 份` : '必传 ≥ 1 份' }}
            </span>
          </div>
          <div class="ahs-upload-actions">
            <button class="btn sm pri" :disabled="locked" @click="quickSnapMultiProof">📷 一键抓拍功能异常凭证</button>
            <label class="btn sm ahs-file-lbl" :class="{ dis: locked }">
              <input type="file" accept="image/*,video/*" multiple :disabled="locked" @change="onMultiFileUpload($event)" />
              📁 上传本地异常照片/视频
            </label>
          </div>
          <div v-if="multiProofList.length" class="ahs-proof-thumbs">
            <div v-for="pf in multiProofList" :key="pf.id" class="ahs-pf-item">
              <img :src="pf.url" :alt="pf.label" @click="previewProof = pf" />
              <div class="ahs-pf-meta"><b>{{ pf.label }}</b><small class="mono">{{ pf.ts }}</small></div>
              <button class="ahs-pf-del" @click="removeMultiProofItem(pf)">×</button>
            </div>
          </div>
        </div>

        <div v-else class="ahs-normal-confirm">
          <label class="ck-inline" style="font-size:14px;font-weight:700;color:var(--grn-ink)">
            <input
              type="checkbox"
              :checked="insp.ahsMultiConfirmed"
              :disabled="locked"
              @change="confirmAllMultiNormal($event.target.checked)"
            />
            ✓ 已逐一实测以上 {{ curTree.multiFaults.length }} 项功能均正常，无需补充故障凭证
          </label>
        </div>
      </div>

      <!-- 验货汇总结论与打标入库（纯验货口径 · 零报价） -->
      <div class="ahs-summary-panel" :class="insp.submitted ? 'done' : ''">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <h2 style="margin:0;font-size:18px">验货结果汇总与赋码入库</h2>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="tag acc">客观成色评定：{{ curSummary.suggestGrade }}</span>
            <span class="tag dark">共留存 {{ proofTotalOf(insp) }} 份步骤实拍凭证</span>
          </div>
        </div>

        <div class="ahs-sum-box" :class="curSummary.defectList.length ? 'amb' : 'grn'">
          <b>
            {{
              usageMode === 'SEALED_NEW'
                ? '全新未拆封防后封分支验货结果'
                : curSummary.defectList.length
                  ? `共检出 ${curSummary.defectList.length} 项明显瑕疵（已全部绑定微距凭证）`
                  : '✓ 全项实测 0 明显瑕疵（全绿可直接推销售上架）'
            }}
          </b>
          <ul v-if="curSummary.defectList.length" class="def-ul">
            <li v-for="(d, i) in curSummary.defectList" :key="i">• {{ d }}</li>
          </ul>
          <p v-else class="muted" style="font-size:12.5px;margin:4px 0 0">
            仓管工作台只留存客观设备成色与每步实拍凭证，不参与采购或回收估价。
          </p>
        </div>

        <div v-if="!insp.submitted" class="ahs-bin-grid">
          <label>
            入库目标库位
            <input v-model="insp.locationCode" class="inp" placeholder="如 A-06 或 C-01-隔离格" />
          </label>
          <label>
            放行库区（选对位置直接入库）
            <select v-model="insp.targetZone" class="inp">
              <option value="已复核可售">已复核可售</option>
              <option value="异常隔离（不可售）">异常隔离（不可售）</option>
              <option value="待议价（不可售）">待议价（不可售）</option>
              <option value="待补证/待补测">待补证/待补测</option>
            </select>
          </label>
          <label>
            专用编号配件袋副码
            <div style="display:flex;gap:6px">
              <input v-model="insp.bagCode" class="inp" style="flex:1" :placeholder="`${insp.skuCode} 配件袋副码`" />
              <button class="btn sm" @click="insp.bagCode = `${insp.skuCode}#BAG`">生成</button>
            </div>
          </label>
          <label class="ck-inline" style="align-self:end;padding-bottom:6px">
            <input type="checkbox" v-model="insp.hasOriginalBox" />
            带完好原盒（自动附打原盒副码）
          </label>
        </div>

        <div v-if="insp.submitted" class="why-box grn" style="margin-top:12px">
          <b>✓ 本单已验完并打印贴纸入库！</b>
          入库库位：<code>{{ insp.locationCode }}</code> · 分区：<code>{{ insp.targetZone }}</code> · 已同步到库存画廊与总账。
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm pri" @click="openItemDetail(insp.skuCode)">查看单件详情档案 ›</button>
            <button class="btn sm" @click="go('gallery', 'all')">去库存实物画廊 ›</button>
            <button class="btn sm" @click="goNextPending">继续验下一个待检包裹 ›</button>
            <button v-if="curSummary.hasMismatchOrCrack" class="btn sm bad" @click="go('anomaly')">查看 10 分钟异常首报 ›</button>
          </div>
        </div>
        <div v-else style="margin-top:14px">
          <Lock
            :ok="submitCheck.ok"
            :reason="submitCheck.why"
            penalty="提交后直接打印货号贴纸并入库；若有碎屏或货不对版会自动转到隔离区。"
            kind="pri"
            @go="submitInspection"
          >完成验货 · 打印 #{{ insp.skuCode }} 一物一码并入库</Lock>
        </div>
      </div>
        </section>
      </div>
    </div>

    <!-- 巨幅图例判别标准弹窗（全真爱回收查询说明 + 巨幅实拍判别图，零 SVG） -->
    <div v-if="activeGuide" class="mask" @click.self="activeGuide = null">
      <div class="modal ahs-guide-modal" role="dialog" aria-label="查询方法与判别图例">
        <div class="guide-modal-hdr">
          <h3>🔍 {{ activeGuide.title }}</h3>
          <button class="btn" @click="activeGuide = null">关闭</button>
        </div>
        <p v-if="activeGuide.rule" class="guide-rule-txt">{{ activeGuide.rule }}</p>
        <div v-if="activeGuide.images?.length" class="guide-imgs-stack">
          <img
            v-for="(src, gi) in activeGuide.images"
            :key="src + gi"
            :src="src"
            alt="爱回收官方查询示意图"
            @click="previewProof = { label: activeGuide.title, ts: '实采示例图', url: src }"
          />
        </div>
        <div v-if="activeGuide.optionGallery?.length" class="guide-opt-wrap">
          <div class="guide-opt-cap">各成色/状态实拍判别对照图（点击可放大查看原图）</div>
          <div class="guide-opt-grid">
            <div
              v-for="(g, oi) in activeGuide.optionGallery"
              :key="g.label + oi"
              class="guide-opt-item"
              @click="previewProof = { label: g.label, ts: g.desc || '爱回收判别原图', url: g.url }"
            >
              <div class="guide-opt-imgbox">
                <img :src="g.url" :alt="g.label" />
              </div>
              <div class="guide-opt-meta">
                <b>{{ g.label }}</b>
                <p v-if="g.desc">{{ g.desc }}</p>
              </div>
            </div>
          </div>
        </div>
        <div class="mfoot">
          <button class="btn pri ahs-big-btn" @click="activeGuide = null">我已核对清楚</button>
        </div>
      </div>
    </div>

    <!-- 巨幅实拍凭证放大预览弹窗 -->
    <div v-if="previewProof" class="mask" @click.self="previewProof = null">
      <div class="modal ahs-zoom-modal" role="dialog" aria-label="凭证预览">
        <div class="guide-modal-hdr">
          <h3>📸 {{ previewProof.label }} <small class="mono muted">{{ previewProof.ts }}</small></h3>
          <button class="btn" @click="previewProof = null">关闭</button>
        </div>
        <img :src="previewProof.url" alt="凭证大图" class="ahs-zoom-img" />
      </div>
    </div>

    <!-- 高拍仪设备中断如实报备弹窗 -->
    <div v-if="gapModal && insp" class="mask" @click.self="gapModal = false">
      <div class="modal">
        <h3>如实登记高拍仪中断缺口</h3>
        <p class="muted">高拍仪断录如实填报缺失时段并补拍特写即可，不卡正常入库，留档供事后抽查。</p>
        <label>中断区间与补拍说明<textarea v-model="gapText" placeholder="例如：00:01:40–00:01:55 摄像头松动中断15秒，已用备机补拍机身编码"></textarea></label>
        <div class="mfoot">
          <button class="btn" @click="gapModal = false">取消</button>
          <button class="btn pri" @click="saveGap">保存记录（不卡入库）</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import {
  AIHUISHOU_TREES,
  AIHUISHOU_GUIDES,
  AIHUISHOU_CATEGORY_GROUPS,
  AIHUISHOU_CATALOG_100,
  AIHUISHOU_CATALOG_GROUPS,
  getTreeForInspection,
  loadProductTree
} from '../data/aihuishouTrees.js'
import {
  store,
  currentUser,
  go,
  notify,
  openItemDetail,
  openHelp,
  logRecordingInterrupt,
  attachStepProof,
  removeStepProof,
  attachMultiFaultProof,
  removeMultiFaultProof,
  submitAihuishouInspection,
  startCategoryInspection,
  switchInspectionStandard
} from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const topPopOpen = ref(false)
const flt = ref('ALL')
const viewMode = ref('queue') // queue | directory
const searchKw = ref('')
const dirSelectedStdId = ref('STD-PHONE')
const dirCategoryFilter = ref('ALL')
const dirSearchKw = ref('')

const activeId = ref(
  store.routeParam && store.data.inspections.some(x => x.id === store.routeParam)
    ? store.routeParam
    : ''
)
const editingKey = ref('')
const activeGuide = ref(null)
const previewProof = ref(null)
const gapModal = ref(false)
const gapText = ref('')

watch(() => store.routeParam, (v) => {
  if (v && store.data.inspections.some(x => x.id === v)) {
    activeId.value = v
    editingKey.value = ''
  } else if (v === 'directory') {
    activeId.value = ''
    viewMode.value = 'directory'
  } else if (v && AIHUISHOU_TREES[v]) {
    activeId.value = ''
    viewMode.value = 'directory'
    dirSelectedStdId.value = v
    dirCategoryFilter.value = AIHUISHOU_TREES[v]?.aihuishouCategoryName || 'ALL'
    dirSearchKw.value = ''
  } else if (!v) {
    activeId.value = ''
    editingKey.value = ''
  }
}, { immediate: true })

const locked = computed(() => false)
const insp = computed(() => store.data.inspections.find(x => x.id === activeId.value) || null)

const allCategoryTrees = computed(() => Object.values(AIHUISHOU_TREES))
const catalogList = computed(() => AIHUISHOU_CATALOG_100 || [])
const catalogCategoryCounts = computed(() => {
  const map = new Map()
  for (const item of catalogList.value) {
    map.set(item.category, (map.get(item.category) || 0) + 1)
  }
  return [...map.entries()].map(([name, count]) => ({ name, count }))
})
const catalogCategoriesCount = computed(() => catalogCategoryCounts.value.length)

const catalogGroupedCategories = computed(() => {
  const byGroup = new Map()
  for (const grp of AIHUISHOU_CATALOG_GROUPS) {
    byGroup.set(grp.id, { ...grp, cats: new Map() })
  }
  for (const item of catalogList.value) {
    const grp = byGroup.get(item.groupId) || byGroup.values().next().value
    if (grp) grp.cats.set(item.category, (grp.cats.get(item.category) || 0) + 1)
  }
  return [...byGroup.values()]
    .map(g => ({ ...g, cats: [...g.cats.entries()].map(([name, count]) => ({ name, count })) }))
    .filter(g => g.cats.length > 0)
})

const filteredCatalog = computed(() => {
  const q = dirSearchKw.value.trim().toLowerCase()
  return catalogList.value.filter(item => {
    if (!q && dirCategoryFilter.value !== 'ALL' && item.category !== dirCategoryFilter.value) return false
    if (!q) return true
    return `${item.name} ${item.brand} ${item.category} ${item.groupName} ${item.productId}`.toLowerCase().includes(q)
  })
})
const filteredCategoryCount = computed(() => new Set(filteredCatalog.value.map(x => x.category)).size)

function treesInGroup(grpId) {
  return allCategoryTrees.value.filter(t => t.groupId === grpId)
}

function fullFlowSteps(tr) {
  if (!tr) return []
  const steps = []
  if (tr.entryStep) steps.push(tr.entryStep)
  if (Array.isArray(tr.usedSteps)) steps.push(...tr.usedSteps)
  return steps
}

function stepCountBadge(tr) {
  const single = fullFlowSteps(tr).length
  const multi = tr?.multiFaults?.length || 0
  return multi ? `${single}步+${multi}项` : `${single}步`
}

function pickCategoryFilter(catName) {
  dirCategoryFilter.value = catName
  dirSearchKw.value = ''
  viewMode.value = 'directory'
}

const dirMatchedModels = computed(() => {
  const q = (viewMode.value === 'directory' ? dirSearchKw.value : searchKw.value).trim().toLowerCase()
  const out = []
  for (const item of catalogList.value) {
    const hay = `${item.category} ${item.groupName} ${item.brand} ${item.name} ${item.productId}`.toLowerCase()
    if (!q || hay.includes(q)) {
      out.push({
        stdId: item.stdId,
        productId: item.productId,
        productImage: item.productImage,
        category: item.category,
        kind: item.kind,
        brand: item.brand,
        model: item.name,
        spec: `${item.category} · ${item.singleStepCount}步${item.multiFaultCount ? '+' + item.multiFaultCount + '项' : ''}`
      })
    }
  }
  return out
})

function thumbForModel(hit) {
  return hit?.productImage || AIHUISHOU_TREES[hit?.stdId]?.productImage || ''
}

async function launchSampleModel(hit) {
  const pid = hit.productId || AIHUISHOU_TREES[hit.stdId]?.productId || 0
  if (pid) await loadProductTree(pid)
  const created = startCategoryInspection({
    stdId: hit.stdId,
    productId: pid,
    productImage: hit.productImage || thumbForModel(hit),
    categoryName: hit.category,
    brand: hit.brand,
    model: hit.model || hit.name,
    spec: hit.spec,
    suggestedBin: hit.bin || 'A-06'
  })
  if (created) enterInspection(created)
}

function ensureAhsFields(item) {
  if (!item) return
  if (!item.ahsAnswers) item.ahsAnswers = {}
  if (!Array.isArray(item.ahsMultiFaults)) item.ahsMultiFaults = []
  if (!item.ahsMultiProofs) item.ahsMultiProofs = {}
  if (item.ahsMultiConfirmed === undefined) item.ahsMultiConfirmed = false
}
watch(insp, v => {
  ensureAhsFields(v)
  if (v?.ahsProductId) loadProductTree(v.ahsProductId)
}, { immediate: true })

function kindLabelOf(item) {
  const tr = getTreeForInspection(item)
  return item?.ahsCategoryName || tr?.aihuishouCategoryName || tr?.category || item?.kind || '数码'
}

function displayTitleOf(item) {
  if (!item) return ''
  const b = String(item.brand || '').trim()
  const m = String(item.model || '').trim()
  if (!b || m.toLowerCase().startsWith(b.toLowerCase())) return m || b
  return `${b} ${m}`.trim()
}

function activeStepsOf(item) {
  const tree = getTreeForInspection(item)
  const entryKey = tree.entryStep?.key || 'usage_mode'
  const entryVal = item?.ahsAnswers?.[entryKey]?.val
  const entryOpt = entryVal ? tree.entryStep?.options?.find(o => o.val === entryVal) : null
  let raw
  if ((entryVal === 'SEALED_NEW' || entryOpt?.triggersSealed) && Array.isArray(tree.sealedSteps) && tree.sealedSteps.length > 0) {
    raw = [tree.entryStep, ...tree.sealedSteps].filter(Boolean)
  } else {
    raw = fullFlowSteps(tree)
  }
  return raw.map((st, idx) => ({
    ...st,
    title: `${idx + 1}. ${String(st.title || '').replace(/^\d+\.\s*/, '')}`
  }))
}

function usageModeOf(item) {
  if (!item) return ''
  const tree = getTreeForInspection(item)
  const entryKey = tree.entryStep?.key || 'usage_mode'
  const entryVal = item?.ahsAnswers?.[entryKey]?.val
  if (entryVal === 'SEALED_NEW') return 'SEALED_NEW'
  const steps = [tree.entryStep, ...(tree.usedSteps || [])].filter(Boolean)
  for (const st of steps) {
    const val = item?.ahsAnswers?.[st.key]?.val
    const picked = val ? st.options.find(o => o.val === val) : null
    if (picked?.triggersSealed) return 'SEALED_NEW'
  }
  return entryVal || ''
}

function isStepConfirmedItem(item, st) {
  const a = item?.ahsAnswers?.[st.key]
  if (!a || !a.val) return false
  const proofs = a.proofs || []
  if (proofs.length === 0) return false
  const opt = st.options.find(o => o.val === a.val)
  if (opt?.isUnable && (!a.unableReason?.trim() || !a.unableOwner?.trim())) return false
  return a.confirmed !== false
}

function confirmedCountOf(item) {
  const steps = activeStepsOf(item)
  const tree = getTreeForInspection(item)
  const singleDone = steps.filter(st => isStepConfirmedItem(item, st)).length
  const mode = usageModeOf(item)
  const multiDone = mode !== 'SEALED_NEW' && tree.multiFaults?.length && (item.ahsMultiConfirmed || (item.ahsMultiFaults || []).length > 0) ? 1 : 0
  return singleDone + multiDone
}

function totalCountOf(item) {
  const tree = getTreeForInspection(item)
  const steps = activeStepsOf(item)
  const mode = usageModeOf(item)
  const multiLen = mode !== 'SEALED_NEW' && tree.multiFaults?.length ? 1 : 0
  return steps.length + multiLen
}

function proofTotalOf(item) {
  const stepN = Object.values(item?.ahsAnswers || {}).reduce((acc, a) => acc + (a?.proofs?.length || 0), 0)
  const multiN = Object.values(item?.ahsMultiProofs || {}).reduce((acc, arr) => acc + (arr?.length || 0), 0)
  return stepN + multiN
}

function thumbOfItem(item) {
  const s = (store.data.skus || []).find(x => x.code === item.skuCode)
  return item.realPhotos?.[0] || getTreeForInspection(item)?.productImage || s?.realThumb || item.unboxPreview || ''
}

function cardLevelOf(item) {
  if (item.submitted) return 'grn'
  if (item.recall24h || item.ahsAnswers?.usage_mode?.val === 'BOOT_FAIL') return 'red'
  return confirmedCountOf(item) > 0 ? 'amb' : 'red'
}

const pendingInspections = computed(() => (store.data.inspections || []).filter(x => !x.submitted))
const sealedInspections = computed(() => (store.data.inspections || []).filter(x => usageModeOf(x) === 'SEALED_NEW'))
const doneInspections = computed(() => (store.data.inspections || []).filter(x => x.submitted))

function matchesKw(item) {
  const q = searchKw.value.trim().toLowerCase()
  if (!q) return true
  return [item.id, item.waybill, item.orderNo, item.skuCode, item.brand, item.model, item.declaredSpec, kindLabelOf(item)]
    .some(v => String(v || '').toLowerCase().includes(q))
}

const shownPending = computed(() => {
  if (flt.value === 'DONE') return []
  return pendingInspections.value.filter(item => {
    if (flt.value === 'SEALED' && usageModeOf(item) !== 'SEALED_NEW') return false
    return matchesKw(item)
  })
})

const shownDone = computed(() => {
  if (flt.value === 'PENDING' || flt.value === 'SEALED') return []
  return doneInspections.value.filter(matchesKw)
})

function openTopSearchMatch() {
  const hit = shownPending.value[0] || shownDone.value[0]
  if (hit) {
    enterInspection(hit)
    return
  }
  if (dirMatchedModels.value[0]) {
    launchSampleModel(dirMatchedModels.value[0])
  }
}

function enterInspection(item) {
  ensureAhsFields(item)
  activeId.value = item.id
  editingKey.value = ''
  go('inspect', item.id)
}

function backToGallery() {
  activeId.value = ''
  editingKey.value = ''
  go('inspect')
}

function onSwitchStd(nextStdId) {
  if (!insp.value) return
  if (switchInspectionStandard(insp.value, nextStdId)) {
    editingKey.value = ''
  }
}

const curTree = computed(() => getTreeForInspection(insp.value))
const usageMode = computed(() => usageModeOf(insp.value))
const activeSteps = computed(() => activeStepsOf(insp.value))

function ansOf(key) {
  ensureAhsFields(insp.value)
  if (!insp.value.ahsAnswers[key]) {
    insp.value.ahsAnswers[key] = { val: '', note: '', proofs: [], confirmed: false, unableReason: '', unableOwner: '' }
  }
  if (!Array.isArray(insp.value.ahsAnswers[key].proofs)) insp.value.ahsAnswers[key].proofs = []
  return insp.value.ahsAnswers[key]
}

function pickedOptOf(st) {
  const val = insp.value?.ahsAnswers?.[st.key]?.val
  return val ? (st.options.find(o => o.val === val) || null) : null
}

function canConfirmStep(st) {
  const a = ansOf(st.key)
  if (!a.val) return false
  if ((a.proofs || []).length === 0) return false
  const opt = st.options.find(o => o.val === a.val)
  if (opt?.isUnable && (!a.unableReason?.trim() || !a.unableOwner?.trim())) return false
  return true
}

function stepBlockReason(st) {
  const a = ansOf(st.key)
  if (!a.val) return '请先选一项成色或状态'
  if ((a.proofs || []).length === 0) return '选好后请拍 1 张照片或传图，再点下一步'
  return '选了「当前测不了」时，请写一下原因和谁来补测'
}

const collapsedSteps = computed(() => {
  if (!insp.value) return []
  return activeSteps.value.filter(
    st => (insp.value.submitted || editingKey.value !== st.key) && isStepConfirmedItem(insp.value, st)
  )
})

function onCollapsedRowClick(st) {
  if (insp.value?.submitted) {
    const pf = ansOf(st.key).proofs?.[0]
    if (pf) previewProof.value = pf
    else notify('已归档工单锁定修改，点击缩略图可放大复核凭证', 'info')
    return
  }
  editingKey.value = st.key
}

const currentActiveStep = computed(() => {
  if (!insp.value || insp.value.submitted) return null
  if (editingKey.value) {
    const found = activeSteps.value.find(st => st.key === editingKey.value)
    if (found) return found
  }
  return activeSteps.value.find(st => !isStepConfirmedItem(insp.value, st)) || null
})

const currentPickedOpt = computed(() => (currentActiveStep.value ? pickedOptOf(currentActiveStep.value) : null))

const showFinalSection = computed(() => Boolean(insp.value && (insp.value.submitted || !currentActiveStep.value)))

function selectStepOption(st, opt) {
  const a = ansOf(st.key)
  a.val = opt.val
  a.confirmed = false
  if (opt.triggersSealed) {
    insp.value.ahsMultiFaults = []
    insp.value.ahsMultiConfirmed = true
  }
  const seriousRe = /CRACK|MISMATCH|WRONG|BOOT_FAIL|BROKEN|ACTIVATED|ABNORMAL|FAKE|DEAD|LOST|LOCK|SUSPECT/
  const seriousTextRe = /碎|断裂|缺角|无法开机|无法激活|无法退出|有锁|后封|已激活|不显示|漏液|花屏|受潮|进水|不符/
  if (opt.isDefect && (seriousRe.test(opt.val) || seriousTextRe.test(opt.label || ''))) {
    insp.value.targetZone = '异常隔离（不可售）'
  } else if (opt.isUnable) {
    insp.value.targetZone = '待补证/待补测'
  }
}

function switchBackToUsedMode() {
  if (!insp.value || insp.value.submitted) return
  if (curTree.value.entryStep.key === 'usage_mode' && insp.value.ahsAnswers?.usage_mode?.val === 'SEALED_NEW') {
    const opt = curTree.value.entryStep.options[0]
    const a = ansOf('usage_mode')
    a.val = opt.val
    a.confirmed = Boolean((a.proofs || []).length > 0)
    insp.value.ahsMultiConfirmed = false
    editingKey.value = a.confirmed ? '' : 'usage_mode'
    return
  }
  for (const st of activeSteps.value) {
    const val = insp.value.ahsAnswers?.[st.key]?.val
    const opt = val ? st.options.find(o => o.val === val) : null
    if (opt?.triggersSealed) {
      insp.value.ahsAnswers[st.key].val = ''
      insp.value.ahsAnswers[st.key].confirmed = false
      editingKey.value = st.key
      insp.value.ahsMultiConfirmed = false
      break
    }
  }
}

function quickSnapProof(st, opt) {
  const got = attachStepProof(insp.value, st.key, opt)
  if (got) notify(`已抓拍并绑定凭证「${got.label}」`, 'ok')
}

function onStepFileUpload(ev, st, opt) {
  const files = Array.from(ev.target?.files || [])
  for (const f of files) {
    const reader = new FileReader()
    reader.onload = () => {
      attachStepProof(insp.value, st.key, opt, String(reader.result || ''), f.name)
      notify(`已上传真实凭证：${f.name}`, 'ok')
    }
    reader.readAsDataURL(f)
  }
  ev.target.value = ''
}

function confirmAndAdvance(st) {
  if (!canConfirmStep(st)) {
    notify(stepBlockReason(st), 'err')
    return
  }
  const a = ansOf(st.key)
  a.confirmed = true
  editingKey.value = ''
}

function toggleMultiFault(code) {
  ensureAhsFields(insp.value)
  const arr = insp.value.ahsMultiFaults
  const i = arr.indexOf(code)
  if (i >= 0) arr.splice(i, 1)
  else arr.push(code)
  insp.value.ahsMultiConfirmed = arr.length === 0 ? false : true
}

function confirmAllMultiNormal(checked) {
  ensureAhsFields(insp.value)
  if (checked) insp.value.ahsMultiFaults = []
  insp.value.ahsMultiConfirmed = checked
}

const multiProofList = computed(() => {
  const mp = insp.value?.ahsMultiProofs || {}
  return Object.entries(mp).flatMap(([code, arr]) => (arr || []).map(p => ({ ...p, faultCode: code })))
})

function quickSnapMultiProof() {
  const codes = insp.value?.ahsMultiFaults || []
  if (!codes.length) return
  const firstCode = codes[0]
  const lbl = (curTree.value.multiFaults || []).find(m => m.code === firstCode)?.label || firstCode
  attachMultiFaultProof(insp.value, firstCode, lbl)
  notify('已抓拍功能异常实拍凭证', 'ok')
}

function onMultiFileUpload(ev) {
  const codes = insp.value?.ahsMultiFaults || []
  if (!codes.length) return
  const firstCode = codes[0]
  const lbl = (curTree.value.multiFaults || []).find(m => m.code === firstCode)?.label || firstCode
  for (const f of Array.from(ev.target?.files || [])) {
    const reader = new FileReader()
    reader.onload = () => {
      attachMultiFaultProof(insp.value, firstCode, lbl, String(reader.result || ''), f.name)
      notify(`已上传异常凭证：${f.name}`, 'ok')
    }
    reader.readAsDataURL(f)
  }
  ev.target.value = ''
}

function removeMultiProofItem(pf) {
  removeMultiFaultProof(insp.value, pf.faultCode, pf.id)
}

function summaryInfoOf(item) {
  ensureAhsFields(item)
  const tree = getTreeForInspection(item)
  const steps = activeStepsOf(item)
  const mode = usageModeOf(item)
  let unsetCount = 0
  let unableCount = 0
  let invalidUnable = ''
  let hasMismatchOrCrack = false
  let suggestGrade = mode === 'SEALED_NEW' ? '全新原封未激活' : '98新·准新'
  const defectList = []
  const missingProofSteps = []

  const seriousRe = /CRACK|MISMATCH|WRONG|BOOT_FAIL|BROKEN|ACTIVATED|ABNORMAL|FAKE|DEAD|LOST|LOCK|SUSPECT/
  const seriousTextRe = /碎|断裂|缺角|无法开机|无法激活|无法退出|有锁|后封|已激活|不显示|漏液|花屏|受潮|进水|不符/

  for (const st of steps) {
    const a = item?.ahsAnswers?.[st.key]
    const opt = st.options.find(o => o.val === a?.val)
    if (!opt || a.confirmed === false) {
      unsetCount += 1
    }
    if (opt) {
      if ((a?.proofs || []).length === 0) missingProofSteps.push(st.title)
      if (opt.suggestGrade) suggestGrade = opt.suggestGrade
      if (opt.isDefect) {
        defectList.push(`${st.title.replace(/^\d+\.\s*/, '')}：${opt.label}${a?.note ? `（${a.note}）` : ''}`)
        if (seriousRe.test(opt.val) || seriousTextRe.test(opt.label || '')) {
          hasMismatchOrCrack = true
        }
      }
      if (opt.isUnable) {
        unableCount += 1
        if (!a?.unableReason?.trim() || !a?.unableOwner?.trim()) invalidUnable = st.title
      }
    }
  }

  for (const fc of item?.ahsMultiFaults || []) {
    const mf = (tree.multiFaults || []).find(x => x.code === fc)
    if (mf) defectList.push(`功能异常：${mf.label}`)
  }
  if ((item?.ahsMultiFaults || []).length > 0 && (suggestGrade.includes('98') || suggestGrade.includes('99'))) {
    suggestGrade = '功能微瑕·待披露'
  }

  const needMulti = mode !== 'SEALED_NEW' && Boolean(tree.multiFaults?.length)
  const multiReady = !needMulti || Boolean(item?.ahsMultiConfirmed || (item?.ahsMultiFaults || []).length > 0)
  const mpCount = Object.values(item?.ahsMultiProofs || {}).reduce((acc, arr) => acc + (arr?.length || 0), 0)
  const multiProofReady = (item?.ahsMultiFaults || []).length === 0 || mpCount > 0

  return {
    usageMode: mode,
    unsetCount,
    unableCount,
    invalidUnable,
    hasMismatchOrCrack,
    suggestGrade,
    defectList,
    missingProofSteps,
    multiReady,
    multiProofReady
  }
}

const curSummary = computed(() => summaryInfoOf(insp.value))
const totalStepCount = computed(() => (insp.value ? totalCountOf(insp.value) : 9))
const confirmedCount = computed(() => (insp.value ? confirmedCountOf(insp.value) : 0))

const submitCheck = computed(() => {
  const i = insp.value
  const s = curSummary.value
  if (!i) return { ok: false, why: '还没选验货单' }
  if (s.unsetCount > 0) return { ok: false, why: `还有 ${s.unsetCount} 步没选完并传照片` }
  if (s.missingProofSteps.length > 0) return { ok: false, why: `「${s.missingProofSteps[0]}」还没传实拍图` }
  if (!s.multiReady) return { ok: false, why: '请先在「功能情况」勾选异常项，或点「已测全正常」' }
  if (!s.multiProofReady) return { ok: false, why: '选了功能异常，请传 1 张异常照片或录屏图' }
  if ((s.hasMismatchOrCrack || s.unableCount > 0) && i.targetZone === '已复核可售') {
    return { ok: false, why: '有碎屏、货不对版或待补测项，请改选「异常隔离」或「待补测」库区' }
  }
  return { ok: true, why: '' }
})

function submitInspection() {
  submitAihuishouInspection(insp.value, curSummary.value)
}

function goNextPending() {
  const next = pendingInspections.value[0]
  if (next) enterInspection(next)
  else backToGallery()
}

function stepGuideOf(st) {
  if (!st) return null
  if (st.guide && (st.guide.rule || st.guide.images?.length || st.guide.optionGallery?.length)) {
    return st.guide
  }
  if (st.guideKey && AIHUISHOU_GUIDES[st.guideKey]) {
    return AIHUISHOU_GUIDES[st.guideKey]
  }
  return null
}

function guidePhotoCount(st) {
  const g = stepGuideOf(st)
  if (!g) return 0
  return (g.images?.length || 0) + (g.optionGallery?.length || 0)
}

function stepHasOptionThumbs(st) {
  return Boolean(st?.options?.some(o => Boolean(o.thumb)))
}

function optGridClass(st) {
  const hasImg = stepHasOptionThumbs(st)
  const n = st?.options?.length || 0
  if (!hasImg) return n >= 5 ? 'textonly cols-3' : 'textonly cols-2'
  if (n === 3) return 'visual cols-3'
  if (n === 4) return 'visual cols-2 compact'
  if (n >= 5) return 'visual cols-3 compact'
  return 'visual cols-2'
}

function onStepSelectChange(id) {
  const target = (store.data.inspections || []).find(x => x.id === id)
  if (target) enterInspection(target)
}

function selectRailStep(st) {
  if (!st || !insp.value) return
  if (insp.value.submitted) {
    const pf = ansOf(st.key).proofs?.[0]
    if (pf) previewProof.value = pf
    else notify('已归档工单锁定修改，点击缩略图可放大复核凭证', 'info')
    return
  }
  editingKey.value = st.key
}

function selectFinalRail() {
  if (!insp.value) return
  editingKey.value = ''
  if (!showFinalSection.value) {
    notify('请先完成当前单选步骤，或点击左侧任意步骤逐项核对', 'info')
  }
}

function openStepGuide(st) {
  activeGuide.value = stepGuideOf(st)
}

function openThumbPreview(opt) {
  const imgUrl = opt.images?.[0] || opt.thumb
  if (!imgUrl) return
  previewProof.value = { label: `判别图例 · ${opt.label}`, ts: opt.desc || opt.proofPrompt || '', url: imgUrl }
}

function saveGap() {
  logRecordingInterrupt(insp.value, gapText.value)
  gapText.value = ''
  gapModal.value = false
}
</script>

<style scoped>
/* 外层待验包裹画廊：桌面 3 列巨卡巨字巨图（保持头部紧凑与等高对齐） */
.gal .grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.gal .gc {
  height: 100%;
}
.gal .gc .body {
  padding: 16px 18px 18px;
  gap: 6px;
}
.gal .gc .body h3 {
  font-size: 18px;
  line-height: 1.35;
}
.gal .gc .body .sub {
  font-size: 13.5px;
  line-height: 1.45;
}
.gal .gc .why {
  margin-top: auto;
  font-size: 14.5px;
  padding: 10px 12px;
}
.gal .gc .badge {
  font-size: 13px;
  padding: 5px 10px;
}
.gal .gc .kind {
  font-size: 12.5px;
  padding: 4px 10px;
}
.gal .gc .srcb {
  font-size: 12.5px;
  padding: 4px 10px;
}

/* 外层 21 类快速横条 & 目录浏览器 */
.ahs-cat-strip { padding: 14px 18px; margin-bottom: 14px; }
.cat-pill-wrap { display: flex; flex-wrap: wrap; gap: 8px; }
.cat-pill-btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
  border-radius: 999px; border: 1px solid var(--line); background: var(--soft);
  color: var(--ink); font-size: 13.5px; font-weight: 700; cursor: pointer;
}
.cat-pill-btn:hover { border-color: var(--acc); background: var(--acc-soft); color: var(--acc); }
.cat-pill-btn small { font-size: 12px; font-weight: 600; color: var(--mute); }

.dir-search-hit { padding: 12px 16px; margin-bottom: 12px; background: var(--acc-soft); border: 1px solid #bfdbfe; display: grid; gap: 8px; }
.dir-hit-chips { display: flex; gap: 8px; flex-wrap: wrap; }

.dir-layout { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 18px; align-items: start; }
.dir-side { padding: 16px; display: grid; gap: 12px; max-height: calc(100vh - 200px); overflow-y: auto; }
.dir-grp { display: grid; gap: 6px; }
.dir-grp-title { font-size: 12.5px; font-weight: 800; color: var(--mute); padding: 2px 4px; }
.dir-cat-btn {
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
  padding: 9px 12px; border-radius: 8px; border: 1px solid transparent; background: var(--soft);
  color: var(--ink); font-size: 14px; font-weight: 600; text-align: left; cursor: pointer;
}
.dir-cat-btn:hover { border-color: var(--acc); }
.dir-cat-btn.on { background: var(--acc); color: #fff; font-weight: 700; }
.dir-cat-btn.on .dir-step-tag { background: rgba(255,255,255,.22); color: #fff; }
.dir-step-tag { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: var(--panel); color: var(--mute); }

.dir-main { display: grid; gap: 14px; }
.dir-toolbar { padding: 12px 16px; }
.dir-detail-head { display: grid; gap: 12px; }
.dir-step-flow { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ahs-step-flow-pill {
  padding: 5px 12px; border-radius: 999px; font-size: 13px; font-weight: 600;
  background: var(--soft); border: 1px solid var(--line); color: var(--ink2);
}
.ahs-step-flow-pill.first { background: var(--acc-soft); border-color: var(--acc); color: var(--acc); font-weight: 700; }
.ahs-step-flow-pill.multi { background: var(--amb-soft); border-color: var(--amb); color: var(--amb-ink); font-weight: 700; }

.dir-catalog-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.dir-model-card {
  border: 1.5px solid var(--line); border-radius: 14px; background: var(--panel);
  display: flex; flex-direction: column; overflow: hidden; cursor: pointer;
  transition: border-color .14s, transform .12s;
}
.dir-model-card:hover { border-color: var(--acc); transform: translateY(-2px); }
.dir-m-imgbox { position: relative; aspect-ratio: 4 / 3; background: #fff; border-bottom: 1px solid var(--line); overflow: hidden; }
.dir-m-imgbox img { width: 100%; height: 100%; display: block; }
.dir-cat-badge {
  position: absolute; left: 10px; top: 10px; padding: 4px 10px; border-radius: 8px;
  background: rgba(15,23,42,.82); color: #fff; font-size: 12.5px; font-weight: 700;
}
.dir-step-badge {
  position: absolute; right: 10px; bottom: 10px; padding: 4px 10px; border-radius: 999px;
  background: var(--acc); color: #fff; font-size: 12.5px; font-weight: 800;
}
.dir-m-body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.dir-m-body h3 { margin: 0; font-size: 17px; font-weight: 800; color: var(--ink); line-height: 1.35; }
.dir-m-body .btn { margin-top: auto; }
.ahs-contain { object-fit: contain !important; background: #fff; padding: 12px; }

/* 巨幅桌面弹出图例与预览 */
.ahs-guide-modal {
  width: min(1180px, 94vw);
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px 32px;
}
.ahs-zoom-modal {
  width: min(1100px, 94vw);
  max-height: 92vh;
  overflow-y: auto;
  padding: 24px 28px;
}
.guide-modal-hdr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}
.guide-modal-hdr h3 { font-size: 24px; font-weight: 800; margin: 0; }
.guide-rule-txt { font-size: 17.5px; line-height: 1.8; color: var(--ink2); white-space: pre-line; margin: 12px 0 18px; }
.guide-imgs-stack { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; margin-bottom: 18px; }
.guide-imgs-stack img { width: 100%; height: 360px; object-fit: contain; background: #fff; padding: 10px; border-radius: 12px; border: 1px solid var(--line); cursor: zoom-in; }
.guide-opt-wrap { display: grid; gap: 12px; margin-top: 10px; }
.guide-opt-cap { font-size: 18px; font-weight: 800; color: var(--ink); }
.guide-opt-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.guide-opt-item { display: grid; gap: 12px; padding: 16px; border-radius: 12px; border: 1px solid var(--line); background: var(--soft); cursor: pointer; }
.guide-opt-item:hover { border-color: var(--acc); }
.guide-opt-imgbox { width: 100%; height: 240px; background: #fff; border-radius: 10px; border: 1px solid var(--line); padding: 8px; display: grid; place-items: center; overflow: hidden; }
.guide-opt-imgbox img { width: 100%; height: 100%; object-fit: contain; display: block; }
.guide-opt-meta b { display: block; font-size: 18px; color: var(--ink); margin-bottom: 6px; }
.guide-opt-meta p { margin: 0; font-size: 15px; color: var(--ink2); line-height: 1.55; white-space: pre-line; }
.ahs-zoom-img { width: 100%; max-height: 76vh; min-height: 420px; object-fit: contain; border-radius: 12px; border: 1px solid var(--line); background: #fff; margin-top: 14px; }
.ahs-big-btn { font-size: 17px; padding: 11px 26px; }

/* 内部双栏宽屏桌面体验（极窄单行顶栏 + 左紧凑纵向步骤条 + 右一屏免拖动多列卡片 & 底部横排凭证停靠栏） */
.ahs-shell { width: 100%; max-width: none; margin: 0; display: grid; gap: 10px; }
.ahs-topcard {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 7px 14px; flex-wrap: nowrap; min-width: 0; position: relative;
}
.ahs-top-left { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }
.ahs-top-right { display: flex; align-items: center; gap: 8px; flex: none; }
.ahs-hero-img { width: 34px; height: 34px; object-fit: contain; background: #fff; padding: 2px; border-radius: 7px; border: 1px solid var(--line); flex: none; cursor: zoom-in; }
.ahs-hero-name {
  margin: 0; font-size: 16.5px; font-weight: 800; color: var(--ink);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0;
}
.top-pop-wrap { position: relative; }
.ahs-top-pop {
  position: absolute; right: 0; top: calc(100% + 8px); z-index: 60;
  width: min(460px, 90vw); padding: 14px 16px; display: grid; gap: 10px;
  box-shadow: 0 18px 40px rgba(15,23,42,.22); border: 1.5px solid var(--line);
}
.ahs-top-pop label { display: grid; gap: 4px; font-size: 12.5px; font-weight: 700; color: var(--ink2); }
.ahs-top-pop .inp { font-size: 13.5px; padding: 6px 10px; }
.top-pop-meta { font-size: 12.5px; line-height: 1.55; color: var(--ink2); background: var(--soft); padding: 8px 10px; border-radius: 8px; display: grid; gap: 3px; }

.ahs-body-split {
  display: grid;
  grid-template-columns: 228px minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

/* 左侧紧凑纵向步骤条 */
.ahs-step-rail {
  position: sticky;
  top: 8px;
  padding: 10px 10px;
  display: grid;
  gap: 8px;
  max-height: calc(100vh - 130px);
  overflow-y: auto;
  overflow-x: hidden;
  min-width: 0;
}
.rail-head { display: grid; gap: 6px; padding-bottom: 8px; border-bottom: 1px solid var(--line); min-width: 0; }
.rail-head-top { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
.rail-cap { font-size: 13.5px; font-weight: 800; color: var(--ink); }
.ahs-prog-track { width: 100%; height: 7px; border-radius: 999px; background: var(--soft); overflow: hidden; border: 1px solid var(--line); }
.ahs-prog-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #2563eb); transition: width .22s ease; }
.ahs-prog-num { font-size: 15px; font-weight: 900; color: var(--acc); white-space: nowrap; }

.rail-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; min-width: 0; }
.rail-item {
  width: 100%; min-width: 0; box-sizing: border-box;
  display: flex; align-items: center; gap: 8px; padding: 7px 9px;
  border-radius: 9px; border: 1px solid var(--line); background: var(--soft);
  cursor: pointer; transition: border-color .14s, background .14s;
}
.rail-item:hover { border-color: var(--acc); }
.rail-item.done { background: var(--grn-soft); border-color: #86efac; }
.rail-item.done.defect { background: var(--red-soft); border-color: #fca5a5; }
.rail-item.cur {
  background: var(--acc-soft); border: 2px solid var(--acc);
  box-shadow: inset 4px 0 0 var(--acc);
}
.rail-idx {
  width: 22px; height: 22px; border-radius: 50%; flex: none;
  display: grid; place-items: center; font-size: 12px; font-weight: 800;
  background: var(--panel); color: var(--ink2); border: 1px solid var(--line);
}
.rail-item.done .rail-idx { background: var(--grn); color: #fff; border-color: transparent; }
.rail-item.done.defect .rail-idx { background: var(--red); }
.rail-item.cur .rail-idx { background: var(--acc); color: #fff; border-color: transparent; }
.rail-txt { min-width: 0; flex: 1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 1px; overflow: hidden; }
.rail-title { font-size: 13.5px; font-weight: 800; color: var(--ink); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rail-ans { display: flex; justify-content: space-between; align-items: center; gap: 4px; font-size: 11.5px; color: var(--grn-ink); font-weight: 700; min-width: 0; }
.rail-item.done.defect .rail-ans { color: var(--red-ink); }
.rail-picked { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rail-pf-cnt { flex: none; padding: 0 5px; border-radius: 999px; background: var(--panel); color: var(--ink2); font-size: 11px; border: 1px solid var(--line); }
.rail-state-cur { font-size: 11.5px; font-weight: 800; color: var(--acc); }
.rail-state-todo { font-size: 11.5px; color: var(--mute); }

.ahs-main-stage { min-width: 0; display: grid; gap: 12px; }
.ahs-active-card { padding: 14px 18px; display: grid; gap: 12px; border: 2px solid var(--acc); }
.ahs-active-card.final { border-color: var(--line); padding: 20px 24px; }
.ahs-step-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: nowrap; }
.ahs-step-head-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
.ahs-step-head-right { display: flex; align-items: center; gap: 8px; flex: none; }
.ahs-step-title { margin: 0; font-size: 24px; font-weight: 900; color: var(--ink); line-height: 1.2; white-space: nowrap; }
.guide-btn {
  padding: 6px 14px; border-radius: 999px; background: var(--acc-soft); color: var(--acc);
  border: 1.5px solid var(--acc); font-size: 14.5px; font-weight: 800; cursor: pointer; white-space: nowrap;
}
.guide-btn:hover { background: var(--acc); color: #fff; }

/* 一屏免拖动自适应多列大图选项网格 */
.ahs-opt-list { display: grid; gap: 12px; }
.ahs-opt-list.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.ahs-opt-list.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.ahs-opt-card {
  border: 1.5px solid var(--line); border-radius: 14px; background: var(--panel);
  overflow: hidden; transition: border-color .14s, background .14s;
  display: flex; flex-direction: column; align-items: stretch; justify-content: space-between;
  gap: 10px; padding: 12px 14px; text-align: left; cursor: pointer;
}
.ahs-opt-card:not(.visual) { padding: 18px 20px; min-height: 78px; justify-content: center; }
.ahs-opt-card:hover { border-color: var(--acc); }
.ahs-opt-card.sel { border: 2.5px solid var(--grn); background: var(--grn-soft); }
.ahs-opt-card.sel.defect { border-color: var(--red); background: var(--red-soft); }
.ahs-opt-card.sel.unable { border-color: var(--amb); background: var(--amb-soft); }

.ahs-opt-list.compact { gap: 10px; }
.ahs-opt-list.compact .ahs-opt-card { padding: 9px 11px; gap: 7px; }
.ahs-opt-thumb {
  position: relative; width: 100%; height: 195px; border-radius: 10px;
  overflow: hidden; border: 1px solid var(--line); cursor: zoom-in; background: #fff; padding: 6px; flex: none;
}
.ahs-opt-list.cols-2:not(.compact) .ahs-opt-thumb { height: 220px; }
.ahs-opt-list.compact .ahs-opt-thumb { height: 120px; }
.ahs-opt-thumb img { width: 100%; height: 100%; object-fit: contain; display: block; background: #fff; }
.ahs-zoom-ic {
  position: absolute; right: 7px; bottom: 7px; font-size: 12px; font-weight: 700;
  background: rgba(15,23,42,.8); color: #fff; padding: 3px 8px; border-radius: 999px;
}
.ahs-opt-foot { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; width: 100%; }
.ahs-opt-text { flex: 1; min-width: 0; }
.ahs-opt-title { font-size: 19px; font-weight: 800; color: var(--ink); line-height: 1.3; }
.ahs-opt-list.compact .ahs-opt-title { font-size: 16.5px; }
.ahs-opt-desc {
  font-size: 13.5px; color: var(--ink2); margin-top: 4px; line-height: 1.45;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ahs-opt-right { display: flex; align-items: center; gap: 6px; flex: none; padding-top: 2px; }
.ahs-opt-right .tag { font-size: 12px; padding: 2px 7px; }
.ahs-radio { width: 22px; height: 22px; border-radius: 50%; border: 2.5px solid #94a3b8; flex: none; }
.ahs-opt-card.sel .ahs-radio { border-color: var(--grn); background: radial-gradient(circle, var(--grn) 48%, transparent 52%); }
.ahs-opt-card.sel.defect .ahs-radio { border-color: var(--red); background: radial-gradient(circle, var(--red) 48%, transparent 52%); }
.ahs-opt-card.sel.unable .ahs-radio { border-color: var(--amb); background: radial-gradient(circle, var(--amb) 48%, transparent 52%); }

/* 底部横排固定凭证停靠栏（不撑爆上面卡片） */
.ahs-proof-dock {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 10px 14px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--soft);
}
.ahs-proof-dock.active { border-color: var(--acc); background: var(--acc-soft); }
.ahs-proof-dock.idle { justify-content: center; font-size: 14px; font-weight: 700; color: var(--mute); padding: 10px 14px; }
.dock-left { flex: 1; min-width: 240px; display: grid; gap: 6px; }
.dock-prompt { display: flex; align-items: center; gap: 8px; font-size: 14.5px; color: var(--ink); flex-wrap: wrap; }
.dock-extras { display: flex; gap: 8px; flex-wrap: wrap; }
.dock-inp { padding: 5px 10px; font-size: 13.5px; flex: 1; min-width: 170px; }
.dock-thumbs { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.ahs-pf-item {
  position: relative; display: flex; align-items: center; padding: 3px;
  border-radius: 8px; border: 1px solid var(--line); background: var(--panel);
}
.ahs-pf-item img { width: 52px; height: 40px; border-radius: 6px; object-fit: contain; background: #fff; cursor: zoom-in; }
.ahs-pf-del { position: absolute; right: -6px; top: -6px; width: 18px; height: 18px; border-radius: 50%; background: var(--red); color: #fff; font-size: 12px; font-weight: 800; line-height: 1; }
.dock-actions { display: flex; align-items: center; gap: 8px; flex: none; flex-wrap: wrap; }
.dock-actions .btn { font-size: 14.5px; padding: 8px 14px; }
.dock-next-btn { font-size: 15.5px !important; padding: 9px 18px !important; font-weight: 800; }
.ahs-file-lbl { position: relative; overflow: hidden; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }
.ahs-file-lbl input[type=file] { position: absolute; inset: 0; opacity: 0; cursor: pointer; }

.ahs-multi-box h2, .ahs-summary-panel h2 { font-size: 24px !important; font-weight: 900; }
.fault-chips { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
.fault-chip { padding: 15px 18px; border: 1.5px solid var(--line); border-radius: 12px; background: var(--panel); text-align: left; font-size: 16px; font-weight: 700; color: var(--ink2); }
.fault-chip:hover:not([disabled]) { background: var(--soft); border-color: var(--acc); }
.fault-chip.on { border-color: var(--red); background: var(--red-soft); color: var(--red-ink); font-weight: 800; }
.ahs-normal-confirm { margin-top: 14px; padding: 14px 18px; border-radius: 12px; background: var(--grn-soft); border: 1.5px solid #86efac; }
.ahs-normal-confirm label { font-size: 17px !important; }

.ahs-summary-panel { border-top: 1.5px solid var(--line); padding-top: 18px; display: grid; gap: 14px; }
.ahs-sum-box { padding: 14px 18px; border-radius: 12px; border: 1px solid var(--line); font-size: 15.5px; }
.ahs-sum-box.grn { background: var(--grn-soft); border-color: #86efac; }
.ahs-sum-box.amb { background: var(--amb-soft); border-color: #fde68a; }
.def-ul { margin: 8px 0 0; padding-left: 4px; list-style: none; display: grid; gap: 5px; font-size: 14.5px; color: var(--red-ink); font-weight: 700; }

.ahs-bin-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.ahs-bin-grid label { display: grid; gap: 6px; font-size: 14.5px; font-weight: 700; color: var(--ink2); }
.ahs-bin-grid .inp { font-size: 15px; padding: 9px 12px; }
.ck-inline { display: flex !important; align-items: center; gap: 8px; cursor: pointer; }
</style>
