<template>
  <div class="gal reception-gal">
    <header class="head">
      <div class="ttl">
        <h1>上门回收与自提<Q k="reception" /></h1>
        <p class="sum">
          <button class="big amb" @click="flt = flt === 'pickup' ? 'all' : 'pickup'">
            <b>{{ activePickups.length }}</b> 单自提待备货/收款
          </button>
          <button class="big red" @click="flt = flt === 'recycle' ? 'all' : 'recycle'">
            <b>{{ activeRecycles.length }}</b> 单上门回收待办
          </button>
          <button class="big grn" @click="flt = flt === 'done' ? 'all' : 'done'">
            <b>{{ doneCards.length }}</b> 单已结案
          </button>
        </p>
      </div>

      <div class="tools">
        <label class="search">
          <Icon name="search" />
          <input v-model="q" placeholder="搜客户、手机号、取货码、货号、型号" />
        </label>
        <button class="btn pri" :disabled="locked" @click="walkinModal = true">+ 登记上门回收</button>
        <div class="more-wrap" @click.stop>
          <button class="more-btn" :class="{ on: hdrMoreOpen }" aria-label="更多操作" @click="hdrMoreOpen = !hdrMoreOpen">
            <Icon name="more" />
          </button>
          <div v-if="hdrMoreOpen" class="more-pop">
            <button :disabled="locked" @click="hdrMoreOpen = false; salesPickupModal = true"><Icon name="truck" />呼叫销售建自提单</button>
            <button @click="hdrMoreOpen = false; openHelp('reception')"><Icon name="help" />查看本页操作帮助</button>
          </div>
        </div>
      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="接待类型筛选">
        <button :class="{ on: flt === 'all' }" @click="flt = 'all'">全部进行中（异常/待办置顶）</button>
        <button :class="{ on: flt === 'pickup' }" @click="flt = 'pickup'">
          <i class="dot amb"></i>自提备货与收款 <em>{{ activePickups.length }}</em>
        </button>
        <button :class="{ on: flt === 'recycle' }" @click="flt = 'recycle'">
          <i class="dot red"></i>上门回收接机 <em>{{ activeRecycles.length }}</em>
        </button>
        <button :class="{ on: flt === 'done' }" @click="flt = 'done'">
          <i class="dot grn"></i>已结案队列 <em>{{ doneCards.length }}</em>
        </button>
      </div>
    </div>

    <!-- 进行中置顶画廊（外层干净卡片，点进去按步骤执行） -->
    <section v-if="shownActive.length" class="grp">
      <h2><i class="dot red"></i>进行中接待 · 点开按步骤备货收款或验货上架<em>{{ shownActive.length }}</em></h2>
      <div class="grid">
        <article
          v-for="c in shownActive"
          :key="c.uid"
          class="gc"
          :class="c.lvl"
          tabindex="0"
          @click="openCardDrawer(c)"
          @keydown.enter="openCardDrawer(c)"
        >
          <div class="img">
            <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
            <div v-else class="noimg"><b>{{ c.kindLabel }}</b><span>{{ c.codePill }}</span></div>
            <span class="badge" :class="c.lvl">{{ c.badge }}</span>
            <span class="kind">{{ c.kindLabel }}</span>
            <span class="srcb">{{ c.codePill }}</span>
          </div>
          <div class="body">
            <h3>{{ c.title }}</h3>
            <p class="sub mono">{{ c.subLine }}</p>
            <div class="sd-addr" style="margin-top:8px">
              <b>{{ c.guestLine }}</b>
              <div class="muted" style="font-size:12px;margin-top:2px">{{ c.metaLine }}</div>
            </div>
            <div class="why" :class="c.lvl">
              <span>{{ c.cue }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <div v-else-if="flt !== 'done'" class="card" style="margin-top:20px;background:var(--grn-soft);border:1px solid #bfead3">
      <b style="color:var(--grn-ink)">✓ 当前没有进行中的上门回收或现场自提单</b>
    </div>

    <!-- 已结案正常队列：搜索或切换「已结案」时直出；默认安静折叠在底部 -->
    <section v-if="(flt === 'done' || q.trim()) && shownDone.length" class="grp">
      <h2><i class="dot grn"></i>已自提出库 / 已回收入库结案<em>{{ shownDone.length }}</em></h2>
      <div class="grid">
        <article
          v-for="c in shownDone"
          :key="c.uid"
          class="gc grn"
          tabindex="0"
          @click="openCardDrawer(c)"
          @keydown.enter="openCardDrawer(c)"
        >
          <div class="img">
            <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
            <div v-else class="noimg"><b>已结案</b></div>
            <span class="badge grn">{{ c.badge }}</span>
            <span class="kind">{{ c.kindLabel }}</span>
          </div>
          <div class="body">
            <h3>{{ c.title }}</h3>
            <p class="sub mono">{{ c.subLine }}</p>
            <div class="why grn"><span>{{ c.cue }}</span></div>
          </div>
        </article>
      </div>
    </section>

    <details v-else-if="flt === 'all' && !q.trim() && shownDone.length" class="qfold">
      <summary>
        <span>✓ 已结案队列（{{ shownDone.length }} 单，已扫码自提出库 / 已公账结算入库）· 平时不用管，搜索或点击展开</span>
        <span class="tag grn">点击展开 ▾</span>
      </summary>
      <div class="qfold-body">
        <div class="grid">
          <article
            v-for="c in shownDone"
            :key="c.uid"
            class="gc grn"
            tabindex="0"
            @click="openCardDrawer(c)"
            @keydown.enter="openCardDrawer(c)"
          >
            <div class="img">
              <img v-if="c.thumb" :src="c.thumb" :alt="c.title" />
              <div v-else class="noimg"><b>已结案</b></div>
              <span class="badge grn">{{ c.badge }}</span>
              <span class="kind">{{ c.kindLabel }}</span>
            </div>
            <div class="body">
              <h3>{{ c.title }}</h3>
              <p class="sub mono">{{ c.subLine }}</p>
              <div class="why grn"><span>{{ c.cue }}</span></div>
            </div>
          </article>
        </div>
      </div>
    </details>

    <!-- 右侧分步引导抽屉 -->
    <StepDrawer
      :open="Boolean(activeCard)"
      :title="activeCard?.title || ''"
      :subtitle="activeCard ? `${activeCard.kindLabel} · ${activeCard.subLine}` : ''"
      :badge="activeCard?.badge || ''"
      :badge-cls="activeCard?.lvl || 'acc'"
      :thumb="activeCard?.thumb || ''"
      :steps="drawerSteps"
      :active-step="drawerStep"
      @close="activeUid = ''"
      @step="drawerStep = $event"
    >
      <template v-if="activeCard">
        <!-- ================= 自提销售分支（销售建单 -> 仓管备货 -> 验货 -> 核验收款 -> 扫码出库） ================= -->
        <template v-if="activeCard.kind === 'pickup'">
          <div v-if="activeCard.raw.status === 'WAIT_SALES_ORDER'" class="sd-card warn">
            <b>等待销售工作台建自提单并锁价</b>
            <p class="muted" style="font-size:13px">
              实物 <code>#{{ activeCard.raw.skuCode }}</code> 已为到店客人 <b>{{ activeCard.raw.buyer }}</b> 锁库防线上重卖。
              销售建好自提单并锁定成交价后，再开始备货与收款，仓管不自定售价。
            </p>
            <div class="pay-box">
              <label style="display:grid;gap:4px;font-size:12.5px;font-weight:600">
                销售锁定成交价（元 · 仅由销售侧传入）
                <input v-model.number="salesSimPrice" type="number" class="inp mono" />
              </label>
              <button class="btn pri" :disabled="locked" @click="doSimulateSalesOrder(activeCard.raw)">
                ⚡ 模拟销售（{{ activeCard.raw.salesOwner }}）正式建自提单并锁价 ›
              </button>
            </div>
          </div>

          <template v-else>
            <!-- Step 1: 核单备货 -->
            <div v-if="drawerStep === 0" class="sd-card" :class="activeCard.raw.prepared ? 'ok' : ''">
              <b>第 1 步 · 按销售单核对取货码并备货到接待台</b>
              <div class="sd-addr">
                <b>销售自提单：{{ activeCard.raw.salesOrderNo || activeCard.raw.orderNo }}</b>（取货码 <code>{{ activeCard.raw.pickupCode }}</code>）<br />
                <span>买家：{{ activeCard.raw.buyer }} · 销售：{{ activeCard.raw.salesOwner }} · 应收：<b>¥{{ activeCard.raw.amount }}</b></span><br />
                <span>库位：<b>{{ activeCard.raw.locationCode }}</b> · 货号 <code>#{{ activeCard.raw.skuCode }}</code></span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <button
                  v-if="!activeCard.raw.prepared"
                  class="btn pri"
                  :disabled="locked"
                  @click="doPreparePickup(activeCard.raw)"
                >确认已备齐主机与配件袋至接待台 ›</button>
                <span v-else class="tag grn">✓ 已从 {{ activeCard.raw.locationCode }} 备出至 1 楼接待台</span>
              </div>
            </div>

            <!-- Step 2: 1楼接待区现场验货 -->
            <div v-else-if="drawerStep === 1" class="sd-card" :class="activeCard.raw.customerInspected ? 'ok' : ''">
              <b>第 2 步 · 1 楼自提接待区现场验货</b>
              <p class="muted" style="font-size:13px">
                客户严禁进入货架区；在 1 楼接待台通电验清成色与配件。如有价格争议直接转销售 <b>{{ activeCard.raw.salesOwner }}</b> 处理。
              </p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <button
                  v-if="!activeCard.raw.customerInspected"
                  class="btn pri"
                  :disabled="locked || !activeCard.raw.prepared"
                  @click="doCustomerInspected(activeCard.raw)"
                >✓ 客户当面验货无误 · 进入核验收款 ›</button>
                <span v-else class="tag grn">✓ 客户已验货满意</span>
              </div>
            </div>

            <!-- Step 3: 仓管核验收款（严格防少收/私收） -->
            <div v-else-if="drawerStep === 2" class="sd-card" :class="activeCard.raw.paidVerified ? 'ok' : 'warn'">
              <b>第 3 步 · 仓管核验公司收款（禁转个人微信 · 禁少收一分钱）</b>
              <div class="corp-qr">
                <div>
                  <span class="tag acc">销售单锁定应收</span>
                  <div class="mono" style="font-size:26px;font-weight:800;color:var(--ink);margin-top:4px">
                    ¥{{ activeCard.raw.amount }}
                  </div>
                  <p class="muted" style="font-size:12px;margin-top:2px">
                    {{ activeCard.raw.paymentMode === 'PREPAID_ONLINE' ? '客人已在线上付款，核对线上实付凭证一致即可' : '请让客人扫右侧公司对公收款码付款，实收必须等于应收' }}
                  </p>
                </div>
                <div class="qr-badge">
                  <b>公司公账码</b>
                  <span class="mono">泛亚严选企业收款</span>
                </div>
              </div>

              <template v-if="!activeCard.raw.paidVerified">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                  <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                    收款方式
                    <select v-model="payForm.method" class="inp">
                      <option value="对公支付宝收款码">对公支付宝收款码</option>
                      <option value="对公微信商业收款码">对公微信商业收款码</option>
                      <option value="门店对公POS刷卡">门店对公POS刷卡</option>
                      <option value="闲鱼线上担保付款">闲鱼线上已担保付款</option>
                    </select>
                  </label>
                  <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                    核对到账实收金额（元）
                    <input v-model.number="payForm.paidAmount" type="number" class="inp mono" />
                  </label>
                </div>
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  公司到账凭证号 / 流水尾号（选填）
                  <input v-model="payForm.receiptNo" class="inp mono" placeholder="自动或填公司收款流水号" />
                </label>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <Lock
                    :ok="Boolean(activeCard.raw.customerInspected) && Number(payForm.paidAmount) === Number(activeCard.raw.amount) && !locked"
                    :reason="!activeCard.raw.customerInspected ? '请先完成第 2 步客户现场验货' : `实收 ¥${payForm.paidAmount} 与销售锁定应收 ¥${activeCard.raw.amount} 不一致，禁止私自少收！`"
                    kind="pri"
                    @go="doConfirmPay(activeCard.raw)"
                  >确认公司实收与应收一致 · 解锁出库</Lock>
                  <button class="btn sm" :disabled="locked" @click="testUnderpayBlock(activeCard.raw)">
                    演示客人想少付 ¥50（触发防舞弊锁）
                  </button>
                </div>
              </template>
              <span v-else class="tag grn">
                ✓ 已核清实收 ¥{{ activeCard.raw.amount }}（{{ activeCard.raw.paymentMethod }} · {{ activeCard.raw.paymentReceiptNo }}）
              </span>
            </div>

            <!-- Step 4: 扫码核销出库 -->
            <div v-else class="sd-card" :class="activeCard.raw.released ? 'ok' : ''">
              <b>第 4 步 · 扫一物一码核销出库</b>
              <p class="muted" style="font-size:13px">收款已核销无误，请扫码核对自提实物 <code>#{{ activeCard.raw.skuCode }}</code> 完成扣库存交接。</p>
              <template v-if="!activeCard.raw.released">
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  <input v-model="releaseSkuInput" class="inp mono" style="flex:1;min-width:200px" :placeholder="`请扫货号 #${activeCard.raw.skuCode}`" />
                  <button class="btn sm" @click="releaseSkuInput = activeCard.raw.skuCode">🔫 扫货号 #{{ activeCard.raw.skuCode }}</button>
                </div>
                <Lock
                  :ok="Boolean(activeCard.raw.paidVerified) && releaseSkuInput.trim() === activeCard.raw.skuCode && !locked"
                  :reason="!activeCard.raw.paidVerified ? '尚未完成第 3 步核验收款，禁止交货出库' : `请扫准锁定货号 ${activeCard.raw.skuCode}`"
                  kind="ok"
                  @go="doReleasePickup(activeCard.raw)"
                >确认自提出库 · 扣减库存完结</Lock>
              </template>
              <span v-else class="tag grn">✓ 已自提出库并记入总账流水</span>
            </div>
          </template>
        </template>

        <!-- ================= 上门回收分支（实名防赃 -> 全检分级 -> 采购定价打款 -> 赋码上架） ================= -->
        <template v-else>
          <!-- Step 1: 来访实名与机身防赃留档 -->
          <div v-if="drawerStep === 0" class="sd-card" :class="activeCard.raw.idVerified ? 'ok' : 'bad'">
            <b>第 1 步 · 来访实名防赃与机身 SN 留档</b>
            <p class="muted" style="font-size:13px">
              客人：<b>{{ activeCard.raw.guestName }}</b>（{{ activeCard.raw.guestPhone }}）· 对接采购：{{ activeCard.raw.purchaser }}（{{ activeCard.raw.poNo }}）
            </p>
            <template v-if="!activeCard.raw.idVerified">
              <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px">
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  客人身份证后 4 位
                  <input v-model="wrIdForm.idLast4" class="inp mono" placeholder="如 6620" maxlength="4" />
                </label>
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  设备真实序列号 / IMEI
                  <input v-model="wrIdForm.sn" class="inp mono" placeholder="如 C02MBA881920" />
                </label>
              </div>
              <label class="ck-row">
                <input type="checkbox" v-model="wrIdForm.legalSigned" />
                <span>已拍照留存客人证件与机身同框照，客人确认机器合法自有、非赃物无隐藏锁</span>
              </label>
              <Lock
                :ok="Boolean(wrIdForm.idLast4.trim().length >= 4 && wrIdForm.sn.trim() && wrIdForm.legalSigned) && !locked"
                reason="请录满身份证后 4 位、机身 SN 并勾选合法来源防赃确认"
                kind="pri"
                @go="doVerifyWalkinId(activeCard.raw)"
              >完成防赃留档 · 进入现场全检 ›</Lock>
            </template>
            <span v-else class="tag grn">✓ 已核验身份证尾号 {{ activeCard.raw.idLast4 }} · SN {{ activeCard.raw.sn }}</span>
          </div>

          <!-- Step 2: 现场全检分级（仓管不自定收货价） -->
          <div v-else-if="drawerStep === 1" class="sd-card" :class="activeCard.raw.inspectDone ? 'ok' : ''">
            <b>第 2 步 · 高拍仪现场实测出成色分级报告</b>
            <p class="muted" style="font-size:13px">仓管只客观记录硬件实测与成色等级，由采购根据指导价表给出收购价。</p>
            <template v-if="!activeCard.raw.inspectDone">
              <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                客观成色分级
                <select v-model="wrInspForm.grade" class="inp">
                  <option value="99新充新极品">99新充新极品</option>
                  <option value="95新轻微痕迹">95新轻微痕迹</option>
                  <option value="9成新明显使用痕">9成新明显使用痕</option>
                  <option value="85新带瑕可售">85新带瑕可售</option>
                  <option value="故障待修收件">故障待修收件</option>
                </select>
              </label>
              <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                实测问题与配件清单（不少于 6 字）
                <textarea v-model="wrInspForm.summary" class="inp" style="min-height:72px" placeholder="如：屏幕完美无暗病、电池健康96%、仅顶角细小磕碰，带原装充电器"></textarea>
              </label>
              <label class="ck-row">
                <input type="checkbox" v-model="wrInspForm.videoRecorded" />
                <span>已开启高拍仪全程实测录像并保留查验档</span>
              </label>
              <Lock
                :ok="Boolean(wrInspForm.videoRecorded && wrInspForm.summary.trim().length >= 6 && activeCard.raw.idVerified) && !locked"
                reason="请先完成第 1 步防赃留档、开启录像并填好至少 6 字实测结论"
                kind="pri"
                @go="doSubmitWalkinInspect(activeCard.raw)"
              >提交实测分级 · 推采购定价 ›</Lock>
            </template>
            <div v-else>
              <span class="tag grn">✓ 分级：{{ activeCard.raw.grade }}</span>
              <p class="muted" style="font-size:12.5px;margin-top:6px">{{ activeCard.raw.inspectSummary }}</p>
            </div>
          </div>

          <!-- Step 3: 采购定价并公司公账打款 -->
          <div v-else-if="drawerStep === 2" class="sd-card" :class="activeCard.raw.companyPaidVerified ? 'ok' : 'warn'">
            <b>第 3 步 · 采购确认回收价 & 公司公账打款</b>
            <p class="muted" style="font-size:13px">
              对接采购：<b>{{ activeCard.raw.purchaser }}</b> · 实测结论：{{ activeCard.raw.inspectSummary || '待前两步录入' }}
            </p>
            <div v-if="!activeCard.raw.companyPaidVerified && activeCard.raw.status !== 'CANCELLED_RETURNED'" class="pay-box">
              <div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap">
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600;flex:1;min-width:160px">
                  采购核定回收成交价（元 · 采购端传回）
                  <input v-model.number="wrQuotePrice" type="number" class="inp mono" placeholder="如 3250" />
                </label>
                <button
                  class="btn pri"
                  :disabled="locked || !activeCard.raw.inspectDone"
                  @click="doSimulateProcPay(activeCard.raw)"
                >⚡ 模拟采购报价并公司公账打款 ›</button>
              </div>
              <button class="btn sm bad" :disabled="locked" @click="doCancelWalkin(activeCard.raw)">
                客人嫌价低不卖了 · 原机退回结单
              </button>
            </div>
            <span v-else-if="activeCard.raw.status === 'CANCELLED_RETURNED'" class="tag">客人放弃回收 · 已当面退机结案</span>
            <span v-else class="tag grn">
              ✓ 公司已公账实付 ¥{{ activeCard.raw.quotedPrice }}（凭证 {{ activeCard.raw.paymentReceiptNo }}）
            </span>
          </div>

          <!-- Step 4: 赋码贴标上架 -->
          <div v-else class="sd-card" :class="activeCard.raw.status === 'STOCKED' ? 'ok' : ''">
            <b>第 4 步 · 打印一物一码并上架入库</b>
            <template v-if="activeCard.raw.status !== 'STOCKED' && activeCard.raw.status !== 'CANCELLED_RETURNED'">
              <p class="muted" style="font-size:13px">必须核实公账已打款后再绑定标准型号并扫货架格口上架，入库自动记入可售总账。</p>
              <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:8px">
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  绑定标准型号
                  <select v-model="wrPutawayForm.spuCode" class="inp">
                    <option value="">-- 选标准型号 --</option>
                    <option v-for="sp in candidateSpus" :key="sp.spuCode" :value="sp.spuCode">
                      {{ fmtCodeLabel(sp.spuCode) }} · {{ sp.brand }} {{ sp.model }}
                    </option>
                  </select>
                </label>
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  上架可售格口
                  <select v-model="wrPutawayForm.binCode" class="inp">
                    <option v-for="b in saleableBins" :key="b.code" :value="b.code">{{ b.code }}（{{ b.zone }}）</option>
                  </select>
                </label>
              </div>
              <Lock
                :ok="Boolean(activeCard.raw.companyPaidVerified && wrPutawayForm.spuCode && wrPutawayForm.binCode) && !locked"
                :reason="!activeCard.raw.companyPaidVerified ? '未收到采购公账付款凭证，严禁提前赋码入库！' : '请选择标准型号与上架格口'"
                kind="ok"
                @go="doPutawayWalkin(activeCard.raw)"
              >打印一物一码 · 上架入可售库存</Lock>
            </template>
            <div v-else-if="activeCard.raw.status === 'STOCKED'" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="tag grn">✓ 已生成 #{{ activeCard.raw.skuCode }} 并上架至 {{ activeCard.raw.putawayBin }}</span>
              <button class="btn sm ghost" @click="activeUid = ''; openItemDetail(activeCard.raw.skuCode)">查看实物档案 ›</button>
            </div>
          </div>
        </template>
      </template>

      <template #footer>
        <button class="btn sm" :disabled="drawerStep === 0" @click="drawerStep--">← 上一步</button>
        <div style="display:flex;gap:8px">
          <button
            v-if="drawerStep < drawerSteps.length - 1"
            class="btn sm pri"
            :disabled="drawerSteps[drawerStep + 1]?.locked"
            @click="drawerStep++"
          >下一步 →</button>
          <button class="btn sm" @click="activeUid = ''">先关掉</button>
        </div>
      </template>
    </StepDrawer>

    <!-- 弹窗 1：登记客人直接上门回收（无自定价格） -->
    <div v-if="walkinModal" class="mask" @click.self="walkinModal = false">
      <div class="modal" role="dialog" aria-label="登记客人上门回收">
        <h3>登记客人上门回收</h3>
        <p class="muted" style="font-size:13px">填好客人与设备信息后进入防赃核验与全检，收购价由采购员核定并用公账打款。</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <label>客人称呼（必填）<input v-model="newWalkin.guestName" placeholder="如：刘先生" /></label>
          <label>联系电话<input v-model="newWalkin.guestPhone" placeholder="如：138****1234" /></label>
          <label>设备品牌（必填）<input v-model="newWalkin.brand" placeholder="如：Apple / Sony" /></label>
          <label>对接采购员
            <select v-model="newWalkin.purchaser">
              <option value="李明">李明（采购一组）</option>
              <option value="王芳">王芳（采购二组）</option>
            </select>
          </label>
        </div>
        <label>设备具体型号与配置（必填）<input v-model="newWalkin.model" placeholder="如：iPhone 15 Pro Max 256G 原色钛金属" /></label>
        <div class="mfoot">
          <button class="btn" @click="walkinModal = false">取消</button>
          <Lock
            :ok="Boolean(newWalkin.guestName.trim() && newWalkin.brand.trim() && newWalkin.model.trim())"
            reason="请填全客人称呼、品牌与设备型号"
            @go="submitNewWalkin"
          >登记接机并开始核验 ›</Lock>
        </div>
      </div>
    </div>

    <!-- 弹窗 2：现场客人想直接买货，呼叫销售建自提单 -->
    <div v-if="salesPickupModal" class="mask" @click.self="salesPickupModal = false">
      <div class="modal big" role="dialog" aria-label="呼叫销售建自提单">
        <h3>现场买货 · 呼叫销售建自提单（锁货不自定价）</h3>
        <p class="muted" style="font-size:13px">仓管选定客人看中的在库实物锁单防线上重卖，由销售立即下发正式自提单与售价后再收款交接。</p>
        <label>
          客人选中的在库可售实物
          <select v-model="newPickupReq.skuCode">
            <option value="">-- 请选择可售单件实物 --</option>
            <option v-for="s in saleableSkus" :key="s.code" :value="s.code">
              #{{ s.code }} · {{ s.brand }} {{ s.model }}（库位 {{ s.location }}）
            </option>
          </select>
        </label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <label>到店买家称呼（必填）<input v-model="newPickupReq.buyerName" placeholder="如：陈先生" /></label>
          <label>手机号<input v-model="newPickupReq.buyerPhone" placeholder="如：139****5566" /></label>
        </div>
        <label>备注说明<input v-model="newPickupReq.note" placeholder="如：客人在1楼接待台试完机器准备付款带走" /></label>
        <div class="mfoot">
          <button class="btn" @click="salesPickupModal = false">取消</button>
          <Lock
            :ok="Boolean(newPickupReq.skuCode && newPickupReq.buyerName.trim())"
            reason="请选定可售实物并填写到店买家称呼"
            @go="submitNewSalesPickupReq"
          >锁单并呼叫销售建自提单 ›</Lock>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import StepDrawer from '../components/StepDrawer.vue'
import { resolveProductThumb } from '../utils/galleryHelper.js'
import {
  store,
  currentUser,
  openHelp,
  openItemDetail,
  notify,
  markPickupPrepared,
  markPickupCustomerInspected,
  confirmPickupPayment,
  completePickupRelease,
  requestSalesPickupOrder,
  simulateSalesIssuePickupOrder,
  createWalkinRecycleEntry,
  verifyWalkinIdAndSn,
  submitWalkinInspection,
  simulateProcurementQuoteAndPay,
  cancelWalkinRecycle,
  completeWalkinPutaway, fmtCodeLabel } from '../store/warehouseStore.js'

const hdrMoreOpen = ref(false)
const flt = ref('all')
const q = ref('')
const activeUid = ref('')
const drawerStep = ref(0)
const locked = computed(() => false)

const walkinModal = ref(false)
const salesPickupModal = ref(false)
const salesSimPrice = ref(999)
const releaseSkuInput = ref('')
const payForm = reactive({ method: '对公支付宝收款码', paidAmount: 0, receiptNo: '' })
const wrIdForm = reactive({ idLast4: '6620', sn: 'C02MBA881920', legalSigned: false })
const wrInspForm = reactive({ grade: '95新轻微痕迹', summary: '屏幕显示无坏点、各接口及键盘触控全测正常，带原装电源', videoRecorded: true })
const wrQuotePrice = ref(3250)
const wrPutawayForm = reactive({ spuCode: '', binCode: 'A-08' })

const saleableSkus = computed(() => (store.data.skus || []).filter(s => s.zone === '已复核可售'))
const saleableBins = computed(() => (store.data.locations || []).filter(b => b.enabled && b.binType === 'SALEABLE'))
const candidateSpus = computed(() => {
  const c = activeCard.value
  if (!c || c.kind !== 'recycle') return store.data.spuCatalog || []
  const same = (store.data.spuCatalog || []).filter(s => s.brand.toLowerCase() === (c.raw.brand || '').toLowerCase())
  return same.length ? same : (store.data.spuCatalog || [])
})

function pickupStateInfo(p) {
  if (p.released || p.status === 'RELEASED') return { done: true, lvl: 'grn', badge: '✓ 已自提出库', cue: `实收 ¥${p.amount} 已扫码出库` }
  if (p.status === 'WAIT_SALES_ORDER') return { done: false, lvl: 'amb', badge: '⏳ 等销售建自提单', cue: `已锁 #${p.skuCode} · 等销售 ${p.salesOwner} 定价开单` }
  if (!p.prepared) return { done: false, lvl: 'amb', badge: '📦 待备货出库位', cue: `请按单从 ${p.locationCode} 备货至 1 楼接待台` }
  if (!p.customerInspected) return { done: false, lvl: 'amb', badge: '👀 待 1 楼验货', cue: '已备货到台，请陪同客人现场验货' }
  if (!p.paidVerified) return { done: false, lvl: 'red', badge: `💰 待核收款 ¥${p.amount}`, cue: '验货完毕 · 核清公司收款后方可扫码放行' }
  return { done: false, lvl: 'acc', badge: '🔫 待扫码核销出库', cue: `实收 ¥${p.amount} 已核 · 扫 #${p.skuCode} 交接` }
}

function recycleStateInfo(w) {
  if (w.status === 'STOCKED') return { done: true, lvl: 'grn', badge: `✓ 已入库 ${w.putawayBin}`, cue: `公账已付 ¥${w.quotedPrice} · #${w.skuCode} 已上架` }
  if (w.status === 'CANCELLED_RETURNED') return { done: true, lvl: 'grn', badge: '↩ 谈崩已退机', cue: '客人放弃回收，原机当面退回' }
  if (!w.idVerified) return { done: false, lvl: 'red', badge: '🪪 待实名防赃', cue: '登记身份证尾号、SN 与合法来源确认' }
  if (!w.inspectDone) return { done: false, lvl: 'red', badge: '🔍 待高拍仪全检', cue: '仓管出客观成色报告（不自定价格）' }
  if (!w.companyPaidVerified) return { done: false, lvl: 'amb', badge: '⏳ 等采购定价打款', cue: `已推送 ${w.purchaser} 报价，待公账打款凭证` }
  return { done: false, lvl: 'acc', badge: '🏷 已打款待上架', cue: `公账已付 ¥${w.quotedPrice} · 点开赋码上架` }
}

const allCards = computed(() => {
  const list = []
  for (const p of store.data.pickups || []) {
    const st = pickupStateInfo(p)
    list.push({
      uid: `pickup:${p.id}`,
      kind: 'pickup',
      kindLabel: '自提销售',
      done: st.done,
      lvl: st.lvl,
      badge: st.badge,
      codePill: `取货码 ${p.pickupCode} · ${p.locationCode}`,
      title: p.model,
      subLine: `${p.salesOrderNo || p.orderNo} · #${p.skuCode} · 应收 ¥${p.amount}`,
      guestLine: `${p.buyer} · 销售 ${p.salesOwner}`,
      metaLine: p.appointment,
      cue: st.cue,
      thumb: resolveProductThumb(store.data, { skuCode: p.skuCode, model: p.model }),
      raw: p
    })
  }
  for (const w of store.data.walkinRecycles || []) {
    const st = recycleStateInfo(w)
    list.push({
      uid: `recycle:${w.id}`,
      kind: 'recycle',
      kindLabel: w.sourceType === 'PO_SCHEDULED' ? '上门回收(预约)' : '上门回收(直来)',
      done: st.done,
      lvl: st.lvl,
      badge: st.badge,
      codePill: w.skuCode ? `#${w.skuCode} · ${w.putawayBin}` : w.poNo,
      title: `${w.brand} ${w.model}`,
      subLine: `${w.id} · ${w.poNo}${w.quotedPrice ? ` · 公账 ¥${w.quotedPrice}` : ''}`,
      guestLine: `${w.guestName}（${w.guestPhone}）· 采购 ${w.purchaser}`,
      metaLine: w.sn ? `SN ${w.sn} · 身份证尾号 ${w.idLast4}` : `到访登记：${w.createdAt}`,
      cue: st.cue,
      thumb: resolveProductThumb(store.data, { skuCode: w.skuCode, model: `${w.brand} ${w.model}` }),
      raw: w
    })
  }
  const weight = { red: 0, acc: 1, amb: 2, grn: 3 }
  return list.sort((a, b) => (weight[a.lvl] ?? 9) - (weight[b.lvl] ?? 9))
})

const activePickups = computed(() => allCards.value.filter(c => c.kind === 'pickup' && !c.done))
const activeRecycles = computed(() => allCards.value.filter(c => c.kind === 'recycle' && !c.done))
const doneCards = computed(() => allCards.value.filter(c => c.done))

function matchKw(c) {
  const kw = q.value.trim().toLowerCase()
  if (!kw) return true
  return `${c.title} ${c.subLine} ${c.guestLine} ${c.metaLine} ${c.codePill} ${c.cue}`.toLowerCase().includes(kw)
}

const shownActive = computed(() => {
  if (flt.value === 'done') return []
  return allCards.value.filter(c => !c.done && (flt.value === 'all' || c.kind === flt.value) && matchKw(c))
})

const shownDone = computed(() => {
  if (flt.value === 'pickup' || flt.value === 'recycle') return []
  return doneCards.value.filter(matchKw)
})

const activeCard = computed(() => allCards.value.find(c => c.uid === activeUid.value) || null)

const drawerSteps = computed(() => {
  const c = activeCard.value
  if (!c) return []
  if (c.kind === 'pickup') {
    const p = c.raw
    if (p.status === 'WAIT_SALES_ORDER') return []
    return [
      { key: 'prep', label: '核单备货', done: Boolean(p.prepared), locked: false },
      { key: 'insp', label: '1楼验货', done: Boolean(p.customerInspected), locked: !p.prepared },
      { key: 'pay', label: '核验收款', done: Boolean(p.paidVerified), locked: !p.customerInspected },
      { key: 'rel', label: '扫码出库', done: Boolean(p.released), locked: !p.paidVerified }
    ]
  }
  const w = c.raw
  return [
    { key: 'id', label: '实名防赃', done: Boolean(w.idVerified), locked: false },
    { key: 'insp', label: '现场全检', done: Boolean(w.inspectDone), locked: !w.idVerified },
    { key: 'pay', label: '采购定价打款', done: Boolean(w.companyPaidVerified), locked: !w.inspectDone },
    { key: 'put', label: '赋码上架', done: w.status === 'STOCKED', locked: !w.companyPaidVerified }
  ]
})

function openCardDrawer(c) {
  activeUid.value = c.uid
  if (c.kind === 'pickup') {
    const p = c.raw
    salesSimPrice.value = p.amount || 999
    payForm.method = p.paymentMode === 'PREPAID_ONLINE' ? '闲鱼线上担保付款' : '对公支付宝收款码'
    payForm.paidAmount = p.amount
    payForm.receiptNo = p.paymentReceiptNo || ''
    releaseSkuInput.value = ''
    drawerStep.value = p.paidVerified ? 3 : p.customerInspected ? 2 : p.prepared ? 1 : 0
  } else {
    const w = c.raw
    wrIdForm.idLast4 = w.idLast4 || '6620'
    wrIdForm.sn = w.sn || 'C02MBA881920'
    wrIdForm.legalSigned = Boolean(w.idVerified)
    wrInspForm.grade = w.grade || '95新轻微痕迹'
    wrInspForm.summary = w.inspectSummary || '高拍仪实测全功能完好、外观细微使用痕、配件齐套'
    wrInspForm.videoRecorded = true
    wrQuotePrice.value = w.quotedPrice || w.declaredRefMax || 3200
    const sp = candidateSpus.value[0]
    wrPutawayForm.spuCode = sp?.spuCode || ''
    wrPutawayForm.binCode = saleableBins.value[0]?.code || 'A-08'
    drawerStep.value = w.companyPaidVerified ? 3 : w.inspectDone ? 2 : w.idVerified ? 1 : 0
  }
}

watch(() => store.routeParam, (v) => {
  if (!v) return
  const hit = allCards.value.find(c => c.raw.id === v)
  if (hit) openCardDrawer(hit)
}, { immediate: true })

function doSimulateSalesOrder(pkp) {
  if (simulateSalesIssuePickupOrder(pkp, salesSimPrice.value)) {
    payForm.paidAmount = pkp.amount
    drawerStep.value = 0
  }
}
function doPreparePickup(pkp) {
  if (markPickupPrepared(pkp)) drawerStep.value = 1
}
function doCustomerInspected(pkp) {
  if (markPickupCustomerInspected(pkp)) drawerStep.value = 2
}
function doConfirmPay(pkp) {
  if (confirmPickupPayment(pkp, payForm)) drawerStep.value = 3
}
function testUnderpayBlock(pkp) {
  payForm.paidAmount = Math.max(1, Number(pkp.amount) - 50)
  confirmPickupPayment(pkp, payForm)
}
function doReleasePickup(pkp) {
  if (completePickupRelease(pkp, releaseSkuInput.value)) activeUid.value = ''
}

function doVerifyWalkinId(wr) {
  if (verifyWalkinIdAndSn(wr, wrIdForm)) drawerStep.value = 1
}
function doSubmitWalkinInspect(wr) {
  if (submitWalkinInspection(wr, wrInspForm)) {
    wrQuotePrice.value = wr.declaredRefMax || 3200
    drawerStep.value = 2
  }
}
function doSimulateProcPay(wr) {
  if (simulateProcurementQuoteAndPay(wr, wrQuotePrice.value)) {
    const sp = candidateSpus.value[0]
    wrPutawayForm.spuCode = sp?.spuCode || ''
    drawerStep.value = 3
  }
}
function doCancelWalkin(wr) {
  if (cancelWalkinRecycle(wr)) activeUid.value = ''
}
function doPutawayWalkin(wr) {
  if (completeWalkinPutaway(wr, wrPutawayForm)) activeUid.value = ''
}

const newWalkin = reactive({ guestName: '', guestPhone: '', brand: 'Apple', model: '', purchaser: '李明' })
function submitNewWalkin() {
  const created = createWalkinRecycleEntry(newWalkin)
  if (created) {
    walkinModal.value = false
    newWalkin.guestName = ''
    newWalkin.guestPhone = ''
    newWalkin.model = ''
    activeUid.value = `recycle:${created.id}`
    drawerStep.value = 0
  }
}

const newPickupReq = reactive({ skuCode: '', buyerName: '', buyerPhone: '', note: '' })
function submitNewSalesPickupReq() {
  const created = requestSalesPickupOrder(newPickupReq)
  if (created) {
    salesPickupModal.value = false
    newPickupReq.skuCode = ''
    newPickupReq.buyerName = ''
    newPickupReq.buyerPhone = ''
    newPickupReq.note = ''
    activeUid.value = `pickup:${created.id}`
    drawerStep.value = 0
  }
}
</script>

<style scoped>
/* 纯桌面宽屏布局（严格遵守 min-width: 1200px / 1440px 基准，不做手机/窄屏适配） */
.corp-qr {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px 14px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 9px;
}
.qr-badge {
  display: grid;
  place-items: center;
  text-align: center;
  padding: 12px 16px;
  border: 2px dashed var(--acc);
  border-radius: 9px;
  background: var(--acc-soft);
  color: var(--acc);
  font-size: 12px;
  flex: none;
}
.pay-box {
  display: grid;
  gap: 10px;
  padding: 10px 12px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 8px;
}
.ck-row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  font-size: 13px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--panel);
  cursor: pointer;
}
</style>
