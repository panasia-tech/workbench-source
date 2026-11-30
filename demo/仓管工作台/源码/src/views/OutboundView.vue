<template>
  <div class="gal">
    <header class="head">
      <div class="ttl">
        <h1>{{ coreMode ? '打单扫码发货 · 扫码打包与退单拦截' : '波次打包与退单' }}<Q k="outbound" /></h1>
        <p class="sum">
          <button class="big red" @click="tab = 'ship'">
            <b>{{ activeOutbounds.length }}</b> 单待打包 / 拦截
          </button>
          <button v-if="!coreMode" class="big amb" @click="tab = 'pickup'">
            <b>{{ store.data.pickups.length }}</b> 单同城自提
          </button>
          <button class="big grn" @click="tab = 'return'">
            <b>{{ store.data.returns.length }}</b> 单买家退回
          </button>
        </p>
      </div>

      <div class="tools">
        <div v-if="coreMode" class="seg" role="navigation" aria-label="发货全流程切换">
          <button @click="go('orders')">① 待发订单与合单</button>
          <button class="on" @click="go('outbound')">② 扫码打包与退单拦截</button>
        </div>
        <label v-if="tab === 'ship'" class="search">
          <Icon name="search" />
          <input v-model="kw" placeholder="搜收件人、地址、单号、货号、商品" />
        </label>

      </div>
    </header>

    <div class="bar2">
      <div class="seg" role="tablist" aria-label="出库分类">
        <button :class="{ on: tab === 'ship' }" @click="tab = 'ship'">
          <i class="dot red"></i>快递打包与拦截 <em>{{ activeOutbounds.length }}</em>
        </button>
        <button v-if="!coreMode" :class="{ on: tab === 'pickup' }" @click="tab = 'pickup'">
          <i class="dot amb"></i>同城自提接待 <em>{{ store.data.pickups.length }}</em>
        </button>
        <button :class="{ on: tab === 'return' }" @click="tab = 'return'">
          <i class="dot amb"></i>买家退回复验 <em>{{ store.data.returns.length }}</em>
        </button>
      </div>
    </div>

    <!-- 一、快递打包与拦截：干净商品卡片（异常拦截置顶 · 已出库/归架折叠底部） -->
    <template v-if="tab === 'ship'">
      <details v-if="store.data.pickingWaves?.length" class="wave-fold">
        <summary>
          <span>🗺 拣货波次路线单（{{ curWave?.waveNo }} · {{ curWave?.routeStops.length }} 站）</span>
          <span class="tag acc">点击展开顺路拣货路线 ▾</span>
        </summary>
        <div class="wave-fold-body">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
            <button
              v-for="wv in store.data.pickingWaves"
              :key="wv.waveNo"
              class="btn sm"
              :class="{ pri: curWave?.waveNo === wv.waveNo }"
              @click="selectedWaveNo = wv.waveNo"
            >{{ wv.waveNo }}（{{ wv.routeStops.length }} 站）</button>
            <button v-if="curWave" class="btn sm" @click="notify(`已发送波次拣货单 ${curWave.waveNo} 至打印机（演示）`, 'ok')">
              <Icon name="printer" />打印拣货单
            </button>
          </div>
          <div v-if="curWave" class="route-stops">
            <div
              v-for="st in curWave.routeStops"
              :key="st.seq + st.skuCode"
              class="stop-chip"
              :class="{ done: st.picked }"
              @click="st.picked = !st.picked"
            >
              <span class="seq">{{ st.seq }}</span>
              <div>
                <b class="mono">库位 {{ st.loc }}</b> · <span class="mono">#{{ st.skuCode }}</span>
                <div class="muted" style="font-size:11.5px">{{ st.model.slice(0, 24) }}（{{ st.orderNo }}）</div>
              </div>
              <span class="tag" :class="st.picked ? 'grn' : 'acc'">{{ st.picked ? '✓ 已拣' : '点此拣出' }}</span>
            </div>
          </div>
        </div>
      </details>

      <!-- 待打包与拦截置顶 -->
      <section v-if="shownActiveOutbounds.length" class="grp">
        <h2><i class="dot red"></i>待打包 / 拦截处理（点开按步骤扫码发货）<em>{{ shownActiveOutbounds.length }}</em></h2>
        <div class="grid">
          <article
            v-for="o in shownActiveOutbounds"
            :key="o.id"
            class="gc"
            :class="obLvl(o)"
            tabindex="0"
            @click="openObDrawer(o.id)"
            @keydown.enter="openObDrawer(o.id)"
          >
            <div class="img">
              <img v-if="obThumb(o)" :src="obThumb(o)" :alt="o.model" />
              <div v-else class="noimg"><b>{{ obTag(o) }}</b></div>
              <span class="badge" :class="obLvl(o)">{{ obTag(o) }}</span>
              <span class="kind">{{ o.waveNo || '待打包' }}</span>
              <span class="srcb">#{{ o.skuCode }} · {{ o.locationCode }}</span>
            </div>
            <div class="body">
              <h3>{{ o.model }}</h3>
              <p class="sub mono">{{ o.orderNo }} · {{ o.deadline }}</p>
              <div class="sd-addr" style="margin-top:8px">
                <b>{{ o.buyer }}</b>
                <div class="addr-line">{{ o.receiverAddr || '按订单默认收货地址发出' }}</div>
              </div>
              <div class="why" :class="obLvl(o)">
                <span>{{ obWhy(o) }}</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div v-else class="card" style="margin-top:20px;background:var(--grn-soft);border:1px solid #bfead3">
        <b style="color:var(--grn-ink)">✓ 当前没有待打包或待归架的出库单</b>
      </div>

      <!-- 搜索时直出；平时安静折叠到底部 -->
      <section v-if="kw.trim() && shownDoneOutbounds.length" class="grp">
        <h2><i class="dot grn"></i>已出库 / 已归架<em>{{ shownDoneOutbounds.length }}</em></h2>
        <div class="grid">
          <article
            v-for="o in shownDoneOutbounds"
            :key="o.id"
            class="gc grn"
            tabindex="0"
            @click="openObDrawer(o.id)"
            @keydown.enter="openObDrawer(o.id)"
          >
            <div class="img">
              <img v-if="obThumb(o)" :src="obThumb(o)" :alt="o.model" />
              <div v-else class="noimg"><b>{{ obTag(o) }}</b></div>
              <span class="badge grn">{{ obTag(o) }}</span>
              <span class="kind">{{ o.locationCode }}</span>
            </div>
            <div class="body">
              <h3>{{ o.model }}</h3>
              <p class="sub mono">{{ o.orderNo }} · {{ o.waybillNo || '已归架' }}</p>
              <div class="why grn"><span>{{ obWhy(o) }}</span></div>
            </div>
          </article>
        </div>
      </section>

      <details v-else-if="!kw.trim() && shownDoneOutbounds.length" class="qfold">
        <summary>
          <span>✓ 已出库 / 已归架归档队列（{{ shownDoneOutbounds.length }} 单）· 平时不用管，搜索或点击展开</span>
          <span class="tag grn">点击展开 ▾</span>
        </summary>
        <div class="qfold-body">
          <div class="grid">
            <article
              v-for="o in shownDoneOutbounds"
              :key="o.id"
              class="gc grn"
              tabindex="0"
              @click="openObDrawer(o.id)"
              @keydown.enter="openObDrawer(o.id)"
            >
              <div class="img">
                <img v-if="obThumb(o)" :src="obThumb(o)" :alt="o.model" />
                <div v-else class="noimg"><b>{{ obTag(o) }}</b></div>
                <span class="badge grn">{{ obTag(o) }}</span>
                <span class="kind">{{ o.locationCode }}</span>
              </div>
              <div class="body">
                <h3>{{ o.model }}</h3>
                <p class="sub mono">{{ o.orderNo }} · {{ o.waybillNo || '已归架' }}</p>
                <div class="why grn"><span>{{ obWhy(o) }}</span></div>
              </div>
            </article>
          </div>
        </div>
      </details>

      <!-- 点击出库卡片 -> 分步抽屉 -->
      <StepDrawer
        :open="Boolean(selOb)"
        :title="selOb?.model || ''"
        :subtitle="selOb ? `${selOb.orderNo} · 货号 #${selOb.skuCode} · 库位 ${selOb.locationCode}` : ''"
        :badge="selOb ? obTag(selOb) : ''"
        :badge-cls="selOb ? obLvl(selOb) : 'acc'"
        :thumb="selOb ? obThumb(selOb) : ''"
        :steps="drawerSteps"
        :active-step="drawerStep"
        @close="selectedObId = ''"
        @step="drawerStep = $event"
      >
        <template v-if="selOb">
          <!-- 分支 A：拣后拦截件 -->
          <template v-if="isIntercepted(selOb)">
            <div v-if="drawerStep === 0" class="sd-card bad" :class="{ triggered: selOb.emergencyAlertTriggered }">
              <b>第 1 步 · 拣后紧急拦截警报（严禁贴单发出）</b>
              <p style="font-size:13px;color:#7f1d1d">
                原因：{{ selOb.pausedReason || '买家在拣出后申请退款或改址' }}。电子面单已硬锁死，严禁放桌底不管！
              </p>
              <div class="sd-addr">
                <b>收件人：{{ selOb.buyer }}</b>
                <div>{{ selOb.receiverAddr || '地址已冻结' }}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn bad sm" :disabled="locked" @click="doScanCode(selOb.skuCode)">
                  🚨 演示扫码触发红屏拦截
                </button>
                <button class="btn pri sm" @click="drawerStep = 1">下一步：双扫码退回原货架 →</button>
              </div>
            </div>

            <div v-else class="sd-card">
              <b>第 2 步 · 双扫码将实物退回原储位 <code>LOC-{{ selOb.returnShelfBin || selOb.locationCode }}</code></b>
              <p class="muted" style="font-size:12.5px">扫商品码 + 原货架库位码双核销账，立即释放可售库存。</p>
              <div style="display:grid;gap:8px">
                <input v-model="returnForm.scannedSku" class="inp mono" placeholder="① 扫被拦截商品码" />
                <input v-model="returnForm.scannedBin" class="inp mono" :placeholder="`② 扫原货架库位码 LOC-${selOb.returnShelfBin || selOb.locationCode}`" />
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn pri" :disabled="locked" @click="prefillAndReturn(selOb)">⚡ 一键双扫码退回原货架</button>
                <button class="btn" :disabled="locked" @click="submitReturnShelf(selOb)">核验手填双码归架</button>
              </div>
            </div>
          </template>

          <!-- 分支 B：已归档（已出库 / 拦截已归架 / 暂停退销售） -->
          <div v-else-if="selOb.status === 'SHIPPED' || selOb.status === 'RETURNED_TO_SHELF' || selOb.status === 'PAUSED_TO_SALES'" class="sd-card ok">
            <b>{{ obTag(selOb) }}</b>
            <p class="muted" style="font-size:13px">{{ obWhy(selOb) }}</p>
            <div class="sd-addr">
              <b>{{ selOb.buyer }}</b>
              <div>{{ selOb.receiverAddr || '标准收货地址' }}</div>
            </div>
          </div>

          <!-- 分支 C：正常待出库 3 步流程 -->
          <template v-else>
            <!-- 第 1 步：一机多码激光扫绿 -->
            <div v-if="drawerStep === 0" class="sd-card">
              <div class="sd-acts">
                <b>第 1 步 · 一机四码逐一扫绿（防漏发配件/防串件）</b>
                <button class="btn sm pri" :disabled="locked" @click="scanAllFourCodes(selOb)">⚡ 连扫四码全绿</button>
              </div>
              <div class="sd-addr">
                <b>收件人：{{ selOb.buyer }}</b> · {{ selOb.carrier }}<br />
                <span>{{ selOb.receiverAddr || '标准收货地址' }}</span>
              </div>
              <div class="multicode-grid">
                <div v-for="(chk, key) in activeScanChecks" :key="key" class="mc-pill" :class="{ ok: chk.scanned }">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <span class="tag" :class="chk.scanned ? 'grn' : 'amb'">{{ chk.scanned ? '✓ 已扫绿' : '待扫' }}</span>
                    <span class="muted" style="font-size:11.5px">{{ fmtCodeLabel(chk.loc) }}</span>
                  </div>
                  <b style="font-size:13px">{{ chk.label }}</b>
                  <code class="mono mc-code">{{ fmtCodeLabel(chk.code) }}</code>
                  <button v-if="!chk.scanned" class="btn sm ghost" :disabled="locked" @click="doScanCode(chk.code)">🔫 扫码</button>
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input
                  v-model="scanInput"
                  class="inp mono"
                  style="flex:1;min-width:180px"
                  placeholder="扫码枪直扫或输码回车…"
                  @keydown.enter="doScanCode(scanInput)"
                />
                <button class="btn sm" :disabled="locked" @click="doScanCode('513211540026')">模拟扫错隔壁同款</button>
              </div>
            </div>

            <!-- 第 2 步：品相与封箱录像确认 -->
            <div v-else-if="drawerStep === 1" class="sd-card">
              <b>第 2 步 · 品相复核与封箱录像可读确认</b>
              <p class="muted" style="font-size:12.5px">入库披露：{{ selOb.disclosedDefect }}（买家确认：{{ selOb.customerConfirmedAt }}）</p>
              <label class="ck-row"><input type="checkbox" v-model="selOb.conditionRechecked" /><span>当前外观与入库披露一致，无新增未确认磕碰</span></label>
              <label class="ck-row"><input type="checkbox" v-model="selOb.packVideoRecorded" /><span>已全程录制气泡柱加固与封箱贴单视频</span></label>
              <label class="ck-row"><input type="checkbox" v-model="selOb.packVideoReadable" /><span>已回放确认打包视频清晰可读（非黑屏坏片）</span></label>

              <details style="margin-top:4px">
                <summary class="muted" style="font-size:12px;cursor:pointer">打包时发现新瑕疵或买家改址？点此暂停退回销售 ›</summary>
                <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
                  <input v-model="pauseNote" class="inp" style="flex:1;min-width:180px" placeholder="写明新问题或改址说明" />
                  <button class="btn bad sm" :disabled="locked" @click="doPauseForIssue(selOb)">暂停出库退回销售</button>
                </div>
              </details>
            </div>

            <!-- 第 3 步：选包材、打面单、放行发货 -->
            <div v-else class="sd-card" :class="shipCheck.ok ? 'ok' : ''">
              <b>第 3 步 · 选包材 · 打印电子面单 · 放行发货</b>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  打包耗材（自动扣减）
                  <select v-model="selOb.packMaterialCode" class="inp">
                    <option v-for="pm in store.data.packingMaterials" :key="pm.code" :value="pm.code">
                      {{ pm.name.slice(0, 14) }}（余 {{ pm.stock }}{{ pm.unit }}）
                    </option>
                  </select>
                </label>
                <label style="display:grid;gap:4px;font-size:12px;font-weight:600">
                  快递电子运单号
                  <input v-model="selOb.waybillNo" class="inp mono" placeholder="点打印自动取号" />
                </label>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <button class="btn" :disabled="locked" @click="openWaybillPreview(selOb)">
                  <Icon name="printer" />{{ selOb.waybillPrinted ? '重打热敏面单' : '取号并打印热敏面单' }}
                </button>
                <span v-if="selOb.waybillPrinted" class="tag grn">✓ 面单已就绪</span>
              </div>
              <Lock
                :ok="shipCheck.ok"
                :reason="shipCheck.why"
                penalty="确认出库后自动扣减包材、记入库出流水，并将运单号回写至发货订单。"
                @go="doConfirmShip(selOb)"
              >确认四码齐套 · 放行发货出库</Lock>
            </div>
          </template>
        </template>

        <template v-if="selOb && selOb.status !== 'SHIPPED' && selOb.status !== 'RETURNED_TO_SHELF' && selOb.status !== 'PAUSED_TO_SALES'" #footer>
          <button class="btn sm" :disabled="drawerStep === 0" @click="drawerStep--">← 上一步</button>
          <div style="display:flex;gap:8px">
            <button v-if="drawerStep < drawerSteps.length - 1" class="btn sm pri" @click="drawerStep++">下一步 →</button>
            <button class="btn sm" @click="selectedObId = ''">先关掉</button>
          </div>
        </template>
      </StepDrawer>
    </template>

    <!-- 二、同城自提接待 -->
    <div v-else-if="tab === 'pickup'" class="pickup-wrap" style="margin-top:16px">
      <section v-for="p in store.data.pickups" :key="p.id" class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <span class="tag amb">同城自提 · 取货码 {{ p.pickupCode }}</span>
            <span class="tag acc" style="margin-left:6px">
              {{ p.paymentMode === 'PREPAID_ONLINE' ? `线上已担保 ¥${p.amount || 699}` : (p.paidVerified ? `✓ 到店实收 ¥${p.amount}` : `到店应收 ¥${p.amount || 0}`) }}
            </span>
            <h3 style="margin:6px 0 2px;font-size:18px">{{ p.model }}（货号 <code>{{ p.skuCode }}</code> · 库位 {{ p.locationCode }}）</h3>
            <p class="muted" style="font-size:13px">{{ p.buyer }} · {{ p.appointment }} · 对接销售：{{ p.salesOwner }}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <div class="why-box amb">客户禁入货架区 · 核清公司收款后扫码出库</div>
            <button class="btn sm pri" @click="go('reception', p.id)">在「上门回收与自提」备货收款 ›</button>
          </div>
        </div>
        <div class="pkp-steps">
          <div v-for="(s, idx) in p.steps" :key="s.n" class="pkp-card" :class="{ done: s.done }">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="tag" :class="s.done ? 'grn' : 'acc'">第 {{ s.n }} 步</span>
              <span v-if="s.done" class="tag grn">✓ 已完成</span>
            </div>
            <b>{{ s.title }}</b>
            <p class="muted" style="font-size:12.5px">{{ s.desc }}</p>
            <Lock
              v-if="!s.done"
              :ok="idx === 0 || p.steps[idx - 1].done"
              :reason="`请先完成第 ${idx} 步`"
              kind="sm pri"
              @go="advancePickupStep(p, idx)"
            >完成此步</Lock>
          </div>
        </div>
      </section>
    </div>

    <!-- 三、买家退回三代影像同屏比对与独立复验 -->
    <div v-else class="return-wrap" style="margin-top:16px">
      <section v-for="r in store.data.returns" :key="r.id" class="card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <div>
            <div style="display:flex;gap:8px;align-items:center">
              <span class="badge-l" :class="r.recheckDone ? 'grn' : 'amb'">{{ r.recheckDone ? '✓ 已完成独立复验' : '! 待三代影像独立复验' }}</span>
              <span class="tag">退回单 {{ r.returnNo }}</span>
              <span class="tag">原订单 {{ r.origOrderNo }}</span>
            </div>
            <h2 style="font-size:19px;margin:8px 0 4px">{{ r.model }}（<code>{{ r.skuCode }}</code> · SN {{ r.sn }}）</h2>
            <p class="muted" style="font-size:13px">退货理由：{{ r.buyerReason }} · 签收运单：{{ r.returnWaybill }}</p>
          </div>
          <span class="tag grn">SN 三码核对一致</span>
        </div>

        <div class="gen3-grid">
          <div class="gen-box"><b>① 原入库影像</b><img :src="r.generationPhotos.inboundOrig" alt="原入库影像" /></div>
          <div class="gen-box"><b>② 原发货影像</b><img :src="r.generationPhotos.outboundOrig" alt="原发货影像" /></div>
          <div class="gen-box"><b>③ 本次退回影像</b><img :src="r.generationPhotos.returnNow" alt="本次退回影像" /></div>
        </div>

        <div class="ret-form">
          <div class="rf-left">
            <label>
              本次退回独立复验结论（必填）
              <textarea v-model="retForm.summary" :disabled="r.recheckDone"></textarea>
            </label>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
              <label style="display:flex;align-items:center;gap:6px;font-size:13px">
                回库分位：
                <select v-model="retForm.targetZone" :disabled="r.recheckDone" style="padding:6px 10px;border:1px solid var(--line);border-radius:6px">
                  <option value="待修/送修中">待修/送修中（不可售）</option>
                  <option value="异常隔离（不可售）">异常隔离（不可售）</option>
                  <option value="已复核可售">已复核可售（确认完好）</option>
                </select>
              </label>
              <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
                <input type="checkbox" v-model="retForm.needUpstreamClaim" :disabled="r.recheckDone" />
                属原采购暗病需上游追偿
              </label>
            </div>
          </div>
          <div class="rf-right">
            <span v-if="r.recheckDone" class="tag grn">✓ 已归档至「{{ r.restockZone }}」</span>
            <Lock
              v-else
              :ok="Boolean(retForm.summary.trim().length >= 6)"
              reason="请填写至少 6 个字的独立复验实测结论"
              @go="submitCustomerReturnRecheck(r, retForm)"
            >提交复验结论并分位回库</Lock>
          </div>
        </div>
      </section>
    </div>

    <!-- 热敏电子面单预览弹窗 -->
    <div v-if="waybillModalOb" class="mask" @click.self="waybillModalOb = null">
      <div class="modal" role="dialog" aria-label="热敏电子面单打印预览">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3>100×150mm 热敏电子面单预览</h3>
          <span class="tag amb">云打印模拟联</span>
        </div>
        <div class="wb-sheet">
          <div class="wb-row1">
            <b>{{ waybillModalOb.carrier || '顺丰速运 · 标快' }}</b>
            <span class="mono" style="font-size:22px;font-weight:900">{{ waybillModalOb.routeCode || '755-SZ-01' }}</span>
          </div>
          <div class="wb-bar">
            <svg viewBox="0 0 280 42" width="260" height="40" aria-hidden="true">
              <rect v-for="i in 42" :key="i" :x="i * 6.2" y="2" :width="(i % 3) + 1.6" height="36" fill="#111" />
            </svg>
            <div class="mono" style="font-size:15px;font-weight:800;letter-spacing:1.5px">{{ waybillModalOb.waybillNo }}</div>
          </div>
          <div class="wb-sec">
            <b>收：</b>{{ waybillModalOb.buyer }}<br />
            <span>{{ waybillModalOb.receiverAddr || '广东省深圳市南山区标准收货地址' }}</span>
          </div>
          <div class="wb-sec" style="border-bottom:0">
            <b>配货：</b>#{{ waybillModalOb.skuCode }}（{{ waybillModalOb.locationCode }}） + {{ waybillModalOb.bagCode }}
          </div>
        </div>
        <div class="mfoot">
          <button class="btn" @click="waybillModalOb = null">关闭预览</button>
          <button class="btn pri" @click="waybillModalOb = null; notify('热敏打印机已出纸（100×150mm）！', 'ok')">
            <Icon name="printer" />确认出纸打印
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import Icon from '../components/Icon.vue'
import Q from '../components/Q.vue'
import Lock from '../components/Lock.vue'
import StepDrawer from '../components/StepDrawer.vue'
import { resolveProductThumb } from '../utils/galleryHelper.js'
import { onGlobalBarcodeScan } from '../utils/scannerAudio.js'
import {
  store,
  currentUser,
  go,
  openHelp,
  notify,
  pauseOutboundForIssue,
  confirmShipOutbound,
  advancePickupStep,
  submitCustomerReturnRecheck,
  printOutboundThermalWaybill,
  ensureOutboundScanChecks,
  scanOutboundMultiCode,
  completeInterceptReturnToShelf, fmtCodeLabel } from '../store/warehouseStore.js'

const props = defineProps({ coreMode: { type: Boolean, default: false } })

const tab = ref(
  props.coreMode
    ? (store.routeParam?.startsWith('RET-') ? 'return' : 'ship')
    : (store.routeParam?.startsWith('RET-') ? 'return' : store.routeParam?.startsWith('PKP-') ? 'pickup' : 'ship')
)
const kw = ref('')
const selectedObId = ref('')
const drawerStep = ref(0)
const selectedWaveNo = ref(store.data.pickingWaves?.[0]?.waveNo || '')
const scanInput = ref('')
const pauseNote = ref('')
const waybillModalOb = ref(null)
const returnForm = reactive({ scannedSku: '', scannedBin: '' })
const locked = computed(() => false)

const isIntercepted = (o) => Boolean(o && (o.emergencyIntercept || o.addressChanged || o.status === 'BLOCKED_NEW_ISSUE'))
const isDoneOb = (o) => o.status === 'SHIPPED' || o.status === 'RETURNED_TO_SHELF' || o.status === 'PAUSED_TO_SALES'

const activeOutbounds = computed(() => {
  const list = (store.data.outbounds || []).filter(o => !isDoneOb(o))
  return list.sort((a, b) => (isIntercepted(b) ? 1 : 0) - (isIntercepted(a) ? 1 : 0))
})
const doneOutbounds = computed(() => (store.data.outbounds || []).filter(isDoneOb))

function matchKw(o) {
  const q = kw.value.trim().toLowerCase()
  if (!q) return true
  return `${o.orderNo} ${o.skuCode} ${o.model} ${o.buyer} ${o.receiverAddr || ''} ${o.locationCode}`.toLowerCase().includes(q)
}

const shownActiveOutbounds = computed(() => activeOutbounds.value.filter(matchKw))
const shownDoneOutbounds = computed(() => doneOutbounds.value.filter(matchKw))

const curWave = computed(() =>
  (store.data.pickingWaves || []).find(w => w.waveNo === selectedWaveNo.value) || store.data.pickingWaves?.[0] || null
)

watch(() => store.data.pickingWaves?.length, () => {
  if (store.data.pickingWaves?.length) selectedWaveNo.value = store.data.pickingWaves[0].waveNo
})

watch(() => store.routeParam, (v) => {
  if (!v) return
  if (v.startsWith('RET-')) tab.value = 'return'
  else if (v.startsWith('PKP-')) tab.value = 'pickup'
  else if ((store.data.outbounds || []).some(o => o.id === v)) {
    tab.value = 'ship'
    openObDrawer(v)
  }
}, { immediate: true })

const selOb = computed(() =>
  selectedObId.value ? (store.data.outbounds || []).find(o => o.id === selectedObId.value) || null : null
)
const activeScanChecks = computed(() => ensureOutboundScanChecks(selOb.value))
const isAllMultiScanned = computed(() => {
  const chks = Object.values(activeScanChecks.value || {})
  return chks.length > 0 && chks.every(c => !c || c.scanned)
})

const drawerSteps = computed(() => {
  const o = selOb.value
  if (!o || isDoneOb(o)) return []
  if (isIntercepted(o)) {
    return [
      { key: 'alarm', label: '核对拦截警报', done: drawerStep.value > 0, locked: false },
      { key: 'return', label: '双扫码回原货架', done: o.status === 'RETURNED_TO_SHELF', locked: false }
    ]
  }
  return [
    { key: 'scan', label: '一机四码扫绿', done: isAllMultiScanned.value && o.scanVerified, locked: false },
    { key: 'video', label: '品相与封箱录像', done: Boolean(o.conditionRechecked && o.packVideoRecorded && o.packVideoReadable), locked: false },
    { key: 'ship', label: '包材面单发货', done: o.status === 'SHIPPED', locked: false }
  ]
})

function openObDrawer(id) {
  selectedObId.value = id
  scanInput.value = ''
  returnForm.scannedSku = ''
  returnForm.scannedBin = ''
  drawerStep.value = 0
}

function obThumb(o) {
  return o.thumb || resolveProductThumb(store.data, { skuCode: o.skuCode, model: o.model })
}

function doScanCode(code) {
  if (!selOb.value) return
  scanInput.value = code
  scanOutboundMultiCode(selOb.value, code)
}

function scanAllFourCodes(ob) {
  if (!ob) return
  const chks = ensureOutboundScanChecks(ob)
  for (const k of Object.keys(chks)) {
    if (chks[k] && !chks[k].scanned) {
      const ok = scanOutboundMultiCode(ob, chks[k].code)
      if (!ok) break
    }
  }
  if (ob.scanVerified) drawerStep.value = 1
}

function prefillAndReturn(ob) {
  if (!ob) return
  const bin = ob.returnShelfBin || ob.locationCode || 'A-10'
  returnForm.scannedSku = ob.skuCode
  returnForm.scannedBin = `LOC-${bin}`
  if (completeInterceptReturnToShelf(ob, returnForm)) selectedObId.value = ''
}

function submitReturnShelf(ob) {
  if (completeInterceptReturnToShelf(ob, returnForm)) selectedObId.value = ''
}

function doPauseForIssue(ob) {
  pauseOutboundForIssue(ob, pauseNote.value || ob.pausedReason || '出库前复核异常暂停')
  selectedObId.value = ''
}

function openWaybillPreview(ob) {
  if (printOutboundThermalWaybill(ob)) waybillModalOb.value = ob
}

function doConfirmShip(ob) {
  confirmShipOutbound(ob)
  if (ob.status === 'SHIPPED') selectedObId.value = ''
}

let offWedge = null
onMounted(() => {
  offWedge = onGlobalBarcodeScan((code) => {
    if (store.route !== 'outbound' || tab.value !== 'ship' || !selOb.value) return
    doScanCode(code)
  })
})
onBeforeUnmount(() => { if (offWedge) offWedge() })

function obLvl(o) {
  if (isDoneOb(o)) return 'grn'
  return isIntercepted(o) ? 'red' : 'amb'
}
function obTag(o) {
  if (o.status === 'SHIPPED') return '✓ 已出库'
  if (o.status === 'RETURNED_TO_SHELF') return '✓ 拦截已归架'
  if (o.status === 'PAUSED_TO_SALES') return '已暂停退销售'
  if (isIntercepted(o)) return '🚨 拣后拦截'
  return '待扫四码打包'
}
function obWhy(o) {
  if (o.status === 'SHIPPED') return `已四码出库 · 运单 ${o.waybillNo}`
  if (o.status === 'RETURNED_TO_SHELF') return `已退回原货架 ${o.returnShelfBin || o.locationCode} 并释放锁库`
  if (o.status === 'PAUSED_TO_SALES') return `已退回销售重核：${o.pausedReason}`
  if (isIntercepted(o)) return o.pausedReason || '买家退款/改址拦截，点开退回货架 ›'
  return '点开扫主机、配件袋、原盒与序列号四码发货 ›'
}

const shipCheck = computed(() => {
  const o = selOb.value
  if (!o) return { ok: false, why: '未选择订单' }
  if (isIntercepted(o)) return { ok: false, why: '已被拦截锁定！请先完成双扫码退回原货架' }
  if (!isAllMultiScanned.value || !o.scanVerified) {
    const missing = Object.values(activeScanChecks.value || {}).filter(c => c && !c.scanned).map(c => c.label)
    return { ok: false, why: `四码未扫完（缺：${missing.join('、') || '主副码'}）` }
  }
  const obSku = (store.data.skus || []).find(s => s.code === o.skuCode)
  if (obSku && obSku.hasLithiumBattery && obSku.sealBranch !== 'SEALED_NEW' && ((obSku.daysSincePowerOn || 0) >= 30 || obSku.powerOffVerified === false)) {
    return { ok: false, why: `🔋 这台带锂电池（已 ${obSku.daysSincePowerOn} 天未通电或未关机），先充下电再发！` }
  }
  if (!o.conditionRechecked || !o.packVideoRecorded || !o.packVideoReadable) {
    return { ok: false, why: '第 2 步品相与封箱录像尚未确认完' }
  }
  if (!o.waybillNo?.trim()) return { ok: false, why: '请先取号打印电子运单' }
  return { ok: true, why: '' }
})

const retForm = reactive({
  summary: '实测音量开至90%确有轻微低频共振，底部防滑脚垫少1颗；转入待修区检修。',
  targetZone: '待修/送修中',
  needUpstreamClaim: false
})
</script>

<style scoped>
.wave-fold {
  margin-top: 14px;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
}
.wave-fold > summary {
  list-style: none;
  cursor: pointer;
  padding: 10px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  font-weight: 650;
}
.wave-fold > summary::-webkit-details-marker { display: none; }
.wave-fold-body { padding: 12px 14px; border-top: 1px solid var(--line); background: var(--soft); }
.route-stops { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; }
.stop-chip {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--panel);
  cursor: pointer;
}
.stop-chip.done { background: #f2fbf6; border-color: #bfead3; }
.seq {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: var(--acc);
  color: #fff;
  font-weight: 800;
  font-size: 12px;
  display: grid;
  place-items: center;
  flex: none;
}
.stop-chip.done .seq { background: var(--grn); }
.addr-line {
  margin-top: 2px;
  color: var(--ink2);
  font-size: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.multicode-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.mc-pill {
  background: var(--panel);
  border: 1.5px solid #f4c6c3;
  border-radius: 8px;
  padding: 9px 10px;
  display: grid;
  gap: 4px;
}
.mc-pill.ok { border-color: #bfead3; background: #f3fbf7; }
.mc-code { font-size: 12px; color: var(--ink2); word-break: break-all; }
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
.pickup-wrap, .return-wrap { display: grid; gap: 16px; }
.pkp-steps { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.pkp-card { background: var(--soft); border: 1px solid var(--line); border-radius: 10px; padding: 12px; display: grid; gap: 8px; align-content: start; }
.pkp-card.done { background: #f4fbf7; border-color: #bfead3; }
.gen3-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.gen-box { background: var(--soft); border: 1px solid var(--line); border-radius: 10px; padding: 10px; display: grid; gap: 6px; font-size: 12.5px; }
.gen-box img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 7px; }
.ret-form { display: grid; grid-template-columns: 1.3fr 1fr; gap: 16px; margin-top: 14px; }
.rf-left { display: grid; gap: 10px; }
.rf-left textarea { width: 100%; min-height: 76px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 7px; }
.wb-sheet { border: 2px dashed #94a3b8; border-radius: 10px; padding: 12px 14px; background: #fff; font-size: 12.5px; }
.wb-row1 { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 6px; }
.wb-bar { text-align: center; padding: 8px 0; border-bottom: 1px solid #cbd5e1; }
.wb-sec { padding: 7px 0; border-bottom: 1px dashed #cbd5e1; line-height: 1.5; }
</style>
