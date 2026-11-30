<template>
  <div class="task-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden">
    <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col">
      <n-card
        size="small"
        segmented
        class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
        :style="{ height: '100%', minHeight: '0' }"
        :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box' }"
      >
        <template #header>
          <div class="tasks-page-header w-full min-w-0">
            <div class="tasks-page-header__toolbar">
              <div class="flex items-center gap-2 min-w-0">
                <n-button size="small" secondary @click="router.push('/procurement/orders')">← 返回订单列表</n-button>
                <span class="font-medium truncate">
                  {{ detail?.case?.case_id || caseId }} · {{ detail?.case?.model_name || '' }}
                </span>
                <n-tag v-if="detail?.case" size="small" :type="stageBadge.type" :bordered="false">
                  {{ stageBadge.text }}
                </n-tag>
              </div>
              <n-space size="small" align="center" wrap class="flex-shrink-0">
                <n-button v-if="detail?.snapshot" size="small" secondary type="primary" @click="openSnapshotModal">
                  📸 查看 10 图锁证快照 ({{ snapshotImages.length }})
                </n-button>
                <n-button size="small" secondary @click="router.push('/procurement/im')">去议价聊天</n-button>
                <n-button size="small" tertiary @click="procurement.openVideoTutorial(detailPrimaryNode)">
                  ▶ 本步短片
                </n-button>
                <n-button size="small" tertiary @click="procurement.startTour('caseDetail')">🧭 引导</n-button>
                <n-button
                  size="small"
                  tertiary
                  @click="procurement.openHelpDrawer(detailHelpKey, detailPrimaryNode)"
                >
                  ？
                </n-button>
              </n-space>
            </div>
          </div>
        </template>

        <div class="task-card-body flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-3">
          <n-spin :show="loading && !detail">
            <template v-if="detail">
              <!-- 3D 浮岛 S 形彩虹步入式主赛道（4 步主流程） -->
              <Rainbow3DTrack
                title="订单全流程 3D 浮岛彩虹赛道"
                subtitle="鼠标移动享 3D 视差倾角 · 点击节点快速跳转对应环节"
                :current="currentMainStep"
                :steps="[
                  { icon: '📸', title: '1. 锁图建单', description: '切安全绿灯号 + 冻结原图' },
                  { icon: '💳', title: '2. 核改价付款', description: '锁谈妥价 → 后台改价再付' },
                  { icon: '📹', title: '3. 仓管10m验机', description: '一镜到底开箱定级' },
                  { icon: '⚖️', title: '4. 二议挽损 / 入库', description: '双轨十二奇兵或良品双清' }
                ]"
                @select="scrollToMainStage"
              />

              <!-- 4 张 KPI 概览卡：四维金额 + 账号 5% 雷达 + 两段独立 10% 提成（只读核算展示，不阻塞业务） -->
              <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px">
                <n-card size="small" embedded>
                  <div class="text-xs opacity-65">行情参考 M / 绝不破上限 C</div>
                  <div class="text-base font-bold tabular-nums my-0.5">
                    {{ fmtYuan(detail.case.ref_cents) }} / {{ fmtYuan(detail.case.ceiling_cents) }}
                  </div>
                  <div class="text-xs opacity-60">型号：{{ detail.case.sku_code }}</div>
                </n-card>

                <n-card size="small" embedded>
                  <div class="text-xs opacity-65">当前成交 / 实付货款 P</div>
                  <div
                    class="text-base font-bold tabular-nums my-0.5"
                    style="color: var(--theme-primary-color, #f0a020)"
                  >
                    {{
                      detail.case.paid_cents
                        ? fmtYuan(detail.case.paid_cents)
                        : detail.case.agreed_cents
                          ? fmtYuan(detail.case.agreed_cents)
                          : '尚未锁定'
                    }}
                  </div>
                  <div class="text-xs opacity-60">
                    单号：{{ detail.case.external_order_no || '待拍' }}
                    <template v-if="detail.case.sf_waybill_no"> · 顺丰 {{ detail.case.sf_waybill_no }}</template>
                  </div>
                </n-card>

                <n-card size="small" embedded>
                  <div class="text-xs opacity-65">绑定账号 & 5% 红标雷达</div>
                  <div class="text-sm font-semibold my-0.5">
                    {{ detail.account?.account_name || detail.case.account_id }}
                  </div>
                  <n-tag
                    v-if="detail.account"
                    size="tiny"
                    :type="detail.account.risk_level === 'grn' ? 'success' : detail.account.risk_level === 'red' ? 'error' : 'warning'"
                    :bordered="false"
                  >
                    退款 {{ detail.account.refund_rate_pct }}% · 纠纷 {{ detail.account.dispute_rate_pct }}%
                  </n-tag>
                </n-card>

                <n-card size="small" embedded>
                  <div class="text-xs opacity-65">两段各 10% 独立提成核算</div>
                  <div v-if="detail.commissions?.length" class="flex flex-col gap-1 mt-1">
                    <div
                      v-for="cm in detail.commissions"
                      :key="cm.comm_id"
                      class="flex items-center justify-between text-xs tabular-nums"
                    >
                      <span>
                        <strong>{{ cm.policy_mode === 'pre_buy_10_pct' ? '买前10%' : '到货10%' }}：</strong>
                        {{ fmtYuan(cm.confirmed_cents || cm.estimated_cents) }}
                      </span>
                      <n-tag
                        size="tiny"
                        :type="cm.status === 'confirmed' || cm.status === 'paid' ? 'success' : 'warning'"
                        :bordered="false"
                      >
                        {{ cm.status === 'paid' ? '已发放' : cm.status === 'confirmed' ? '已确认' : '预计待核' }}
                      </n-tag>
                    </div>
                  </div>
                  <div v-else class="text-xs opacity-60 mt-1">付款后自动锁定第一段买前 10%</div>
                </n-card>
              </div>

              <!-- 板块一：买前 6 步硬防呆流水线（含独立切换账号、锁定谈妥价、核改价付款、顺丰派送） -->
              <n-card size="small" segmented data-tour="detail-prebuy">
                <template #header>
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="font-medium text-sm">
                      📦 阶段一：买前 3 步防呆控制（当前第 {{ Math.min(3, Math.ceil((detail.case.prebuy_step || 1) / 2)) }} / 3 步）
                    </span>
                    <n-space size="small" align="center" wrap>
                      <n-tag v-if="detail.case.suspect_quality_flag" size="tiny" type="error" :bordered="false">
                        🎯 已打「质疑成色标」（严禁买前问划痕）
                      </n-tag>
                      <n-button size="tiny" secondary @click="procurement.openVideoTutorial('PUR-N08')">
                        ▶ 买前视频 (N08)
                      </n-button>
                      <n-button size="tiny" tertiary @click="procurement.openHelpDrawer('casesPrebuy', 'PUR-N08')">
                        ？指引
                      </n-button>
                    </n-space>
                  </div>
                </template>

                <Rainbow3DTrack
                  compact
                  :clickable="false"
                  class="mb-2.5"
                  :current="Math.min(3, Math.ceil((detail.case.prebuy_step || 1) / 2))"
                  :steps="[
                    { icon: '🛡️', title: '安全号 & 锁10图', description: '切绿灯号冻结原图' },
                    { icon: '💰', title: '锁价 & 核改价付款', description: '确认卖家改价再付' },
                    { icon: '🚚', title: '顺丰推仓管10m', description: '派送秒推一镜到底' }
                  ]"
                />
                <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">
                  <!-- 第 2 步：独立切换安全号 + 冻结 10 图 -->
                  <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                    <strong class="text-xs">第 1 步：安全号隔离 & 锁 10 图快照</strong>
                    <div class="text-xs opacity-65">发现「几乎全新/4.71%副号」时切绿灯闲鱼 3 号并锁原图。</div>
                    <div class="flex gap-1.5">
                      <n-select v-model:value="preForm.accountId" size="small" :options="accountOptions" />
                      <n-button
                        size="small"
                        secondary
                        :loading="submitting"
                        @click="doPrebuy('switch_account', { account_id: preForm.accountId }, '已切换至安全采购账号')"
                      >
                        切换账号
                      </n-button>
                    </div>
                    <n-checkbox v-model:checked="preForm.suspectFlag">
                      <span class="text-xs">标「质疑成色」（交仓管深检）</span>
                    </n-checkbox>
                    <n-button
                      size="small"
                      type="info"
                      secondary
                      block
                      :loading="submitting"
                      @click="doLockSnapshot"
                    >
                      📸 冻结保存多图快照
                    </n-button>
                  </div>

                  <!-- 第 3–4 步：锁定谈妥价 + 核卖家后台改价 + 实付 -->
                  <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                    <strong class="text-xs">第 2 步：锁谈妥价 · 核改价 · 登记实付</strong>
                    <div class="flex gap-1.5">
                      <n-input-number
                        v-model:value="preForm.agreedYuan"
                        size="small"
                        :min="1"
                        placeholder="谈妥价 ¥"
                        style="flex: 1"
                      />
                      <n-button
                        size="small"
                        secondary
                        :loading="submitting"
                        @click="
                          doPrebuy(
                            'lock_agreed_price',
                            { agreed_yuan: preForm.agreedYuan },
                            '已锁定谈妥价与买货预算额度'
                          )
                        "
                      >
                        锁定谈妥价
                      </n-button>
                    </div>
                    <n-checkbox v-model:checked="preForm.modifiedVerified">
                      <span class="text-xs font-medium" style="color: var(--theme-primary-color, #f0a020)">
                        确认卖家已在闲鱼后台把订单改成协商价
                      </span>
                    </n-checkbox>
                    <n-input
                      v-model:value="preForm.receiptNo"
                      size="small"
                      placeholder="支付宝流水号（禁填0）"
                    />
                    <n-input
                      v-model:value="preForm.orderNo"
                      size="small"
                      placeholder="闲鱼平台订单号（禁填0）"
                    />
                    <n-button size="small" type="primary" block :loading="submitting" @click="doConfirmPayment">
                      💳 核改价无误并登记付款
                    </n-button>
                  </div>

                  <!-- 第 5–6 步：顺丰运单秒推仓管 10m -->
                  <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                    <strong class="text-xs">第 3 步：顺丰派送盯梢秒推仓管 10m</strong>
                    <div class="text-xs opacity-65">
                      顺丰一进入派送，WIN-BG-03 自动秒推赵仓管 10 分钟内一镜到底开箱。
                    </div>
                    <n-input v-model:value="preForm.sfWaybill" size="small" placeholder="顺丰运单号 SF..." />
                    <n-button
                      size="small"
                      type="warning"
                      secondary
                      block
                      class="mt-auto"
                      :loading="submitting"
                      @click="doMarkSf"
                    >
                      🚚 标为顺丰派送中 · 秒推仓管 10m 验机
                    </n-button>
                  </div>
                </div>
              </n-card>

              <!-- 板块二：仓管 10m 一镜到底开箱验机（仓管与主管专属） -->
              <n-card
                size="small"
                segmented
                data-tour="detail-warehouse"
                style="border-left: 3px solid #18a058"
              >
                <template #header>
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="font-medium text-sm">
                      📹 仓管 10 分钟一镜到底开箱验机（只允许仓管员或主管提交，采购员不可代填）
                    </span>
                    <n-space size="small" align="center">
                      <n-tag size="tiny" :bordered="false">
                        {{
                          detail.case.warehouse_check_state === 'pending'
                            ? '待仓管开箱'
                            : detail.case.warehouse_check_state === 'passed_good' ||
                                detail.case.warehouse_check_state === 'passed'
                              ? '验机完好'
                              : '已检出瑕疵'
                        }}
                      </n-tag>
                      <n-button size="tiny" secondary @click="procurement.openVideoTutorial('PUR-N09')">
                        ▶ 验机短片
                      </n-button>
                      <n-button size="tiny" tertiary @click="procurement.openHelpDrawer('casesWarehouse', 'PUR-N09')">
                        ？
                      </n-button>
                    </n-space>
                  </div>
                </template>

                <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px">
                  <div>
                    <div class="text-xs opacity-65 mb-1">一镜到底开箱视频地址</div>
                    <n-input v-model:value="whForm.videoUrl" size="small" placeholder="/evidence/unbox_verified.mp4" />
                  </div>
                  <div>
                    <div class="text-xs opacity-65 mb-1">验机判定分支</div>
                    <n-select v-model:value="whForm.outcome" size="small" :options="whOutcomeOptions" />
                  </div>
                  <div>
                    <div class="text-xs opacity-65 mb-1">实测瑕疵 / 入库货位说明</div>
                    <n-input
                      v-model:value="whForm.defectNote"
                      size="small"
                      placeholder="如：白屏检出左下角 2cm 亮斑 / 杂牌充电头"
                    />
                  </div>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs opacity-65">
                    当前岗位：{{ procurement.staff?.name || '-' }}（{{ procurement.staff?.role_label || '-' }}）
                  </span>
                  <n-button size="small" type="primary" :loading="submitting" @click="doWarehouseInspect">
                    📤 提交仓管 10m 验机定级
                  </n-button>
                </div>
              </n-card>

              <!-- 板块三：到货双轨 9 步二次议价全闭环驾驶舱 -->
              <n-card
                v-if="detail.ticket"
                size="small"
                segmented
                data-tour="detail-aftersales"
                style="border-left: 3px solid #d03050"
              >
                <template #header>
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div class="font-medium text-sm">
                        ⚔️ 阶段二：到货双轨二议 4 步闭环（{{ detail.ticket.ticket_id }} · 第
                        {{ Math.min(4, Math.ceil((detail.ticket.current_step || 1) / 2.5)) }} / 4 步）
                      </div>
                      <div class="text-xs opacity-70 mt-0.5">
                        当前轨道：
                        <strong style="color: #2080f0">
                          {{
                            detail.ticket.arrival_track === 'sf_express_refuse'
                              ? '轨 A · 顺丰派送站 10m 拒签未确认收货'
                              : '轨 B · 已签收先走闲鱼官方退货 + 拦截留货'
                          }}
                        </strong>
                      </div>
                    </div>
                    <n-space size="small" align="center" wrap>
                      <n-button size="tiny" secondary @click="procurement.openVideoTutorial('PUR-N13')">
                        ▶ 二议双轨短片
                      </n-button>
                      <n-button size="tiny" tertiary @click="procurement.openHelpDrawer('cases', 'PUR-N13')">？</n-button>
                      <n-button
                        size="tiny"
                        type="info"
                        secondary
                        :loading="submitting"
                        @click="
                          doAftersales(
                            'switch_track',
                            {
                              arrival_track:
                                detail.ticket.arrival_track === 'sf_express_refuse'
                                  ? 'signed_platform_return'
                                  : 'sf_express_refuse'
                            },
                            '已切换双轨处置方向'
                          )
                        "
                      >
                        ⇄ 切换双轨方向
                      </n-button>
                    </n-space>
                  </div>
                </template>

                <div class="flex flex-col gap-3">
                  <Rainbow3DTrack
                    compact
                    :clickable="false"
                    :current="Math.min(4, Math.ceil((detail.ticket.current_step || 1) / 2.5))"
                    :steps="[
                      { icon: '📱', title: '拒签加微定锚', description: '三色情绪 + 首刀锚位' },
                      { icon: '💬', title: '十二奇兵压价', description: '高频小气泡 + 95338锁' },
                      { icon: '🏦', title: '退关单 + 对公', description: '保5%红线对公结算' },
                      { icon: '📦', title: '核销 + 良品入库', description: '财务核销仓管入库' }
                    ]"
                  />
                  <!-- 95338 截停防丢高危警示锁 -->
                  <n-alert
                    v-if="detail.ticket.sf_95338_status === 'requested'"
                    type="error"
                    title="【第 7 步 95338 防丢高危锁已触发】卖家已打顺丰 95338 请求退回，没确认截回前仓管不能入库"
                  >
                    <div class="flex flex-wrap gap-2 mt-1.5">
                      <n-button
                        size="tiny"
                        type="primary"
                        :loading="submitting"
                        @click="doHandle95338('intercepted')"
                      >
                        ✓ 确认已截回快递解开入库锁
                      </n-button>
                      <n-button
                        size="tiny"
                        secondary
                        :loading="submitting"
                        @click="doHandle95338('returned_to_seller')"
                      >
                        确认已退回卖家并全额退关单
                      </n-button>
                    </div>
                  </n-alert>

                  <!-- 第 2–4 步 与 第 5–6 步双栏 -->
                  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
                    <!-- 第 2–4 步：拒签加微 + 3色信号 + 半价/P3 首刀计算器 -->
                    <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                      <strong class="text-xs">第 1 步：拒签加微 · 卖家 3 色信号 · 首刀计算器</strong>
                      <div class="flex gap-1.5">
                        <n-input
                          v-model:value="asForm.seller_wx_id"
                          size="small"
                          placeholder="已添加卖家微信号（如 wx_laze88）"
                        />
                        <n-button
                          size="small"
                          secondary
                          :loading="submitting"
                          @click="
                            doAftersales(
                              'verify_refuse_and_wx',
                              { seller_wx_id: asForm.seller_wx_id },
                              '已确认站点拒签并登记卖家微信'
                            )
                          "
                        >
                          ✓ 确认拒签已加微
                        </n-button>
                      </div>

                      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px">
                        <n-select v-model:value="asForm.seller_signal" size="small" :options="signalOptions" />
                        <n-select v-model:value="asForm.first_knife_mode" size="small" :options="knifeOptions" />
                        <n-input-number
                          v-model:value="asForm.salvage_profit_yuan"
                          size="small"
                          :min="0"
                          placeholder="勉强收净利 ¥"
                          style="width: 100%"
                        />
                      </div>

                      <div class="flex items-center gap-1.5">
                        <n-input-number
                          v-model:value="asForm.opening_anchor_yuan"
                          size="small"
                          :min="1"
                          placeholder="自定义留货低价 ¥（留空自动算半价）"
                          style="flex: 1"
                        />
                        <n-button
                          size="small"
                          type="info"
                          secondary
                          :loading="submitting"
                          @click="
                            doAftersales(
                              'classify_signal',
                              {
                                seller_signal: asForm.seller_signal,
                                first_knife_mode: asForm.first_knife_mode,
                                salvage_profit_yuan: asForm.salvage_profit_yuan,
                                opening_anchor_yuan: asForm.opening_anchor_yuan
                              },
                              '已更新卖家情绪信号与首刀锚位'
                            )
                          "
                        >
                          确定首刀锚位
                        </n-button>
                      </div>

                      <div class="text-xs opacity-75">
                        当前首刀锚定留货价：
                        <strong class="tabular-nums">{{ fmtYuan(detail.ticket.opening_anchor_cents) }}</strong>
                        · 兜底净利：
                        <strong class="tabular-nums">{{ fmtYuan(detail.ticket.salvage_profit_cents) }}</strong>
                      </div>
                    </div>

                    <!-- 第 2 步：十二奇兵极简点选小气泡 + 违禁词压价回合 -->
                    <div class="p-2.5 rounded border flex flex-col gap-2" style="border-color: var(--n-border-color)">
                      <strong class="text-xs">
                        第 2 步：极简奇兵话术点选 & 95338 防丢锁
                      </strong>
                      <div class="flex flex-wrap items-center gap-1.5" data-testid="tactics-bubbles">
                        <n-button
                          v-for="tc in quickTactics"
                          :key="tc.code"
                          size="tiny"
                          round
                          :type="bargainForm.tacticCode === tc.code ? 'primary' : 'default'"
                          :secondary="bargainForm.tacticCode !== tc.code"
                          @click="pickTactic(tc)"
                        >
                          {{ tc.name.split(' ')[0] }}
                        </n-button>
                        <n-popover trigger="click" placement="bottom-start" :style="{ maxWidth: '340px' }">
                          <template #trigger>
                            <n-button size="tiny" round secondary type="info">💡 全部 12 招 ▾</n-button>
                          </template>
                          <div class="flex flex-wrap gap-1.5">
                            <n-button
                              v-for="tc in TWELVE_TACTICS"
                              :key="tc.code"
                              size="tiny"
                              round
                              :type="bargainForm.tacticCode === tc.code ? 'primary' : 'default'"
                              :secondary="bargainForm.tacticCode !== tc.code"
                              @click="pickTactic(tc)"
                            >
                              {{ tc.name.split(' ')[0] }}
                            </n-button>
                          </div>
                        </n-popover>
                      </div>
                      <n-input
                        v-model:value="bargainForm.content"
                        type="textarea"
                        :rows="2"
                        size="small"
                        placeholder="点击上方奇兵卡片自动填入高水准白话话术（严禁底价/提成、微信号、小二介入词）"
                      />
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <n-input-number
                          v-model:value="bargainForm.offerYuan"
                          size="small"
                          :min="1"
                          placeholder="建议折让 ¥"
                          style="width: 135px"
                        />
                        <n-space size="small">
                          <n-button
                            size="tiny"
                            type="error"
                            secondary
                            :loading="submitting"
                            @click="doHandle95338('requested')"
                          >
                            模拟 95338 退回
                          </n-button>
                          <n-button size="small" type="primary" :loading="submitting" @click="doSendBargain">
                            💬 记录压价回合
                          </n-button>
                        </n-space>
                      </div>
                    </div>
                  </div>

                  <!-- 近期压价记录 -->
                  <div v-if="detail.bargain_logs?.length" class="flex flex-col gap-1">
                    <div class="text-xs opacity-65">近期压价记录</div>
                    <div
                      v-for="bl in detail.bargain_logs"
                      :key="bl.log_id"
                      class="text-xs p-2 rounded border"
                      style="border-color: var(--n-border-color)"
                    >
                      <strong>第 {{ bl.round_no }} 轮 [{{ bl.tactic_code }}]</strong>：{{ bl.content }}
                    </div>
                  </div>

                  <!-- 第 8–9 步：整单退关单 + T+1 对公 + 自定义回执核销 + 自定义货位入良品库 -->
                  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
                    <div
                      class="p-2.5 rounded border flex flex-col gap-2"
                      style="border-color: rgba(240, 160, 32, 0.35); background: rgba(240, 160, 32, 0.06)"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <strong class="text-xs">
                          第 3 步：结算落地（整单全退关单 + T+1 对公直转）
                        </strong>
                        <n-space size="small">
                          <n-button size="tiny" secondary @click="procurement.openVideoTutorial('PUR-N10')">
                            ▶ 结算短片
                          </n-button>
                          <n-button
                            size="tiny"
                            tertiary
                            @click="procurement.openHelpDrawer('casesSettlement', 'PUR-N10')"
                          >
                            ？
                          </n-button>
                        </n-space>
                      </div>
                      <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px">
                        <n-select
                          v-model:value="settleForm.mode"
                          size="small"
                          :options="[
                            { label: '★ B-01 闲鱼整单退关单 + 支付宝对公转', value: 'corp_alipay_close' },
                            { label: '平台直接部分退款留货', value: 'platform_partial' }
                          ]"
                        />
                        <n-input-number
                          v-model:value="settleForm.reductionYuan"
                          size="small"
                          :min="1"
                          placeholder="到货谈退省额 R(元)"
                          style="width: 100%"
                        />
                      </div>
                      <div
                        v-if="settleForm.mode === 'corp_alipay_close'"
                        style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px"
                      >
                        <n-input v-model:value="settleForm.payeeName" size="small" placeholder="对公收款实名（禁填0）" />
                        <n-input
                          v-model:value="settleForm.payeeAccount"
                          size="small"
                          placeholder="实名支付宝账号（禁填0）"
                        />
                      </div>
                      <div class="flex justify-end mt-auto pt-1">
                        <n-button size="small" type="warning" :loading="submitting" @click="doRecordSettlement">
                          📝 锁成交差额并生成对公登记
                        </n-button>
                      </div>
                    </div>

                    <div
                      class="p-2.5 rounded border flex flex-col gap-2"
                      style="border-color: rgba(24, 160, 88, 0.35); background: rgba(24, 160, 88, 0.06)"
                    >
                      <strong class="text-xs">第 4 步：会计核销 T+1 付款 + 仓管入库双清</strong>

                      <div
                        v-for="reg in detail.corp_alipay_regs || []"
                        :key="reg.reg_id"
                        class="p-2 rounded border text-xs flex flex-col gap-1.5"
                        style="border-color: var(--n-border-color); background: var(--n-color)"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span>
                            {{ reg.reg_id }} · 转 <strong>{{ reg.payee_real_name }}</strong> ({{
                              fmtYuan(reg.amount_cents)
                            }})
                          </span>
                          <n-tag
                            size="tiny"
                            :type="reg.status === 'approved_paid' ? 'success' : 'warning'"
                            :bordered="false"
                          >
                            {{ reg.status === 'approved_paid' ? '已核销放款' : '待财务核销' }}
                          </n-tag>
                        </div>
                        <div v-if="reg.status === 'pending_finance'" class="flex items-center gap-1.5">
                          <n-input
                            v-model:value="finReceipt"
                            size="small"
                            placeholder="银行/支付宝回执流水号（禁填0）"
                          />
                          <n-button
                            size="tiny"
                            type="primary"
                            :loading="submitting"
                            @click="doApproveFinance(reg.reg_id)"
                          >
                            会计核销放款
                          </n-button>
                        </div>
                      </div>

                      <div class="flex items-center gap-1.5 mt-auto">
                        <n-input v-model:value="binLoc" size="small" placeholder="良品货位号如 A-02-05" />
                        <n-button size="small" type="success" :loading="submitting" @click="doWarehouseClose">
                          📦 仓管确认入良品库完结
                        </n-button>
                      </div>
                      <div class="text-xs opacity-70">
                        财务放款：{{ detail.ticket.finance_settled ? '✅ 已清' : '待财务' }} · 仓管入库：{{
                          detail.ticket.warehouse_confirmed ? '✅ 已入库' : '待入库'
                        }}
                      </div>
                    </div>
                  </div>
                </div>
              </n-card>

              <!-- 底部折叠：冻结商品原图证据与流水审计 -->
              <n-collapse>
                <n-collapse-item title="冻结商品 10 图快照证据与收款对公审计流水（按需展开）" name="evidence">
                  <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px">
                    <n-card size="small" title="冻结原图证据" embedded>
                      <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px">
                        <img
                          v-for="(img, idx) in snapshotImages.slice(0, 4)"
                          :key="idx"
                          :src="img"
                          class="w-full object-cover rounded cursor-pointer border"
                          style="height: 76px; border-color: var(--n-border-color)"
                          @click="openSnapshotModal"
                        />
                      </div>
                      <div class="text-xs opacity-65 mt-2">
                        {{ detail.snapshot?.seller_declaration || detail.case.prebuy_note || '已锁定原商品页面图文详情' }}
                      </div>
                    </n-card>
                    <n-card size="small" title="本单收款与对公登记流水" embedded>
                      <div v-if="!detail.ledger?.length" class="text-xs opacity-60">暂无资金流水</div>
                      <div
                        v-for="l in detail.ledger"
                        :key="l.ledger_id"
                        class="text-xs py-1 border-b"
                        style="border-color: var(--n-border-color)"
                      >
                        {{ l.title }} · {{ fmtYuan(l.amount_cents) }} · {{ l.status }}
                      </div>
                    </n-card>
                  </div>
                </n-collapse-item>
              </n-collapse>
            </template>
          </n-spin>
        </div>
      </n-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NAlert,
  NButton,
  NCard,
  NCheckbox,
  NCollapse,
  NCollapseItem,
  NInput,
  NInputNumber,
  NPopover,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  useMessage
} from 'naive-ui'
import Rainbow3DTrack from '@/components/procurement/Rainbow3DTrack.vue'
import { apiRequest, fmtYuan } from '@/api/procurement.js'
import { useProcurementStore } from '@/stores/procurement.js'
import { TWELVE_TACTICS } from '@/data/tutorials.js'

const quickTactics = TWELVE_TACTICS.filter((t) =>
  ['P3_ITEMIZED_ANCHOR', 'P1_SUNK_COST', 'G4_SILENCE_6S'].includes(t.code)
)

function scrollToMainStage(stepNum) {
  if (typeof document === 'undefined') return
  const target =
    stepNum <= 2 ? 'detail-prebuy' : stepNum === 3 ? 'detail-warehouse' : 'detail-aftersales'
  const el = document.querySelector(`[data-tour="${target}"]`) || document.querySelector('[data-tour="detail-prebuy"]')
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

defineOptions({ name: 'ProcurementOrderDetail' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const procurement = useProcurementStore()

const loading = ref(false)
const submitting = ref(false)
const detail = ref(null)
const safeAccounts = ref([])
const finReceipt = ref('ALI-CORP-20261119-01')
const binLoc = ref('A-02-05')

const caseId = computed(() => String(route.params.caseId || route.path.split('/').pop() || ''))

const preForm = reactive({
  accountId: 'ACC-GF-03',
  suspectFlag: true,
  agreedYuan: 4500,
  paidYuan: 4500,
  receiptNo: '',
  orderNo: '',
  modifiedVerified: false,
  sfWaybill: ''
})

const whForm = reactive({
  outcome: 'defect_refuse',
  videoUrl: '/evidence/unbox_verified.mp4',
  defectNote: ''
})

const asForm = reactive({
  seller_wx_id: '',
  seller_signal: 'amber_anxious',
  first_knife_mode: 'half_price',
  salvage_profit_yuan: 350,
  opening_anchor_yuan: null
})

const bargainForm = reactive({
  tacticCode: 'P3_ITEMIZED_ANCHOR',
  offerYuan: 450,
  content: TWELVE_TACTICS[2]?.script || ''
})

const settleForm = reactive({
  mode: 'corp_alipay_close',
  reductionYuan: 550,
  payeeName: '卖家张哲',
  payeeAccount: '13819286621'
})

const accountOptions = computed(() => {
  if (safeAccounts.value.length) {
    return safeAccounts.value.map((a) => ({
      label: `${a.account_name} (${a.refund_rate_pct}% ${a.will_breach_on_next_refund ? '⚠逼近5%' : '✅安全'})`,
      value: a.id
    }))
  }
  return [
    { label: '闲鱼3号 (1.67% ✅安全)', value: 'ACC-GF-03' },
    { label: '闲鱼主号1 (3.33% ✅安全)', value: 'ACC-GF-01' },
    { label: '闲鱼副号2 (4.71% ⚠逼近5%)', value: 'ACC-GF-02' }
  ]
})

const whOutcomeOptions = [
  { label: '✓ 完好无瑕 · 直接入良品库完结', value: 'pass_good' },
  { label: '🚨 检出暗伤 · 顺丰站点当场拒签（启动轨 A）', value: 'defect_refuse' },
  { label: '⚠ 已签收后检出暗伤 · 走平台退货拦截留货（轨 B）', value: 'defect_signed' }
]

const signalOptions = [
  { label: '🟢 绿 · 主动询问折让', value: 'green_proactive' },
  { label: '🟡 黄 · 纠结亏本邮费', value: 'amber_anxious' },
  { label: '🔴 红 · 强硬打退回', value: 'red_hard_address' }
]

const knifeOptions = [
  { label: '🔪 1/2 半价极端首刀', value: 'half_price' },
  { label: '🔧 P3 拆项精确首刀', value: 'p3_itemized' }
]

const snapshotImages = computed(() => {
  const arr = detail.value?.snapshot?.images
  return Array.isArray(arr) && arr.length ? arr : ['/evidence/item_ip15p.jpg', '/evidence/IMG_5878.PNG']
})

const currentMainStep = computed(() => {
  const c = detail.value?.case
  const tk = detail.value?.ticket
  if (!c) return 1
  if (c.order_bucket === 'done') return 4
  if (tk) return 4
  if (Number(c.prebuy_step || 1) >= 6 || c.sf_delivery_status === 'delivering') return 3
  if (Number(c.prebuy_step || 1) >= 4 || c.paid_cents) return 2
  return 1
})

const stageBadge = computed(() => {
  const c = detail.value?.case
  if (!c) return { type: 'default', text: '' }
  if (c.order_bucket === 'done') return { type: 'success', text: '已完结' }
  if (c.order_bucket === 'issue') return { type: 'error', text: '问题二议' }
  return { type: 'warning', text: `买前第 ${Math.min(3, Math.ceil(Number(c.prebuy_step || 1) / 2))} / 3 步` }
})

const detailPrimaryNode = computed(() => {
  const c = detail.value?.case
  const t = detail.value?.ticket
  if (!c) return 'PUR-N08'
  if ((c.prebuy_step || 1) < 6) return 'PUR-N08'
  if (c.warehouse_check_state === 'pending' || !t) return 'PUR-N09'
  if ((t.current_step || 1) >= 8 || ['settled', 'closed', 'warehouse_in'].includes(t.stage)) return 'PUR-N10'
  return 'PUR-N13'
})

const detailHelpKey = computed(() => {
  const n = detailPrimaryNode.value
  if (n === 'PUR-N08') return 'casesPrebuy'
  if (n === 'PUR-N09') return 'casesWarehouse'
  if (n === 'PUR-N10') return 'casesSettlement'
  return 'cases'
})

function pickTactic(tc) {
  bargainForm.tacticCode = tc.code
  bargainForm.content = tc.script
}

function openSnapshotModal() {
  procurement.openLightbox(
    `${detail.value?.case?.model_name || caseId.value} · 冻结原图`,
    snapshotImages.value,
    `${detail.value?.snapshot?.snapshot_id || ''} · ${detail.value?.snapshot?.seller_declaration || ''}`
  )
}

function syncFormsFromDetail(d) {
  if (!d?.case) return
  preForm.accountId = d.case.account_id || 'ACC-GF-03'
  preForm.suspectFlag = !!d.case.suspect_quality_flag
  preForm.agreedYuan = d.case.agreed_cents
    ? d.case.agreed_cents / 100
    : (d.case.target_cents || 350000) / 100
  preForm.paidYuan = Math.round((d.case.paid_cents || d.case.agreed_cents || d.case.target_cents || 350000) / 100)
  preForm.receiptNo = d.case.payment_receipt_no || ''
  preForm.orderNo = d.case.external_order_no || ''
  preForm.modifiedVerified = !!d.case.seller_modified_price
  preForm.sfWaybill = d.case.sf_waybill_no || `SF${Date.now().toString().slice(-8)}`
  if (d.ticket) {
    asForm.seller_wx_id = d.ticket.seller_wx_id || ''
    asForm.seller_signal = d.ticket.seller_signal || 'amber_anxious'
    asForm.first_knife_mode = d.ticket.first_knife_mode || 'half_price'
    settleForm.reductionYuan = d.ticket.agreed_reduction_cents
      ? Math.round(d.ticket.agreed_reduction_cents / 100)
      : 450
  }
}

async function loadDetail() {
  if (!caseId.value) return
  loading.value = true
  try {
    const [detRes, accRes] = await Promise.all([
      apiRequest(`/api/cases/${encodeURIComponent(caseId.value)}`),
      apiRequest('/api/accounts')
    ])
    detail.value = detRes.detail
    safeAccounts.value = accRes.accounts || []
    syncFormsFromDetail(detRes.detail)
  } catch (e) {
    message.warning(e?.message || '读取订单详情失败')
  } finally {
    loading.value = false
  }
}

async function runAction(fn, okMsg) {
  submitting.value = true
  try {
    const res = await fn()
    if (res?.detail) {
      detail.value = res.detail
      syncFormsFromDetail(res.detail)
    } else {
      await loadDetail()
    }
    message.success(okMsg)
    procurement.refreshSessionAndSummary()
  } catch (e) {
    message.warning(e?.message || '操作未成功，请按提示调整')
  } finally {
    submitting.value = false
  }
}

function doLockSnapshot() {
  return runAction(
    () =>
      apiRequest(`/api/cases/${encodeURIComponent(caseId.value)}/snapshot`, {
        method: 'POST',
        body: {
          account_id: preForm.accountId,
          suspect_quality_flag: preForm.suspectFlag,
          images: snapshotImages.value
        }
      }),
    '已安全冻结商品原图快照'
  )
}

function doPrebuy(action, payload, okMsg = '买前流程推进成功！') {
  return runAction(
    () =>
      apiRequest(`/api/cases/${encodeURIComponent(caseId.value)}/prebuy`, {
        method: 'POST',
        body: { action, ...payload }
      }),
    okMsg
  )
}

function doConfirmPayment() {
  return doPrebuy(
    'confirm_payment',
    {
      paid_yuan: preForm.agreedYuan || preForm.paidYuan,
      payment_receipt_no: preForm.receiptNo,
      external_order_no: preForm.orderNo,
      seller_modified_price_verified: preForm.modifiedVerified
    },
    '已登记真实付款并锁定买前 10%'
  )
}

function doMarkSf() {
  return doPrebuy(
    'mark_sf_delivering',
    { sf_waybill_no: preForm.sfWaybill },
    '已更新顺丰单号并推送仓管 10 分钟验机'
  )
}

function doWarehouseInspect() {
  return runAction(
    () =>
      apiRequest(`/api/cases/${encodeURIComponent(caseId.value)}/warehouse-inspect`, {
        method: 'POST',
        body: {
          outcome: whForm.outcome,
          warehouse_video_url: whForm.videoUrl,
          warehouse_defect_note: whForm.defectNote
        }
      }),
    '仓管 10m 开箱验机结果已提交！'
  )
}

function doAftersales(action, payload, okMsg = '到货二次议价动作已落库生效！') {
  return runAction(
    () =>
      apiRequest(`/api/aftersales/${encodeURIComponent(detail.value.ticket.ticket_id)}/advance`, {
        method: 'POST',
        body: { action, ...payload }
      }),
    okMsg
  )
}

function doHandle95338(status) {
  const msgMap = {
    requested: '已模拟卖家拨打 95338 请求退回，入库已锁定！',
    intercepted: '已确认截回顺丰快递，解除入库锁定！',
    returned_to_seller: '已确认退回卖家并全额退关单完结！'
  }
  return doAftersales('handle_95338', { sf_95338_status: status }, msgMap[status] || '95338 状态已更新')
}

function doSendBargain() {
  return doAftersales(
    'send_bargain_round',
    {
      tactic_code: bargainForm.tacticCode,
      offer_yuan: bargainForm.offerYuan,
      content: bargainForm.content
    },
    '已记录本轮二次议价压价话术'
  )
}

function doRecordSettlement() {
  return doAftersales(
    'record_settlement',
    {
      settle_mode: settleForm.mode,
      agreed_reduction_yuan: settleForm.reductionYuan,
      payee_real_name: settleForm.payeeName,
      payee_alipay_account: settleForm.payeeAccount
    },
    '已登记二议结算方案与第二段 10% 预估提成'
  )
}

function doApproveFinance(regId) {
  return runAction(
    () =>
      apiRequest(`/api/finance/alipay-regs/${encodeURIComponent(regId)}/approve`, {
        method: 'POST',
        body: { receipt_no: finReceipt.value }
      }),
    'T+1 对公付款核销完成！'
  )
}

function doWarehouseClose() {
  return runAction(
    () =>
      apiRequest(`/api/aftersales/${encodeURIComponent(detail.value.ticket.ticket_id)}/warehouse-close`, {
        method: 'POST',
        body: { bin_location: binLoc.value }
      }),
    '钱货双清！已入良品库完结并转正第二段 10% 提成（绝不重算买前段）'
  )
}

watch(caseId, loadDetail)
onMounted(loadDetail)
</script>
