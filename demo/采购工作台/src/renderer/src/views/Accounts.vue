<template>

<div class="task-page-root accounts-page-root h-full min-h-0 w-full min-w-0 overflow-hidden flex flex-col overflow-x-hidden" :style="{ height: '100%' }">
  <Transition name="accounts-verify-fade">
    <div v-if="Ji" class="accounts-verify-overlay" role="status" aria-live="polite" aria-busy="true">
      <div class="accounts-verify-overlay__veil"></div>
      <div class="accounts-verify-card">
        <div class="accounts-verify-orb" aria-hidden="true">
          <span class="accounts-verify-orb__ring accounts-verify-orb__ring--a"></span>
          <span class="accounts-verify-orb__ring accounts-verify-orb__ring--b"></span>
          <span class="accounts-verify-orb__core"></span>
        </div>
        <div class="accounts-verify-card__title">{{ ae.title }}</div>
        <div class="accounts-verify-card__subtitle">{{ ae.subtitle || '请稍候，正在校验闲鱼登录…' }}</div>
        <div class="accounts-verify-progress">
          <div class="accounts-verify-progress__track">
            <div
              :class="['accounts-verify-progress__fill', { 'accounts-verify-progress__fill--indeterminate': ut <= 0 }]"
              :style="ut > 0 ? { width: `${ut}%` } : undefined"
            ></div>
          </div>
          <div class="accounts-verify-progress__meta">
            <span>{{ Qi || '准备中' }}</span>
            <span v-if="ut > 0">{{ ut }}%</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
  <div class="task-page home-container w-full min-w-0 max-w-full box-border flex-1 min-h-0 flex flex-col" :style="{ height: '100%' }">
    <n-card
      size="small"
      segmented
      class="notification-card task-page-card w-full min-w-0 flex-1 min-h-0"
      :style="{ height: '100%', 'min-height': '0' }"
      :content-style="{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: '1 1 auto', boxSizing: 'border-box' }"
    >
      <template #header>
        <div class="tasks-page-header w-full min-w-0">
          <div class="tasks-page-header__toolbar">
            <span class="font-medium flex-shrink-0">账号管理</span>
            <span class="text-xs opacity-55 tabular-nums flex-shrink-0">{{ Q }}</span>
            <n-space size="small" align="center" wrap class="tasks-header-actions flex-shrink-0">
              <n-radio-group v-model:value="j" size="small">
                <n-radio-button value="table">表格</n-radio-button>
                <n-radio-button value="card">卡片</n-radio-button>
              </n-radio-group>
              <div class="h-4 w-[1px] bg-[var(--n-border-color)] hidden sm:block mx-1"></div>
              <n-button size="small" type="primary" :loading="v" :disabled="v" @click="ra">{{ ' 添加账号 ' }}</n-button>
              <n-button size="small" secondary type="primary" :loading="v || De" :disabled="v || De || ne" @click="ua">{{ ' Cookie 添加 ' }}</n-button>
              <n-button size="small" secondary type="primary" :loading="ne" :disabled="v || De || ne" @click="ca">{{ ' 批量 Cookie ' }}</n-button>
              <n-button size="small" tertiary :loading="dt" :disabled="dt || v" @click="na">{{ ' 风控检测 ' }}</n-button>
              <n-button size="small" tertiary :loading="Be || A" :disabled="Be || A || v" @click="oa">{{ ' 检测过期 ' }}</n-button>
              <n-button size="small" secondary @click="procurement.openHelpDrawer('xyAccounts', 'XY-N02')">使用教程</n-button>
            </n-space>
          </div>
          <SxjkPageNoticeBanner page-key="accounts" />
        </div>
      </template>
      <div class="task-card-body flex-1 min-h-0 min-w-0 w-full max-w-full flex flex-col gap-3">
        <div class="accounts-filters flex flex-wrap items-end gap-3 flex-shrink-0 border-b mb-3" :style="{ 'border-color': 'var(--n-border-color)' }">
          <div class="w-full min-[480px]:w-auto min-[480px]:min-w-[12rem] flex-1 min-[640px]:flex-none min-[640px]:max-w-[18rem]">
            <div class="text-xs opacity-70 mb-1">关键词</div>
            <n-input v-model:value="keywordInput" size="small" placeholder="手机号、昵称或备注" clearable @keyup.enter="Se" />
          </div>
          <div class="w-full min-[480px]:w-[9.5rem] flex-shrink-0">
            <div class="text-xs opacity-70 mb-1">登录状态</div>
            <n-select v-model:value="Z" size="small" :options="Kt" :consistent-menu-width="false" />
          </div>
          <n-space size="small" class="w-full min-[480px]:w-auto pb-0.5" align="center">
            <n-button size="small" type="primary" @click="Se">查询</n-button>
            <n-button size="small" tertiary @click="xt">重置</n-button>
            <template v-if="j === 'card'">
              <n-checkbox size="small" :checked="Ii" :indeterminate="Ri" :disabled="!P.length" @update:checked="Mi">{{ ' 全选 ' }}</n-checkbox>
              <n-button size="small" type="error" secondary :disabled="ee.length === 0 || ot" :loading="ot" @click="ha">{{ ' 删除所选' + (ee.length ? `（${ee.length}）` : '') }}</n-button>
            </template>
          </n-space>
          <div class="accounts-login-status-summary ml-auto flex flex-wrap items-center gap-1.5 pb-0.5" :title="`共 ${we.total} 个账号`">
            <button type="button" class="accounts-stat-chip accounts-stat-chip--total" @click="Z = ''; Se()">
              <span class="accounts-stat-chip__label">共</span>
              <span class="accounts-stat-chip__num">{{ we.total }}</span>
            </button>
            <button type="button" class="accounts-stat-chip accounts-stat-chip--ok" @click="Z = 'logged_in'; Se()">
              <span class="accounts-stat-chip__dot" aria-hidden="true"></span>
              <span class="accounts-stat-chip__label">已登录</span>
              <span class="accounts-stat-chip__num">{{ we.loggedIn }}</span>
            </button>
            <button type="button" class="accounts-stat-chip accounts-stat-chip--warn" @click="Z = 'expired'; Se()">
              <span class="accounts-stat-chip__dot" aria-hidden="true"></span>
              <span class="accounts-stat-chip__label">过期</span>
              <span class="accounts-stat-chip__num">{{ we.expired }}</span>
            </button>
            <button type="button" class="accounts-stat-chip accounts-stat-chip--mute" @click="Z = 'not_logged_in'; Se()">
              <span class="accounts-stat-chip__dot" aria-hidden="true"></span>
              <span class="accounts-stat-chip__label">未登录</span>
              <span class="accounts-stat-chip__num">{{ we.notLoggedIn }}</span>
            </button>
          </div>
        </div>
        <div v-show="j === 'tab'" class="accounts-tab-embed-root flex-1 min-h-0 w-full min-w-0 flex flex-col">
          <div v-if="Rt.length" class="accounts-tab-embed-bar flex-shrink-0">
            <AccountGoofishTabBar
              :accounts="Rt"
              :active-id="et"
              :can-go-back="Ma"
              :cookie-inspect-enabled="false"
              @select="Wn"
              @remove="Ba"
              @refresh="La"
              @back="Fa"
              @inspect="Ta"
              @link-im="Da"
              @refresh-im="qn"
            />
          </div>
          <n-empty
            v-if="!v && !Rt.length"
            description="暂无账号，点击「添加咸鱼账号」新增"
            class="accounts-tab-embed-empty flex-1 py-12"
          />
          <div v-else-if="Rt.length" class="accounts-tab-embed-body flex-1 min-h-0 flex flex-col">
            <div class="accounts-tab-embed-host-wrap flex-1 min-h-0 overflow-hidden relative">
              <div v-if="xe || Ln" class="accounts-tab-embed-host-placeholder absolute inset-0 z-10 flex items-center justify-center text-sm text-[var(--n-text-color-3)] bg-[var(--n-color)]">{{ ' 嵌入页已暂时隐藏，完成批量登录并关闭各闲鱼窗口、再关闭结果提示后将自动恢复 ' }}</div>
              <div ref="Ia" class="accounts-tab-embed-host"></div>
            </div>
            <div ref="Ra" class="accounts-tab-embed-nav-wrap flex-shrink-0">
              <AccountEmbedNavBar :model-value="rn" @update:model-value="rn = $event" @change="Na" />
            </div>
          </div>
        </div>
        <div ref="En" v-show="j === 'table'" class="accounts-table-scroll flex-1 min-h-0 w-full overflow-auto">
          <n-data-table
            class="accounts-data-table w-full min-w-0"
            :row-key="(n) => n.id"
            :columns="za"
            :data="P"
            :loading="v"
            :bordered="false"
            :single-line="false"
            size="small"
            :scroll-x="vl"
            flex-height
            :style="{ height: '100%', '--n-th-padding': '8px 12px', '--n-td-padding': '8px 12px' }"
          />
        </div>
        <div ref="ji" v-show="j === 'card'" class="accounts-card-scroll flex-1 min-h-0 w-full min-w-0 overflow-auto">
          <n-spin :show="v" class="min-h-[120px]">
            <div v-if="!v && !P.length" class="text-sm text-[var(--n-text-color-3)] py-8 text-center">{{ ' 暂无账号，点击「添加咸鱼账号」新增 ' }}</div>
            <div v-else class="task-card-grid pr-1 pb-1">
              <n-card
                v-for="n in P"
                :key="n.id"
                size="small"
                class="account-list-view-card task-list-view-card task-list-view-card--compact min-w-0"
                :segmented="{ content: true, footer: 'soft' }"
                :content-style="{ paddingBottom: '4px' }"
              >
                <template #header>
                  <div class="flex items-start gap-3 min-w-0">
                    <n-checkbox
                      class="shrink-0 mt-1"
                      :checked="ee.some((i) => String(i) === String(n.id))"
                      @click.stop="() => {}"
                      @update:checked="(i) => Ei(n.id, i)"
                    />
                    <button
                      type="button"
                      :class="['account-list-card__avatar-btn shrink-0', { 'account-list-card__avatar-btn--fetchable': Xt(n) }]"
                      :title="Xt(n) ? '点击获取头像；按住 Alt 再点可看详细调试' : undefined"
                      :disabled="He === n.id"
                      @click.stop="Fi(n, $event)"
                    >
                      <n-spin :show="He === n.id" size="small">
                        <n-avatar
                          :key="`${n.id}-${Ke(n) || 'none'}`"
                          :size="48"
                          round
                          :src="Ke(n) || undefined"
                          class="account-list-card__avatar"
                          :img-props="{ referrerPolicy: 'no-referrer' }"
                          @error="console.warn('[头像调试] NAvatar on-error', { accountId: n.id, src: Ke(n) }); Oi(n.id)"
                          @load="Pi(n.id)"
                        >
                          <template v-if="Ke(n)" #fallback>{{ Ht(n) }}</template>
                          <template v-if="!Ke(n)">{{ Ht(n) }}</template>
                        </n-avatar>
                      </n-spin>
                    </button>
                    <div class="flex flex-col gap-2 min-w-0 flex-1">
                      <div class="text-base font-semibold leading-snug break-all">{{ Ni(n) }}</div>
                      <div class="flex flex-wrap items-center gap-2">
                        <n-tag :type="Kn(n)" size="small">{{ vt(n) }}</n-tag>
                        <n-tag v-if="It(n)" type="error" size="small" :title="getMtopRiskMessage(n)">{{ ' 风控 ' }}</n-tag>
                        <n-tag v-if="gt(n)" type="success" size="small" :title="Ve(n)">{{ ' 实时已连 ' }}</n-tag>
                        <n-tag
                          v-else-if="ln(n)"
                          type="warning"
                          size="small"
                          :title="Ve(n)"
                          :style="{ cursor: _e === n.id ? 'wait' : 'pointer' }"
                          @click="kt(n)"
                        >{{ _e === n.id ? '连接中…' : '需验证' }}</n-tag>
                        <n-tag
                          v-else-if="Xn(n)"
                          size="small"
                          :title="Ve(n)"
                          :style="{ cursor: _e === n.id ? 'wait' : 'pointer' }"
                          @click="kt(n)"
                        >{{ _e === n.id ? '连接中…' : '连接私聊' }}</n-tag>
                        <n-tooltip placement="top">
                          <template #trigger>
                            <n-button
                              size="tiny"
                              quaternary
                              circle
                              class="account-card-renew-btn"
                              :loading="Nn(n)"
                              :disabled="Nn(n) || Be || A"
                              aria-label="刷新凭证"
                              @click.stop="ia(n)"
                            >
                              <template #icon>
                                <n-icon :size="15">
                                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M21 12a9 9 0 1 1-2.6-6.3"></path>
                                    <polyline points="21 3 21 9 15 9"></polyline>
                                  </svg>
                                </n-icon>
                              </template>
                            </n-button>
                          </template>
                          {{ ' 刷新登录凭证 ' }}
                        </n-tooltip>
                      </div>
                    </div>
                  </div>
                </template>
                <template v-if="It(n)" #header-extra>
                  <n-button text type="primary" size="tiny" class="shrink-0 px-0!" :loading="Tt(n)" :disabled="Tt(n)" @click.stop="$n(n)">{{ ' 已经解除风控 ' }}</n-button>
                </template>
                <div class="account-list-card__body flex flex-col min-w-0">
                  <div class="grid grid-cols-1 gap-3 min-w-0">
                    <div class="min-w-0">
                      <div class="account-list-card__label">账号昵称</div>
                      <div class="account-list-card__value account-list-card__value--primary">{{ n.goofishNickname || '—' }}</div>
                    </div>
                    <div class="min-w-0">
                      <div class="account-list-card__label">备注<span class="opacity-80">（双击可编辑）</span></div>
                      <n-input
                        v-if="ft === n.id"
                        :value="Fe"
                        @update:value="(i) => (Fe = i)"
                        size="small"
                        maxlength="200"
                        placeholder="备注（可选）"
                        clearable
                        @blur="Et(n)"
                        @keydown.enter.prevent="Et(n)"
                        @keydown.esc.prevent="ze"
                      />
                      <div
                        v-else
                        class="account-list-card__value account-list-card__value--primary cursor-pointer"
                        title="双击可编辑"
                        @dblclick="Pn(n)"
                      >{{ n.remark ? n.remark : '—' }}</div>
                    </div>
                    <div class="account-list-card__time-block min-w-0 space-y-3">
                      <div class="min-w-0">
                        <div class="account-list-card__label">账号添加时间</div>
                        <div class="account-list-card__value account-list-card__value--muted">{{ Qe(n.createdAt || n.updatedAt) }}</div>
                      </div>
                      <div class="min-w-0">
                        <div class="account-list-card__label">点击页面</div>
                        <div class="account-list-card__value account-list-card__value--muted">{{ Qe(n.goofishPageOpenedAt) }}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <template #footer>
                  <div class="flex flex-wrap items-center justify-between gap-2 w-full select-none">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <n-dropdown
                        trigger="click"
                        placement="bottom-start"
                        :options="[
                          { label: '编辑账号', key: 'edit' },
                          { label: '重新登录', key: 'relogin' },
                          { label: '删除账号', key: 'delete', props: { style: 'color: var(--n-error-color)' } }
                        ]"
                        @select="(i) => Zn(i, n)"
                      >
                        <n-button size="small" tertiary class="px-2">{{ ' 管理 ' }}</n-button>
                      </n-dropdown>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <n-button size="small" tertiary class="px-2" @click="mt(n, at, { label: '工作台', navKey: 'desk' })">{{ ' 工作台 ' }}</n-button>
                      <n-button size="small" tertiary class="px-2" @click="mt(n, Sn, { label: '鱼小铺消息', navKey: 'im' })">{{ ' 消息 ' }}</n-button>
                      <n-button size="small" secondary type="success" class="px-2 font-medium" title="打开闲鱼主页" @click="zn(n)">{{ ' 进入闲鱼 ' }}</n-button>
                      <n-button v-if="Hn(n)" size="small" type="warning" class="px-2 font-medium" :loading="Ct(n)" :disabled="Ct(n)" @click="on(n)">{{ ' 重新登录 ' }}</n-button>
                    </div>
                  </div>
                </template>
              </n-card>
            </div>
          </n-spin>
        </div>
        <div v-show="j !== 'tab'" class="mt-3 flex justify-end flex-shrink-0">
          <n-pagination
            :page="ce"
            @update:page="ce = $event"
            :page-size="Ee"
            @update:page-size="(n) => { Ee = n; ie() }"
            :page-count="y"
            :disabled="v"
            show-size-picker
            :page-sizes="[10, 15, 20, 50]"
            show-quick-jumper
          />
        </div>
      </div>
    </n-card>
  </div>
  <n-modal v-model:show="Re" preset="card" :title="Hi" class="max-w-md" :mask-closable="false">
    <n-form label-placement="top">
      <n-form-item label="名称" required>
        <n-input v-model:value="ye.name" placeholder="例如：主号、店铺1" maxlength="64" show-count />
      </n-form-item>
      <n-form-item label="手机号">
        <n-input v-model:value="ye.phone" placeholder="选填，11 位数字" maxlength="11" show-count :allow-input="Rn" />
      </n-form-item>
      <n-form-item label="备注">
        <n-input v-model:value="ye.remark" placeholder="选填，便于区分多个账号" maxlength="200" show-count clearable />
      </n-form-item>
    </n-form>
    <template v-if="!Pe">
      <p v-if="j === 'tab'" class="text-xs text-[var(--n-text-color-3)] leading-relaxed m-0 mb-3">{{ ' 添加后请在下方嵌入页打开鱼小铺并完成登录（点「快速进入」进入工作台）。 ' }}</p>
      <p v-else class="text-xs text-[var(--n-text-color-3)] leading-relaxed m-0 mb-3">{{ ' 添加后请点卡片上的「工作台」「消息」或「进入闲鱼」完成登录，关闭窗口后会保存到该账号。 ' }}</p>
    </template>
    <div class="flex justify-end gap-2">
      <n-button @click="Re = false">取消</n-button>
      <n-button type="primary" :loading="At" @click="pa">{{ Xi }}</n-button>
    </div>
  </n-modal>
  <n-modal
    v-model:show="Xe"
    preset="card"
    title="Cookie 添加账号"
    class="max-w-lg"
    :style="{ width: 'min(560px, 94vw)' }"
    :mask-closable="false"
  >
    <div class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-[var(--n-text-color-3)]">
      <span>把浏览器里复制的登录信息粘贴到下方；添加后会打开闲鱼窗口并写入该账号。</span>
      <n-popover trigger="hover" placement="bottom-start" show-arrow scrollable :style="{ maxWidth: 'min(440px, 92vw)' }">
        <template #trigger>
          <n-button text type="primary" size="tiny" tag="span" class="shrink-0 px-0!">{{ '怎么复制' }}</n-button>
        </template>
        <div class="text-xs leading-relaxed p-1">
          <p class="m-0">
            {{ ' ① 在电脑浏览器打开闲鱼并完成登录；' }}<br />
            {{ ' ② 按 F12 打开开发者工具，点「网络」后刷新页面；' }}<br />
            {{ ' ③ 点任意一条请求，在详情里找到 Cookie，复制整段内容；' }}<br />
            {{ ' ④ 粘贴到下方输入框。 ' }}
          </p>
        </div>
      </n-popover>
    </div>
    <n-form label-placement="top">
      <n-form-item label="名称" required>
        <n-input v-model:value="se.name" placeholder="例如：主号、店铺1" maxlength="64" show-count />
      </n-form-item>
      <n-form-item label="手机号">
        <n-input v-model:value="se.phone" placeholder="选填，11 位数字" maxlength="11" show-count :allow-input="Rn" />
      </n-form-item>
      <n-form-item label="备注">
        <n-input v-model:value="se.remark" placeholder="选填，便于区分多个账号" maxlength="200" show-count clearable />
      </n-form-item>
      <n-form-item label="登录信息" required>
        <n-input
          v-model:value="se.cookie"
          type="textarea"
          placeholder="把浏览器里复制的那一整段粘贴到这里"
          :rows="8"
          spellcheck="false"
          autocapitalize="off"
          class="font-mono text-xs"
        />
      </n-form-item>
    </n-form>
    <div v-if="Yt.show" class="mb-3 flex items-start gap-2 text-xs leading-snug text-[var(--n-text-color-3)]">
      <span class="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" aria-hidden="true"></span>
      <n-tooltip placement="top-start" :show-arrow="false" :style="{ maxWidth: '320px' }">
        <template #trigger>
          <span class="cursor-default border-b border-dotted border-[var(--n-border-color)] text-[var(--n-text-color)]">{{ Yt.line }}</span>
        </template>
        {{ ' ' + Yt.detail }}
      </n-tooltip>
    </div>
    <p class="text-xs text-[var(--n-text-color-3)] leading-relaxed m-0 mb-3">{{ ' 保存后会自动打开闲鱼窗口并写入登录信息；确认页面已登录后关闭窗口即可。 ' }}</p>
    <div class="flex justify-end gap-2">
      <n-button @click="Xe = false">取消</n-button>
      <n-button type="primary" :loading="De" @click="ga">添加并打开窗口</n-button>
    </div>
  </n-modal>
  <n-modal
    v-model:show="st"
    preset="card"
    title="批量 Cookie 添加"
    class="max-w-3xl"
    :style="{ width: 'min(760px, 96vw)' }"
    :mask-closable="!ne"
    :closable="!ne"
  >
    <div class="mb-2 text-xs leading-relaxed text-[var(--n-text-color-3)]">
      {{ ' 每行一个账号。格式： ' }}<code class="text-[11px]">名称----Cookie</code>{{ ' 或 ' }}<code class="text-[11px]">名称----手机号----Cookie</code>{{ ' 或 ' }}<code class="text-[11px]">名称----手机号----备注----Cookie</code>{{ ' ；也可只贴 Cookie（自动命名）。同时最多打开 ' + Dt + ' 个闲鱼窗口，关一个再开下一个。 ' }}
    </div>
    <n-form label-placement="top">
      <n-form-item label="批量粘贴" required>
        <n-input
          v-model:value="lt"
          type="textarea"
          :placeholder="`账号1----整段Cookie\n账号2----13800138000----整段Cookie`"
          :rows="8"
          :disabled="ne"
          spellcheck="false"
          autocapitalize="off"
          class="font-mono text-xs"
        />
      </n-form-item>
    </n-form>
    <div class="mb-2 flex flex-wrap items-center gap-2">
      <n-button size="small" :disabled="ne || !lt.trim()" @click="Fn">{{ ' 解析预览 ' }}</n-button>
      <span v-if="me.length" class="text-xs text-[var(--n-text-color-3)]">{{ ' 共 ' + me.length + ' 行 · 有效 ' + me.filter((n) => n.ok).length + ' · 无效 ' + me.filter((n) => !n.ok).length }}</span>
      <span v-if="ne || W.total" class="text-xs text-[var(--n-text-color-2)]">{{ ' 进行中 ' + W.running + '/' + Dt + ' · 已完成 ' + W.done + '/' + W.total + ' · 成功 ' + W.ok + ' · 失败 ' + W.fail }}</span>
    </div>
    <div v-if="me.length" class="mb-3 max-h-[240px] overflow-auto border rounded" :style="{ 'border-color': 'var(--n-border-color)' }">
      <n-data-table :key="In" size="small" :columns="da" :data="me" :bordered="false" :single-line="false" :max-height="220" />
    </div>
    <p class="text-xs text-[var(--n-text-color-3)] leading-relaxed m-0 mb-3">{{ ' 开始后会按队列打开闲鱼窗口并写入 Cookie；请确认页面已登录后关闭窗口。点「停止后续」只停止开新窗，已打开的请手动关。 ' }}</p>
    <div class="flex justify-end gap-2">
      <n-button v-if="ne" type="warning" secondary @click="fa">停止后续</n-button>
      <n-button :disabled="ne" @click="st = false">关闭</n-button>
      <n-button type="primary" :loading="ne" :disabled="ne" @click="ma">{{ ' 开始添加 ' }}</n-button>
    </div>
  </n-modal>
  <n-modal
    v-model:show="Vn"
    preset="dialog"
    title="删除账号（存在秒拍关联）"
    :mask-closable="!w"
    :close-on-esc="!w"
    :auto-focus="false"
    class="max-w-[min(520px,92vw)]"
    @after-leave="fe"
  >
    <template v-if="_">
      <p class="text-sm m-0 mb-2 leading-relaxed text-[var(--n-text-color-1)]">
        {{ ' 账号「' + (Ye(_.row.phone) || _.row.id) + '」被 ' }}<strong>{{ _.linked.length }}</strong>{{ ' 个监听任务设为秒拍。删除账号会同时移除该账号在本地的登录凭证。请选择： ' }}
      </p>
      <ul class="text-xs m-0 mb-4 pl-4 list-disc text-[var(--n-text-color-2)] max-h-40 overflow-y-auto leading-relaxed">
        <li v-for="n in _.linked" :key="n.id">{{ n.keyword || n.id }}</li>
      </ul>
      <div class="flex flex-col gap-2">
        <n-button block type="warning" secondary :loading="w" :disabled="w" @click="ba">{{ ' 保留任务，仅去掉秒拍关联并删除账号 ' }}</n-button>
        <n-button block type="error" secondary :loading="w" :disabled="w" @click="wa">{{ ' 一并删除上述监听任务并删除账号 ' }}</n-button>
        <n-button block quaternary :disabled="w" @click="ya">{{ ' 取消 ' }}</n-button>
      </div>
    </template>
  </n-modal>
</div>


</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onActivated, onUnmounted, h as D } from 'vue'
import { storeToRefs } from 'pinia'
import {
  NButton,
  NModal,
  NIcon,
  NRadioGroup,
  NRadioButton,
  NSpin,
  NTooltip,
  NDropdown,
  NPopover,
  NCard,
  NForm,
  NFormItem,
  NInput,
  useMessage,
  useDialog,
  NDataTable,
  NSelect,
  NCheckbox,
  NEmpty,
  NPagination,
  NSpace,
  NTag,
  NAvatar
} from 'naive-ui'
import { useSxjkListenStore } from '@/stores/sxjkListen.js'
import { useProcurementStore } from '@/stores/procurement.js'
const procurement = useProcurementStore()
import { SxjkPageNoticeBanner } from '@/components/SxjkPageNoticeBanner.vue'
import { useGsapTableBodyRows } from '@/composables/useGsapTableBodyRows.js'
import { upsertPcAccount } from '@/api/xySxjk.js'
import {
  getEnablePrivacyMask,
  isAccountLoggedIn,
  maskPhone,
  normalizeAvatarUrl,
  normalizeDeviceCode,
  resolveAccountAvatar,
  sanitizeAccountInput,
  seedRiskCacheFromAccounts
} from '@/utils/account.js'
import { classifyListenError, getMtopRiskMessage, isMtopRiskActive } from '@/utils/error.js'
import { ensureAppPresenceSocket } from '@/utils/app-socket.js'
import {
  SESSION_CHECKED_FLAG,
  HYDRATE_FLAG,
  isSxjkCloudMode,
  syncAccountWithMain,
  syncAccountsByIds,
  syncAccountsWithMain,
  syncLocalAccountsToMain
} from '@/utils/monitor.js'
import { useAccountEmbed, at, Sn, Pt } from './accounts/embed-utils.js'
import { Zo, ts, ns, Dt, Jo, Qo } from './accounts/accounts-helpers.js'
import AccountGoofishTabBar from './accounts/AccountGoofishTabBar.vue'
import AccountEmbedNavBar from './accounts/AccountEmbedNavBar.vue'

defineOptions({ name: 'Accounts' })

const vl = 1480
const vi = 'sxjk.accounts.listViewMode'
const pl = 45e3
const gl = 3e3
const pi = 3e3
const kl = 'accounts_page_cookie_renew_at_ms'

const o=useMessage(),u=useDialog(),f=useSxjkListenStore(),{tasks:x}=storeToRefs(f),_=ref(null),w=ref(!1),v=ref(!1),A=ref(!1),g=ref(!0),C=ref([]),U=ref({accountId:null,phone:"",remark:"",goofishNickname:"",updatedAt:null}),G=ref(null),V=ref(0),ge=ref(!1),ke=ref(0),O=ref(Date.now());let Y=null,E=null;const Q=computed(()=>{if(!ke.value)return"下次强刷：等待可刷账号";if(ge.value)return"正在强刷…";const t=Number(V.value)||0;if(!t)return"下次强刷：未排程";const e=Math.max(0,t-O.value);if(e<=0)return"正在强刷…";const n=Math.ceil(e/1e3),i=Math.floor(n/60),r=n%60;return`下次强刷 ${i}:${String(r).padStart(2,"0")}`});async function h(){if(typeof window.api?.getSxjkMh5ForceRefreshSchedule=="function")try{const t=await window.api.getSxjkMh5ForceRefreshSchedule();if(t?.ok===!1)return;V.value=Number(t?.nextAt)||0,ge.value=t?.running===!0,ke.value=Number(t?.accountCount)||0}catch{}}function R(){M(),O.value=Date.now(),h(),Y=setInterval(()=>{O.value=Date.now();const t=Number(V.value)||0;(ge.value||t>0&&t-O.value<=0)&&h()},1e3),E=setInterval(()=>{h()},5e3)}function M(){Y!=null&&(clearInterval(Y),Y=null),E!=null&&(clearInterval(E),E=null)}const keywordInput=ref(""),q=ref(""),Z=ref(""),Ce=ref(""),Kt=[{label:"全部状态",value:""},{label:"已登录",value:"logged_in"},{label:"过期",value:"expired"},{label:"未登录",value:"not_logged_in"}],he=computed(()=>{const t=C.value||[],e=String(q.value||"").trim().toLowerCase(),n=String(Ce.value||"").trim();return t.filter(i=>{if(e){const r=String(i.phone||"").toLowerCase(),c=String(i.remark||"").toLowerCase(),S=String(i.goofishNickname||"").toLowerCase();if(!r.includes(e)&&!c.includes(e)&&!S.includes(e))return!1}if(n){const r=vt(i);if(n==="logged_in"&&r!=="已登录"||n==="expired"&&r!=="过期"||n==="not_logged_in"&&r!=="未登录")return!1}return!0})}),we=computed(()=>{let t=0,e=0,n=0;for(const i of C.value||[]){const r=vt(i);r==="已登录"?t+=1:r==="过期"?e+=1:n+=1}return{loggedIn:t,expired:e,notLoggedIn:n,total:t+e+n}}),ce=ref(1),Ee=ref(15),b=computed(()=>he.value.length),y=computed(()=>Math.max(1,Math.ceil((b.value||0)/(Ee.value||15)))),P=computed(()=>{const t=Ee.value||15,n=((ce.value||1)-1)*t;return he.value.slice(n,n+t)});function ie(){ce.value=1}watch([b,y],()=>{ce.value>y.value&&(ce.value=y.value)});function Se(){q.value=keywordInput.value,Ce.value=Z.value,ce.value=1,ee.value=[]}function xt(){keywordInput.value="",q.value="",Z.value="",Ce.value="",ce.value=1,ee.value=[]}const ee=ref([]),ot=ref(!1);watch([ce,Ee],()=>{ee.value=[]});function Ei(t,e){const n=String(t),i=new Set((ee.value||[]).map(String));e?i.add(n):i.delete(n),ee.value=Array.from(i)}const Ii=computed(()=>{const t=P.value||[];if(!t.length)return!1;const e=new Set((ee.value||[]).map(String));return t.every(n=>e.has(String(n.id)))}),Ri=computed(()=>{const t=P.value||[];if(!t.length)return!1;const e=new Set((ee.value||[]).map(String)),n=t.filter(i=>e.has(String(i.id))).length;return n>0&&n<t.length});function Mi(t){const e=P.value||[],n=new Set((ee.value||[]).map(String));if(t)for(const i of e)n.add(String(i.id));else for(const i of e)n.delete(String(i.id));ee.value=Array.from(n)}const j=ref("table"),Ie=ref(0),xe=ref(!1),_e=ref("");function Bi(){return Ie.value>0||xe.value}watch(j,t=>{if(!(t!=="table"&&t!=="card")){t!=="card"&&(ee.value=[]);try{localStorage.setItem(vi,t)}catch{}}});function _t(t){const e=String(t?.name||"").trim();if(e&&e!=="未命名账号")return e;const n=String(t?.goofishNickname||"").trim();if(n)return n;const i=Ye(t?.phone);if(i&&i!=="—")return i;const r=String(t?.remark||"").trim();if(r)return r;const c=String(t?.id||"").trim();return c?c.slice(0,8):"账号"}function Li(t){const e=An(t);if(!e)return"";const n=Ye(t?.phone);return n&&n!=="-"&&n!=="—"?n:e}function Ni(t){const e=String(t?.name||"").trim(),n=e&&e!=="未命名账号",i=Li(t);return n&&i?`${e} (${i})`:n?e:i||e||"—"}function An(t){return String(t?.phone||"").replace(/\D/g,"")}function Ke(t){return resolveAccountAvatar(t)}function Ht(t){const e=String(t?.goofishNickname||"").trim();if(e)return e.slice(0,1);const n=String(t?.phone||"").replace(/\D/g,"");return n?n.slice(-1):"?"}function $i(t){return!Ke(t)}const Te=ref(new Set),Oe=ref(new Set);function Oi(t){const e=String(t||"").trim();if(!e)return;console.warn("[头像调试] 图片加载失败",{accountId:e});const n=new Set(Oe.value);n.delete(e),Oe.value=n,!Te.value.has(e)&&(Te.value=new Set([...Te.value,e]))}function Cn(t,e,n){const i=normalizeAvatarUrl(e?.goofishAvatar),r=Ke(n);console.log("[头像调试] 获取结果",{accountId:t,ok:e?.ok,avatarSource:e?.avatarSource,apiAvatar:e?.goofishAvatar||"",normalizedUrl:i,rowUrlAfterRefresh:r,debug:e?.debug})}function Tn(t){const e=t?.debug;if(!e||typeof e!="object")return"";const n=t?.avatarSource||e.avatarSource||"unknown",i=e.hasUnbOut??e.hasUnbIn,c=(Array.isArray(e.steps)?e.steps.find(N=>N&&N.step==="user.page.nav"):null)?.ok,S=[`来源:${n}`];return i!=null&&S.push(`unb:${i?"有":"无"}`),c!=null&&S.push(`nav:${c?"ok":"fail"}`),e.avatarFinal&&S.push(`url:${String(e.avatarFinal).slice(0,48)}…`),S.join(" ")}function Pi(t){const e=String(t||"").trim();if(e){if(Te.value.has(e)){const n=new Set(Te.value);n.delete(e),Te.value=n}Oe.value.has(e)||(Oe.value=new Set([...Oe.value,e]))}}function Xt(t){const e=String(t?.id||"").trim();return!!($i(t)||e&&Te.value.has(e))}const He=ref(null);async function Di(t,e={}){if(typeof window.api?.refreshAccountGoofishProfile!="function"){o.error("当前版本不支持获取头像");return}const n=String(t?.id||"").trim();if(!n||He.value===n)return;const i=e.debug===!0;He.value=n;try{const r=await window.api.refreshAccountGoofishProfile({accountId:n,debug:i});if(Cn(n,r,t),!r?.ok){const K=Tn(r);o.warning(String(r?.msg||r?.error||"未能获取头像").slice(0,120)+(K?`（${K}）`:""));return}await H();const c=C.value.find(K=>K.id===n)||t;Cn(n,r,c);const S=normalizeAvatarUrl(r.goofishAvatar);if(n&&S){const K=new Set(Te.value);K.delete(n),Te.value=K;const le=new Set(Oe.value);le.delete(n),Oe.value=le}const N=Tn(r);S?o.success(i&&N?`头像已更新（${N}）`:"头像已更新"):o.warning(String(r?.msg||"接口未返回可用头像，请先一键续期或在「工作台」完成登录").slice(0,120)+(N?`（${N}）`:""))}catch(r){console.error("[头像调试] 异常",r),o.error(String(r?.message||r))}finally{He.value===n&&(He.value=null)}}function Fi(t,e){!Xt(t)&&!(e&&e.altKey)||Di(t,{debug:!!(e&&e.altKey)})}async function de(){j.value==="tab"&&(Ie.value++,await Mt(),await nextTick())}function fe(){j.value==="tab"&&(Ie.value<=0||(Ie.value--,!(Ie.value>0||xe.value)&&Bt()))}async function zi(){if(j.value==="tab"){xe.value=!0,await Mt();try{await window.api?.setWorkbenchEmbedOverlayLock?.(!0)}catch{}await nextTick()}}async function Gi(){xe.value=!1;try{await window.api?.setWorkbenchEmbedOverlayLock?.(!1)}catch{}j.value==="tab"&&(Ie.value>0||await Bt())}async function Vi(t){if(j.value==="tab"){if(t){xe.value||(xe.value=!0,await Mt(),await nextTick());return}Ln.value||(xe.value=!1,!(Ie.value>0)&&await Bt())}}function Wt(t){return()=>{fe()}}function Ui(t,e){const n=String(t||"").trim(),i=String(e||"").trim();if(!n||!i)return;const r=C.value.findIndex(c=>String(c?.id||"").trim()===n);r<0||(C.value[r]={...C.value[r],goofishPageOpenedAt:i})}const En=ref(null),ji=ref(null);useGsapTableBodyRows(En,()=>[P.value,ce.value,Ee.value,v.value,j.value],{skipWhen:()=>v.value||j.value!=="table"});const Re=ref(!1),At=ref(!1),Me=ref({}),Ki=computed(()=>`${_e.value}|${JSON.stringify(Me.value)}`),Pe=ref(null),ye=ref({name:"",phone:"",remark:""}),Xe=ref(!1),De=ref(!1),se=ref({name:"",phone:"",remark:"",cookie:""}),st=ref(!1),lt=ref(""),me=ref([]),In=ref(0),ne=ref(!1),We=ref(!1),W=ref({running:0,done:0,total:0,ok:0,fail:0});function rt(){In.value+=1,me.value=[...me.value]}const Yt=computed(()=>{const t=Bn(se.value.cookie);return t?/(?:^|;\s*)_m_h5_tk=/i.test(t)?Zo(t).accountLoggedIn?{show:!0,line:"已识别为闲鱼账号登录状态",detail:"保存后将打开闲鱼窗口并写入登录信息，关闭窗口后即可使用"}:{show:!0,line:"未识别到账号登录信息",detail:"请确认浏览器里已登录闲鱼后再复制；保存后仍会打开窗口供您确认"}:{show:!0,line:"内容不完整，可能无法登录",detail:"请从已登录闲鱼的浏览器，复制开发者工具里整段 Cookie"}:{show:!1,line:"",detail:""}}),Hi=computed(()=>Pe.value?"编辑账号":"添加账号"),Xi=computed(()=>Pe.value?"保存":"添加");let qt=null,Jt=null,Qt=null,Zt=null,en=null,tn=null,nn=null;function Ye(t){return maskPhone(String(t||"").trim(),g.value)}function Rn(t){return!t||/^\d*$/.test(String(t))}function Mn(t){return String(t||"").replace(/\D/g,"")}function Bn(t){let e=String(t||"").trim();if(!e)return"";if(/^cookie\s*:/i.test(e)&&(e=e.replace(/^cookie\s*:/i,"").trim()),/\r?\n/.test(e)&&!/;/.test(e)){const n=e.split(/\r?\n/).map(r=>r.trim()).filter(Boolean),i=[];for(const r of n){if(/\t/.test(r)){const c=r.indexOf("	"),S=r.slice(0,c).trim(),N=r.slice(c+1).trim();S&&i.push(`${S}=${N}`);continue}r.includes("=")&&i.push(r)}if(i.length)return i.join("; ")}return e.replace(/\r?\n+/g," ").replace(/\s*;\s*/g,"; ").replace(/[ \t]+/g," ").trim()}async function Wi(){g.value=await getEnablePrivacyMask()}async function Yi(){U.value={accountId:null,phone:"",remark:"",goofishNickname:"",updatedAt:null}}async function qi(){G.value=null}const Ln=ref(!1),Be=ref(!1),ae=ref({title:"正在检测登录状态",subtitle:"",total:0,done:0}),Ji=computed(()=>Be.value||A.value),ut=computed(()=>{const t=Number(ae.value.total)||0,e=Number(ae.value.done)||0;return t<=0?0:Math.min(100,Math.round(e/t*100))}),Qi=computed(()=>{const t=Number(ae.value.total)||0,e=Number(ae.value.done)||0;return t<=0?"":`${Math.min(e,t)} / ${t}`});function Zi(t={}){ae.value={title:String(t.title||"正在检测登录状态"),subtitle:String(t.subtitle||""),total:Math.max(0,Number(t.total)||0),done:Math.max(0,Number(t.done)||0)}}const Le=ref(new Set),an=new Map;function ct(t){const e=String(t||"").trim();if(!e)return;const n=an.get(e);if(n&&(clearTimeout(n),an.delete(e)),!Le.value.has(e))return;const i=new Set(Le.value);i.delete(e),Le.value=i}function ea(t){const e=String(t||"").trim();if(!e)return;ct(e);const n=new Set(Le.value);n.add(e),Le.value=n,an.set(e,setTimeout(()=>{ct(e)},pl))}function ta(){for(const t of[...Le.value])ct(t)}function Ct(t){const e=String(t?.id||"").trim();return e&&Le.value.has(e)}const qe=ref(new Set);function Nn(t){const e=String(t?.id||"").trim();return e&&qe.value.has(e)}const Je=ref(new Set),dt=ref(!1);function Tt(t){const e=String(t?.id||"").trim();return e&&Je.value.has(e)}async function $n(t){const e=String(t?.id||"").trim();if(!e||Je.value.has(e)||!It(t))return;const n=new Set(Je.value);n.add(e),Je.value=n;try{const i=await Jo(t);i?.ok&&!i?.risk?o.success("已解除风控"):i?.risk&&o.info("仍在风控中，请耐心等待，将自动解除风控"),await H()}catch{await H()}finally{const i=new Set(Je.value);i.delete(e),Je.value=i}}async function na(){if(!dt.value){dt.value=!0;try{await H();const t=await Qo({force:!1});if(!t?.ok){o.error(String(t?.error||"风控检测失败"));return}const e=Number(t?.probed)||0,n=Number(t?.riskHits)||0,i=Number(t?.skippedCooldown)||0;e>0&&n===0?o.success("检测完成，未发现风控"):(n>0||i>0)&&o.info("仍在风控中，请耐心等待，将自动解除风控"),await H()}catch(t){o.error(String(t?.message||t||"风控检测失败")),await H()}finally{dt.value=!1}}}async function ia(t){const e=String(t?.id||"").trim();if(!e||qe.value.has(e))return;if(Be.value||A.value){o.info("正在批量检测，请稍后再刷新");return}const n=_t(t),i=new Set(qe.value);i.add(e),qe.value=i;const r=o.loading(`正在刷新登录凭证：${n}`,{duration:0});try{if(typeof window.api?.sxjkRefreshAccountMh5Token!="function"){o.warning("当前版本不支持刷新登录凭证");return}const c=await window.api.sxjkRefreshAccountMh5Token({accountId:e});c?.ok===!0&&!!String(c?.cookie||"").trim()?(await syncAccountsWithMain({force:!0,clientIds:[e]}),o.success(`登录凭证已刷新：${n}`)):o.warning(sa(c?.msg||c?.error||c?.refresh?.reason||"刷新失败，请重新登录")),await H()}catch(c){o.error(String(c?.msg||c?.message||c||"刷新失败").slice(0,160))}finally{r.destroy();const c=new Set(qe.value);c.delete(e),qe.value=c}}function On(t,e){const n=String(t||"").trim();if(String(e||"").trim()==="mh5_refresh_failed"||/mh5_refresh_failed_but_unb/i.test(n))return"本机凭证未就绪，请点「检测过期」同步服务端 Cookie，或重新登录";if(!n||n==="无本地凭证")return"本机无登录凭证，请点「工作台」或「消息」完成登录";if(/签名令牌刷新失败|签名令牌未换新|签名未刷新/i.test(n))return"登录凭证未更新，请重新登录闲鱼账号";if(/FAIL_SYS_SESSION_EXPIRED|Session过期|SESSION_EXPIRED/i.test(n))return"登录已掉线，请点「工作台」或「消息」重新登录";if(/FAIL_SYS_TOKEN|TOKEN_EMPTY|TOKEN_EXPIRED|_m_h5_tk/i.test(n))return"登录凭证过期，请点「检测过期」同步或重新登录";if(/不再重复弹窗|已停止重复弹窗|已试过滑块/i.test(n))return n;if(/已打开闲鱼搜索|已打开安全验证|拖完滑块|稍等后关闭|再重试监听/i.test(n))return"";if(/自动重试.*实时已连|消息页.*关窗/i.test(n))return n;if(/USER_VALIDATE|滑块|人机|验证|RGV587|挤爆|安全验证/i.test(n))return"接口风控，请完成验证后重试";if(/NETWORK|ECONNREFUSED|ENOTFOUND|timeout|超时|连接/i.test(n))return"网络异常，请稍后重试";const r=n.split("::").pop();return r&&r.length>0&&r.length<48&&!/^FAIL_SYS_/i.test(r.trim())?r.trim():"校验未通过，请点「工作台」完成登录或稍后重试"}function Qe(t){if(t==null||t==="")return"—";try{return new Date(t).toLocaleString()}catch{return String(t)}}const ft=ref(null),Fe=ref("");function Pn(t){t?.id&&(ft.value=t.id,Fe.value=String(t.remark??""))}function ze(){ft.value=null,Fe.value=""}async function Et(t){if(!t?.id||ft.value!==t.id)return;const e=String(Fe.value||"").trim().slice(0,200),n=String(t.remark||"").trim();if(e===n){ze();return}if(typeof window.api?.updateAccount!="function"){o.error("当前版本不支持修改备注"),ze();return}try{const i=await window.api.updateAccount({id:t.id,remark:e});if(i?.ok){const r=C.value.findIndex(c=>c.id===t.id);r>=0&&(C.value[r]={...C.value[r],remark:e,updatedAt:i.account?.updatedAt??C.value[r].updatedAt}),o.success("备注已保存"),ze()}else o.error(String(i?.error||i?.message||"保存失败"))}catch(i){o.error(String(i?.message||i))}}async function Dn(){try{if(typeof window.api?.sxjkLocalStateSet!="function")return;await window.api.sxjkLocalStateSet({key:kl,value:String(Date.now())})}catch(t){console.warn("[Accounts] 写入本机续期时间失败",t?.message||t)}}async function aa(t,e={}){const n=e.silent===!0;if(Be.value||A.value)return;if(typeof window.api?.openXianyuGoofishInSession!="function"){n||o.error("当前版本不支持检测过期");return}n?A.value=!0:Be.value=!0;const i=Array.isArray(t)?t.length:0;Zi({title:"正在检测登录状态",subtitle:i?`共 ${i} 个账号，后台校验中`:"",total:i,done:0}),await zi(),await Mt();const r=[];try{let c=0;const S=await Promise.all(t.map(async I=>{const ve=String(I?.id||"").trim(),Ae=_t(I);if(!ve)return c+=1,ae.value={...ae.value,done:c},{row:I,label:Ae,ok:!1,outcome:"missing_id",errorFlat:"缺少账号 ID",sessionVerified:!1,nickname:"",avatar:""};try{ae.value={...ae.value,subtitle:`正在后台校验：${Ae}`};const ue=await window.api.openXianyuGoofishInSession({url:"https://www.goofish.com/",accountId:ve,autoCloseMs:gl,preferExistingSession:!0,waitForClose:!0,silentBackground:!0,taskWindow:!0});c+=1,ae.value={...ae.value,subtitle:`已完成 ${Math.min(c,i)} / ${i}`,done:c};const tt=ue?.sessionVerified===!0;return{row:I,label:Ae,ok:tt,outcome:tt?"ok":ue?.cookiePersisted?"nav_soft":"mtop_fail",errorFlat:tt?"":String(ue?.msg||ue?.error||"登录无效").trim(),sessionVerified:tt,nickname:String(ue?.goofishNickname||"").trim(),avatar:String(ue?.goofishAvatar||"").trim()}}catch(ue){return c+=1,ae.value={...ae.value,done:c},{row:I,label:Ae,ok:!1,outcome:"error",errorFlat:String(ue?.message||ue||"打开失败").trim(),sessionVerified:!1,nickname:"",avatar:""}}}));for(const I of S){const ve=I.row||{},Ae=I.label||_t(ve),ue=String(I.nickname||"").trim()||String(ve.goofishNickname||"").trim(),tt=normalizeAvatarUrl(I.avatar)||resolveAccountAvatar(ve),cn={label:Ae,nickname:ue,avatar:tt,avatarFallback:ue?ue.slice(0,1):Ht(ve),mtopRawJson:null,errorFlat:I.errorFlat??"",outcome:I.outcome};I.ok?r.push({...cn,ok:!0,hintDisplay:"闲鱼登录正常"}):I.outcome==="no_cookie"||I.outcome==="mh5_refresh_failed"?r.push({...cn,ok:!1,hintDisplay:On(I.errorFlat||"云端无 Cookie",I.outcome)}):r.push({...cn,ok:!1,hintDisplay:On(I.errorFlat||"请求异常",I.outcome)})}const N=r.filter(I=>I.ok).length,K=r.length-N,le=r.map((I,ve)=>({__key:String(ve),label:I.label,nickname:I.nickname||"",avatar:I.avatar||"",avatarFallback:I.avatarFallback||"?",ok:I.ok,outcome:I.outcome,hintDisplay:I.hintDisplay||"—"})),ht=[{title:"账号",key:"account",width:200,render(I){const ve=String(I.nickname||I.label||"账号").trim(),Ae=I.nickname&&I.label&&I.nickname!==I.label?String(I.label):"";return D("div",{class:"flex items-center gap-2 min-w-0 py-0.5"},[D(NAvatar,{size:32,round:!0,src:I.avatar||void 0,imgProps:{referrerPolicy:"no-referrer"}},{default:()=>I.avatar?null:D("span",{class:"text-xs"},I.avatarFallback||"?")}),D("div",{class:"min-w-0 flex flex-col leading-tight"},[D("span",{class:"truncate text-[var(--n-text-color)]",title:ve},ve),Ae?D("span",{class:"truncate text-[11px] text-[var(--n-text-color-3)]",title:Ae},Ae):null])])}},{title:"状态",key:"ok",width:80,align:"center",render(I){return D(NTag,{type:I.ok?"success":"default",size:"small",bordered:!1},{default:()=>I.ok?"已登录":I.outcome==="mtop_fail"?"过期":"未登录"})}},{title:"说明",key:"hintDisplay",render(I){return D("div",{class:"whitespace-normal break-words text-[var(--n-text-color-2)] leading-snug py-0.5"},String(I.hintDisplay||"—"))}}];n||(await de(),u.info({title:"一键检测过期已结束",style:"width: min(96vw, 640px); max-width: 96vw;",content:()=>D("div",{class:"text-sm leading-relaxed w-full min-w-0"},[D("p",{class:"m-0 mb-3 text-[var(--n-text-color-2)]"},`共 ${r.length} 个账号，已登录 ${N} 个，未登录 ${K} 个。`),D("div",{class:"rounded-md border border-[var(--n-border-color)] overflow-hidden"},[D(NDataTable,{size:"small",bordered:!1,striped:!0,rowKey:I=>I.__key,columns:ht,data:le,maxHeight:Math.min(480,typeof window<"u"?Math.round(window.innerHeight*.55):480)})])]),positiveText:"知道了",onAfterLeave:Wt()})),await H();try{window.dispatchEvent(new CustomEvent(SESSION_CHECKED_FLAG))}catch{}await Dn()}catch(c){console.error(c),n?console.warn("[Accounts] 进页检测过期失败",c?.message||c):o.error(String(c?.message||c)),n&&await Dn()}finally{n?A.value=!1:Be.value=!1,Yn(),await Gi()}}function oa(){(async()=>{await H();const t=Array.isArray(he.value)?he.value:[];if(t.length===0){o.info(Ce.value||String(q.value||"").trim()?"当前筛选下没有账号":"暂无账号，请先添加账号");return}aa(t)})()}function sa(t){const e=String(t).trim();return/FAIL_SYS_SESSION_EXPIRED|Session过期|SESSION_EXPIRED|服务端过期|纯 HTTP 续期无法恢复/i.test(e)?"登录已在服务端过期，请点「工作台」完成登录":/暂无登录态|嵌入页分区/i.test(e)?"当前无登录信息，请先登录":e?e.length>120?`${e.slice(0,117)}…`:e:"续期失败"}async function H(){ze(),v.value=!0;try{const t=await window.api.listAccounts();t?.ok?(C.value=Array.isArray(t.items)?t.items:[],seedRiskCacheFromAccounts(C.value)):(C.value=[],t?.error&&o.warning(typeof t.error=="string"?t.error:"加载账号列表失败")),await Yi()}catch(t){console.error(t),C.value=[]}finally{v.value=!1}}async function la(t,e={}){const n=String(t||"").trim();if(!n){await H();return}e.rebindEmbed===!0&&(et.value=n),await H(),!(e.rebindEmbed!==!0||xe.value)&&j.value==="tab"&&await un(n)}async function ra(){await de(),Pe.value=null,ye.value={name:`账号${(C.value?.length||0)+1}`,phone:"",remark:""},Re.value=!0}async function ua(){await de(),se.value={name:`账号${(C.value?.length||0)+1}`,phone:"",remark:"",cookie:""},Xe.value=!0}async function ca(){await de(),lt.value="",me.value=[],We.value=!1,W.value={running:0,done:0,total:0,ok:0,fail:0},st.value=!0}function Fn(){const{rows:t}=ts(lt.value,{nameOffset:C.value?.length||0});if(me.value=t.map(n=>({...n,status:n.ok?"待添加":"无效",statusTone:n.ok?"default":"error"})),!t.length){o.warning("没有可解析的内容");return}const e=t.filter(n=>n.ok).length;o.info(`已解析 ${t.length} 行，其中有效 ${e} 行`)}const da=[{title:"名称",key:"name",ellipsis:{tooltip:!0},width:100},{title:"手机号",key:"phone",width:110,render:t=>t.phone||"—"},{title:"备注",key:"remark",ellipsis:{tooltip:!0},width:90,render:t=>t.remark||"—"},{title:"Cookie",key:"cookie",ellipsis:{tooltip:!0},render:t=>t.ok?`已识别（${String(t.cookie||"").length} 字）`:t.error||"无效"},{title:"状态",key:"status",width:100,render:t=>D(NTag,{size:"small",type:t.statusTone==="error"?"error":t.statusTone==="success"?"success":t.statusTone==="warning"?"warning":"default",bordered:!1},{default:()=>t.status||"—"})}];function fa(){We.value=!0,o.info("已请求停止：不再打开新窗口，已打开的请自行关闭")}async function ma(){if(ne.value)return;if(typeof window.api?.saveAccount!="function"){o.error("当前版本不支持添加账号");return}if(typeof window.api?.openXianyuGoofishInSession!="function"){o.error("当前版本不支持打开闲鱼窗口");return}me.value.length||Fn();const t=me.value.filter(n=>n.ok);if(!t.length){o.warning("没有有效行，请先粘贴并解析");return}ne.value=!0,We.value=!1,W.value={running:0,done:0,total:t.length,ok:0,fail:0};const e=j.value==="tab";e&&await de();try{await ns(t,Dt,async c=>{c.status="进行中",c.statusTone="warning",rt();try{const S={name:c.name,remark:c.remark||""};c.phone&&(S.phone=c.phone);const N=await window.api.saveAccount(S);if(!N?.ok||!N?.account?.id){c.status="建号失败",c.statusTone="error",W.value={...W.value,fail:W.value.fail+1},rt();return}if(isSxjkCloudMode())try{await upsertPcAccount(sanitizeAccountInput(N.account),{custom:{silentError:!0}})}catch(ht){console.warn("[Accounts] 批量云端账号同步",ht)}const K=String(N.account.id);c.status="注入中…",c.statusTone="warning",rt();const le=await window.api.openXianyuGoofishInSession({url:"https://www.goofish.com/",accountId:K,cookieHeader:c.cookie,waitForClose:!0,preferExistingSession:!1,autoCloseMs:pi});le?.profileSynced||le?.cookiePersisted||le?.partitionOnly||le?.ok?(c.status="已完成",c.statusTone="success",W.value={...W.value,ok:W.value.ok+1}):(c.status=String(le?.msg||"开窗失败").slice(0,40),c.statusTone="error",W.value={...W.value,fail:W.value.fail+1}),rt()}catch(S){c.status=String(S?.message||S).slice(0,40),c.statusTone="error",W.value={...W.value,fail:W.value.fail+1},rt()}},{stopped:()=>We.value,onProgress:({running:c,done:S,total:N})=>{W.value={...W.value,running:c,done:S,total:N}}}),await H();const{ok:n,fail:i,total:r}=W.value;We.value?o.warning(`已停止。完成 ${n} · 失败 ${i} · 合计处理 ${n+i}/${r}`):o.success(`批量完成：成功 ${n} · 失败 ${i}`)}finally{e&&fe(),ne.value=!1}}async function va(t){const e=String(t?.id||"").trim();e&&(await de(),Pe.value=e,ye.value={name:String(t?.name||"").trim(),phone:An(t),remark:String(t?.remark||"").trim()},Re.value=!0)}watch(Re,t=>{t||(Pe.value=null,fe(),At.value=!1)}),watch(Xe,t=>{t||(fe(),De.value=!1)}),watch(st,t=>{t||(ne.value&&(We.value=!0),fe())});async function pa(){const t=String(ye.value.name||"").trim();if(!t){o.warning("请填写名称");return}const e=Mn(ye.value.phone);if(e&&!/^1\d{10}$/.test(e)){o.warning("手机号须为 11 位数字");return}const n=String(ye.value.remark||"").trim().slice(0,200),i=String(Pe.value||"").trim();At.value=!0;try{if(i){if(typeof window.api?.updateAccount!="function"){o.error("当前版本不支持编辑账号");return}const N=await window.api.updateAccount({id:i,name:t,phone:e,remark:n});if(!N?.ok){o.warning(String(N?.error||"保存失败"));return}if(isSxjkCloudMode()&&N.account)try{await upsertPcAccount(sanitizeAccountInput(N.account),{custom:{silentError:!0}})}catch(K){console.warn("[Accounts] 云端账号同步",K)}Re.value=!1,await H(),o.success("账号信息已保存");return}const r={name:t,remark:n};e&&(r.phone=e);const c=await window.api.saveAccount(r);if(!c?.ok||!c?.account?.id){o.warning(c?.error==="invalid_phone"?"手机号须为 11 位数字":String(c?.error||"添加失败"));return}if(isSxjkCloudMode())try{await upsertPcAccount(sanitizeAccountInput(c.account),{custom:{silentError:!0}})}catch(N){console.warn("[Accounts] 云端账号同步",N)}const S=String(c.account.id);Re.value=!1,await H(),j.value==="tab"?(et.value=S,await nextTick(),await un(S),o.success("已添加，请在下方嵌入页完成登录")):o.success("已添加，请点「工作台」「消息」或「进入闲鱼」完成登录")}catch(r){console.error(r),o.error(String(r?.message||r))}finally{At.value=!1}}async function ga(){const t=String(se.value.name||"").trim();if(!t){o.warning("请填写名称");return}const e=Mn(se.value.phone);if(e&&!/^1\d{10}$/.test(e)){o.warning("手机号须为 11 位数字");return}const n=String(se.value.remark||"").trim().slice(0,200),i=Bn(se.value.cookie);if(!i){o.warning("请粘贴登录信息");return}if(!/(?:^|;\s*)_m_h5_tk=/i.test(i)){o.warning("粘贴的内容不完整，请从已登录闲鱼的浏览器重新复制");return}if(typeof window.api?.saveAccount!="function"){o.error("当前版本不支持添加账号");return}if(typeof window.api?.openXianyuGoofishInSession!="function"){o.error("当前版本不支持打开闲鱼窗口");return}De.value=!0;const r=j.value==="tab";r&&await de();try{const c={name:t,remark:n};e&&(c.phone=e);const S=await window.api.saveAccount(c);if(!S?.ok||!S?.account?.id){o.warning(S?.error==="invalid_phone"?"手机号须为 11 位数字":String(S?.error||"添加失败"));return}if(isSxjkCloudMode())try{await upsertPcAccount(sanitizeAccountInput(S.account),{custom:{silentError:!0}})}catch(le){console.warn("[Accounts] 云端账号同步",le)}const N=String(S.account.id);Xe.value=!1,await H(),o.info("已打开闲鱼窗口，约 3 秒后自动关闭并保存登录信息");const K=await window.api.openXianyuGoofishInSession({url:"https://www.goofish.com/",accountId:N,cookieHeader:i,waitForClose:!0,preferExistingSession:!1,autoCloseMs:pi});await H(),K?.profileSynced?o.success("账号已添加，登录信息已保存"):K?.cookiePersisted||K?.partitionOnly||K?.ok?o.success("账号已添加，登录凭证已保存（昵称可稍后点「检测过期」刷新）"):o.warning(String(K?.msg||"打开窗口失败").slice(0,240))}catch(c){console.error(c),o.error(String(c?.message||c))}finally{r&&fe(),De.value=!1}}async function on(t){const e=String(t?.id||"").trim(),n=String(t?.name||t?.phone||"").trim();if(e){if(Le.value.has(e)&&ct(e),j.value==="tab"){et.value=e,await un(e),o.info(`请在下方鱼小铺内重新登录${n?`（${n}）`:""}，点「快速进入」进入工作台`);return}if(typeof window.api?.openXianyuGoofishInSession!="function"){o.error("当前版本不支持重新登录");return}ea(e);try{o.info("已打开闲鱼窗口，登录完成后关闭窗口，将自动更新账号信息");const i=await window.api.openXianyuGoofishInSession({url:"https://www.goofish.com/",accountId:e,waitForClose:!0});await H(),i?.profileSynced?o.success("登录信息已更新"):i?.ok?i?.ok&&o.info("窗口已关闭；若未登录成功，请重试"):o.warning(String(i?.msg||"打开失败").slice(0,240))}catch(i){console.error(i),o.error(String(i?.message||i))}finally{ct(e)}}}async function mt(t,e,n={}){if(typeof window.api?.openXianyuGoofishInSession!="function"){o.error("当前版本不支持打开该页面");return}const i=String(t?.id||"").trim();if(!i)return;const r=String(n.label||"页面").trim()||"页面";n.navKey&&Pt(i,n.navKey);const c=j.value==="tab";c&&await de();try{const S=await window.api.openXianyuGoofishInSession({url:e,accountId:i,preferExistingSession:!0});if(!S?.ok){o.warning(S?.msg||"打开失败");return}o.success(`已打开${r}，登录后关闭窗口即可保存`),await H()}catch(S){console.error(S),o.error(String(S?.message||S))}finally{c&&fe()}}async function zn(t){if(typeof window.api?.openXianyuGoofishInSession!="function"){o.error("当前版本不支持进入我的闲鱼");return}await mt(t,"https://www.goofish.com/",{label:"闲鱼"})}async function sn(t,e={}){const n=String(t?.id||"").trim();if(!n)return!1;try{await syncAccountWithMain(n)}catch(r){return e.silent||o.warning(String(r?.msg||r?.message||r||"云端删除失败")),!1}const i=await window.api.deleteAccount({id:n});return i?.ok?(e.silent||(o.success("已删除"),await H()),!0):(e.silent||o.warning(i?.error||"删除失败"),!1)}function ka(t){Gn(t)}async function Gn(t){await f.ensureBootstrapped();const e=String(t.id||"").trim(),n=x.value.filter(i=>String(i.miaopai_account_id||"").trim()===e);if(n.length>0){await de(),_.value={row:t,linked:n};return}await de(),u.warning({title:"删除账号",content:`确定删除手机号「${Ye(t.phone)||t.name||t.id}」的本地记录？已保存的登录凭证将一并删除。`,positiveText:"删除",negativeText:"取消",onAfterLeave:Wt(),onPositiveClick:async()=>{try{return await sn(t)}catch(i){return o.error(String(i?.message||i)),!1}}})}async function ha(){const t=[...ee.value||[]].map(String).filter(Boolean);if(!t.length){o.info("请先勾选要删除的账号");return}if(ot.value)return;await f.ensureBootstrapped();const e=[];let n=0;for(const r of t){const c=(C.value||[]).find(N=>String(N.id)===r);if(!c)continue;x.value.filter(N=>String(N.miaopai_account_id||"").trim()===String(c.id)).length>0?n+=1:e.push(c)}if(!e.length){o.warning("所选账号均绑定了秒拍任务，请用卡片「管理」单独删除");return}let i=`确定删除选中的 ${e.length} 个账号？已保存的登录凭证将一并删除。`;n>0&&(i+=`

另有 ${n} 个账号绑定了秒拍任务，将跳过不删。`),await de(),u.warning({title:"删除账号",content:i,positiveText:"删除",negativeText:"取消",onAfterLeave:Wt(),onPositiveClick:async()=>{ot.value=!0;try{const r=e.map(K=>String(K?.id||"").trim()).filter(Boolean);if(!r.length)return o.warning("没有可删除的账号"),!1;if(isSxjkCloudMode())try{await syncAccountsByIds(r)}catch(K){return o.warning(String(K?.msg||K?.message||K||"云端删除失败")),!1}if(typeof window.api?.deleteAccounts!="function")return o.error("当前环境无法批量删除账号"),!1;const c=await window.api.deleteAccounts({ids:r}),S=Array.isArray(c?.deleted)?c.deleted.length:0,N=Array.isArray(c?.failed)?c.failed.length:0;return ee.value=[],S>0?(o.success(N>0?`已删除 ${S} 个账号，${N} 个失败`:`已删除 ${S} 个账号`),await H(),!0):(o.warning(c?.error||"删除失败"),!1)}catch(r){return o.error(String(r?.message||r)),!1}finally{ot.value=!1}}})}function ya(){w.value||(_.value=null)}async function ba(){const t=_.value;if(!t)return;const{row:e,linked:n}=t,i=String(e.id||"").trim();w.value=!0;try{const r=x.value.map(S=>String(S.miaopai_account_id||"").trim()===i?{...S,miaopai_account_id:""}:S);if(!await f.saveTasksAndReschedule(r))return;await sn(e)&&(_.value=null)}catch(r){o.error(String(r?.message||r))}finally{w.value=!1}}async function wa(){const t=_.value;if(!t)return;const{row:e,linked:n}=t;w.value=!0;try{for(const i of n)await f.removeTask(i.id);await sn(e)&&(_.value=null)}catch(i){o.error(String(i?.message||i))}finally{w.value=!1}}const Vn=computed({get:()=>_.value!=null,set:t=>{!t&&!w.value&&(_.value=null)}}),Un=ref(!1),Sa=ref(""),jn=ref(""),xa=ref(""),_a=ref(""),Aa=ref(""),Ca=ref(0);async function Ta(t){String(t||"").trim()}async function yl(t,e={}){if(e.skipPrepare||await de(),typeof window.api?.getXianyuMtopCookieForTask!="function"){o.error("当前版本不支持查看 Cookie"),fe();return}try{const n=await window.api.getXianyuMtopCookieForTask({mode:"account",accountId:t.id});if(!n?.ok){o.warning(String(n?.msg||"").trim()||"暂未从嵌入页读到可用登录凭证，请先在嵌入页登录"),fe();return}Sa.value=`Cookie · ${Ye(t.phone)||t.id.slice(0,8)+"…"}`,jn.value=String(n.cookie||""),xa.value="",_a.value="",Aa.value=String(n.source||"partition"),Ca.value=jn.value.length,Un.value=!0}catch(n){o.error(String(n?.message||n)),fe()}}watch(Un,t=>{t||fe()});function Ze(t){return isAccountLoggedIn(t)}function vt(t){if(t?.loginCheckSessionValid===!1)return"过期";const e=String(t?.cloudLoginStatus||"").trim();return/过期|失效|未授权/.test(e)&&t?.loginCheckSessionValid!==!0||t?.renewOk===!1&&t?.lastRenewAt&&t?.loginCheckSessionValid!==!0?"过期":Ze(t)?"已登录":"未登录"}function Kn(t){const e=vt(t);return e==="已登录"?"success":e==="检测中"?"info":e==="过期"?"warning":"default"}function It(t){return isMtopRiskActive(t)}function Hn(t){return!Ze(t)}let Ge=null;function pt(){Ge!=null&&clearTimeout(Ge),Ge=setTimeout(()=>{Ge=null,H()},800)}function gt(t){return Ze(t)?t?.goofishImRealtimeOk===!0:!1}function ln(t){return Ze(t)?t?.goofishImRealtimeOk===!1&&String(t?.goofishImRealtimeErr||"").trim().length>0:!1}function Xn(t){return Ze(t)&&!gt(t)}function Ve(t){if(gt(t)){const n=t?.goofishImRealtimeAt?Qe(t.goofishImRealtimeAt):"";return n?`私聊通道已连接，时间：${n}`:"私聊通道已连接"}const e=String(t?.goofishImRealtimeErr||"").trim();return e?classifyListenError(e):"浏览已登录 ≠ 私聊已连。重启后需手动点「连接私聊」；只有闲鱼要求验证时才会弹窗。"}function Ea(t){const e=String(t?.id||"").trim(),n=Me.value[e];let i=Ze(t);const r=i?"已登录":t?.loginCheckSessionValid===!1?"掉线":"需重新登录",c=i?"ok":"muted";let S="",N="ok";i&&(_e.value===e?(S=" · 连接中…",N="pending"):gt(t)?(S=" · 实时已连",N="ok"):ln(t)?(S=" · 需验证",N="fail"):(S=" · 私聊未连",N="muted"));const K=i&&(S===" · 私聊未连"||S===" · 需验证"),le=i&&S===" · 实时已连",ht=S?`${r}${S}`:r,I=Qe(t?.createdAt||t?.updatedAt);return{id:t.id,name:_t(t),realtimeText:ht,realtimeLoginText:r,realtimeLoginTone:c,realtimeImText:S,realtimeImTone:N,showImLink:K,showImRefresh:le,realtimeTitle:Ve(t),addedAtText:I!=="—"?I:"—"}}const{embedHostRef:Ia,embedNavBarRef:Ra,selectedTabAccountId:et,embedNavKey:rn,tabAccounts:Rt,embedCanGoBack:Ma,onTabChange:Wn,onTabRemove:Ba,onTabRefresh:La,onEmbedNavChange:Na,embedGoBack:$a,hideTabEmbed:Mt,restoreTabEmbedAfterDialog:Bt,focusAccountEmbed:un,ensureExpiredAccountEmbedDesk:Oa}=useAccountEmbed({accountsListViewMode:j,accountRows:he,mapTabAccount:Ea,tabAccountsRev:Ki,isEmbedSuppressed:Bi,refreshAccountRows:H,onRemoveAccount:t=>{Gn(t)}});watch(()=>(he.value||[]).map(t=>`${String(t?.id||"").trim()}:${t?.loginCheckSessionValid}`).join("|"),()=>{const t=he.value||[],e={...Me.value};let n=!1;for(const i of t){if(i?.loginCheckSessionValid!==!1)continue;const r=String(i?.id||"").trim();r&&(Object.prototype.hasOwnProperty.call(e,r)&&(delete e[r],n=!0),j.value==="tab"&&et.value===r&&Oa(r))}n&&(Me.value=e)});function Yn(){j.value==="tab"&&(Ie.value=0,xe.value=!1,Bt())}function Pa(t){const e=String(t||"").trim();return e&&(Array.isArray(he.value)?he.value:[]).find(i=>String(i?.id||"").trim()===e)||null}function Da(t){qn(t)}function qn(t){const e=Pa(t);if(!e){o.warning("未找到该账号");return}kt(e)}function Fa(t){const e=String(t||"").trim();e&&(et.value!==e&&Wn(e),$a(e))}async function kt(t){const e=String(t?.id||"").trim();if(e){if(typeof window.api?.sxjkGoofishImWarmup!="function"){o.warning("当前版本不支持重试私聊实时");return}if(!_e.value){_e.value=e;try{const n=await window.api.sxjkGoofishImWarmup({accountId:e,openImWindowDirect:!1});n?.ok?(f.markGoofishImWarmupOk(e),o.success("私聊实时已连接")):n?.sliderVerifyOpened||o.warning(String(n?.msg||"私聊连接失败").slice(0,240)),await H()}catch(n){console.error(n),o.error(String(n?.message||n))}finally{_e.value="",Yn()}}}}const za=computed(()=>{const t=_e.value;return[{title:"名称",key:"name",minWidth:100,ellipsis:{tooltip:!0},render(e){const n=String(e?.name||"").trim();return n&&n!=="未命名账号"?n:"—"}},{title:"手机号",key:"phone",width:120,ellipsis:{tooltip:!0},render(e){return Ye(e.phone)||"—"}},{title:"登录状态",key:"goofishLoginBySessionCheck",width:90,render(e){const n=[D(NTag,{type:Kn(e),size:"small"},{default:()=>vt(e)})];return It(e)&&(n.push(D(NTag,{type:"error",size:"small",title:getMtopRiskMessage(e)},{default:()=>"风控"})),n.push(D(NButton,{text:!0,type:"primary",size:"tiny",loading:Tt(e),disabled:Tt(e),onClick:i=>{i?.stopPropagation?.(),$n(e)}},{default:()=>"已经解除风控"}))),D("span",{class:"inline-flex flex-wrap gap-1"},n)}},{title:"闲鱼实时",key:"goofishImRealtime",width:100,render(e){if(gt(e))return D(NTag,{type:"success",size:"small",title:Ve(e)},{default:()=>"实时已连"});if(ln(e)){const n=t===String(e?.id||"").trim();return D(NTag,{type:"warning",size:"small",title:Ve(e),style:{cursor:n?"wait":"pointer"},onClick:()=>{n||kt(e)}},{default:()=>n?"连接中…":"需验证"})}if(Xn(e)){const n=t===String(e?.id||"").trim();return D(NTag,{type:"default",size:"small",title:Ve(e),style:{cursor:n?"wait":"pointer"},onClick:()=>{n||kt(e)}},{default:()=>n?"连接中…":"连接私聊"})}return D("span",{class:"text-xs text-[var(--n-text-color-3)]"},"—")}},{title:"账号昵称",key:"goofishNickname",minWidth:120,ellipsis:{tooltip:!0},render(e){return e.goofishNickname||"—"}},{title(){return D("div",{class:"leading-tight py-0.5"},[D("div",{class:"font-medium"},"备注"),D("div",{class:"text-xs font-normal text-[var(--n-text-color-3)] mt-0.5"},"双击可编辑")])},key:"remark",minWidth:150,ellipsis:{tooltip:!0},render(e){if(ft.value===e.id)return D(NInput,{value:Fe.value,size:"small",maxlength:200,placeholder:"备注（可选）",autofocus:!0,clearable:!0,"onUpdate:value":i=>{Fe.value=String(i??"")},onBlur:()=>{Et(e)},onKeydown:i=>{i.key==="Escape"&&(i.preventDefault(),ze()),i.key==="Enter"&&(i.preventDefault(),Et(e))}});const n=e.remark?String(e.remark):"—";return D("span",{class:"block max-w-full truncate cursor-pointer",title:"双击可编辑",onDblclick:i=>{i.stopPropagation(),Pn(e)}},n)}},{title:"账号添加时间",key:"createdAt",width:180,ellipsis:{tooltip:!0},render(e){return Qe(e.createdAt||e.updatedAt)}},{title:"点击页面",key:"goofishPageOpenedAt",width:180,ellipsis:{tooltip:!0},render(e){return Qe(e.goofishPageOpenedAt)}},{title:"操作",key:"actions",width:360,fixed:"right",render(e){const n=[D(NButton,{size:"small",tertiary:!0,onClick:()=>{mt(e,at,{label:"工作台",navKey:"desk"})}},{default:()=>"工作台"}),D(NButton,{size:"small",tertiary:!0,onClick:()=>{mt(e,Sn,{label:"鱼小铺消息",navKey:"im"})}},{default:()=>"消息"}),D(NButton,{size:"small",secondary:!0,type:"success",title:"打开闲鱼主页",onClick:()=>zn(e)},{default:()=>"进入闲鱼"})];return n.push(D(NDropdown,{trigger:"click",placement:"bottom-start",options:[{label:"编辑账号",key:"edit"},{label:"重新登录",key:"relogin"},{label:"删除账号",key:"delete",props:{style:"color: var(--n-error-color)"}}],onSelect:i=>Zn(i,e)},{default:()=>D(NButton,{size:"small",tertiary:!0},{default:()=>"管理"})})),Hn(e)&&n.push(D(NButton,{size:"small",type:"warning",loading:Ct(e),disabled:Ct(e),onClick:()=>{on(e)}},{default:()=>"重新登录"})),D("div",{class:"flex items-center gap-1.5"},n)}}]});function Jn(){H()}function Qn(){pt()}function Ga(){(async()=>{try{const t=await window.api.getDeviceId();if(!t?.ok||!t.deviceId)return;const e=normalizeDeviceCode(t.deviceId);if(!e)return;const n=typeof window.api?.getAppVersion=="function"?await window.api.getAppVersion():"";ensureAppPresenceSocket(e,typeof n=="string"?n:"")}catch{}})()}onMounted(async()=>{Ga(),await Wi();try{const t=localStorage.getItem(vi);(t==="card"||t==="table")&&(j.value=t)}catch{}await H(),await qi(),R(),qt=window.api.onSxjkAccountImRealtimeChanged?.(t=>{const e=String(t?.accountId||"").trim();t?.ok===!0&&e&&f.markGoofishImWarmupOk(e),pt()})??null,Jt=window.api.onSxjkGoofishEmbedSellerRoute?.(t=>{const e=String(t?.accountId||"").trim();if(!e)return;const n=String(t?.url||"").trim(),i={...Me.value};let r=!1;if(n)try{const S=new URL(n).hostname;r=S==="www.goofish.com"||S==="goofish.com"||S==="m.goofish.com"}catch{r=!1}if(n&&!/seller\.goofish\.com/i.test(n)&&!r){delete i[e],Me.value=i;return}const c=String(t?.state||"").trim();c&&(i[e]=c,Me.value=i,c==="logged_in"&&pt())})??null,Qt=window.api.onSxjkAccountProfileSynced?.(t=>{t?.ok&&pt()})??null,Zt=window.api.onSxjkAccountGoofishPageOpened?.(t=>{Ui(t?.accountId,t?.goofishPageOpenedAt)})??null,en=window.api.onSxjkGoofishEmbedLoginAutosaved?.(t=>{if(!t?.ok)return;const e=String(t?.accountId||"").trim();e&&la(e,{rebindEmbed:!0})})??null,tn=window.api.onSxjkGoofishEmbedLoginPageRenewed?.(t=>{t?.ok&&pt()})??null,nn=window.api.onSxjkWorkbenchEmbedOverlayLock?.(t=>{Vi(!!t?.locked)})??null,window.addEventListener(SESSION_CHECKED_FLAG,Jn),window.addEventListener(HYDRATE_FLAG,Qn)}),onActivated(()=>{(async()=>{try{await syncLocalAccountsToMain()}catch(t){console.warn("[Accounts] 云端账号落盘失败",t)}await H(),h()})()}),onUnmounted(()=>{ze(),ta(),M(),Ge!=null&&(clearTimeout(Ge),Ge=null),typeof qt=="function"&&qt(),typeof Jt=="function"&&Jt(),typeof Qt=="function"&&Qt(),typeof Zt=="function"&&Zt(),typeof en=="function"&&en(),typeof tn=="function"&&tn(),typeof nn=="function"&&nn(),window.removeEventListener(SESSION_CHECKED_FLAG,Jn),window.removeEventListener(HYDRATE_FLAG,Qn)});function Zn(t,e){t==="edit"?va(e):t==="relogin"?on(e):t==="delete"&&ka(e)
}
</script>

<style scoped>
.accounts-table-scroll,.accounts-card-scroll{min-height:0}.task-card-grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr))}.task-list-view-card{box-sizing:border-box}.task-list-view-card--compact{height:auto;max-height:none;transform:translateY(0);transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}.task-list-view-card--compact:hover{transform:translateY(-4px);border-color:var(--sxjk-card-accent-border, var(--theme-primary-color-15));box-shadow:0 8px 20px -8px #0000001f}.account-list-view-card .n-card-header{padding-bottom:12px}.account-list-view-card .n-card__footer{flex-shrink:0;padding-top:8px;padding-bottom:8px}.account-list-card__avatar-btn{display:inline-flex;padding:0;margin:0;border:none;background:transparent;line-height:0}.account-list-card__avatar-btn--fetchable{cursor:pointer}.account-card-renew-btn{color:var(--theme-primary-color, #18a058);opacity:.85}.account-card-renew-btn:hover{opacity:1}.account-list-card__avatar-btn--fetchable:hover:not(:disabled){opacity:.82}.account-list-card__avatar-btn:disabled{cursor:wait}.account-list-card__avatar .n-avatar{line-height:1}.account-list-card__avatar .n-avatar__text{display:flex;align-items:center;justify-content:center;width:100%;height:100%;line-height:1}.account-list-card__label{font-size:11px;line-height:1.35;color:var(--n-text-color-3);margin-bottom:6px;font-weight:400;letter-spacing:.01em}.account-list-card__value{line-height:1.45;word-break:break-word}.account-list-card__value--primary{font-size:14px;font-weight:500;color:var(--n-text-color-1)}.account-list-card__value--muted{font-size:12px;font-weight:400;color:var(--n-text-color-2)}.account-list-card__time-block{margin-top:2px;padding-top:10px;border-top:1px solid var(--n-border-color)}.accounts-stat-chip{display:inline-flex;align-items:center;gap:6px;margin:0;padding:4px 10px;border:1px solid transparent;border-radius:999px;font-size:12px;line-height:1.2;cursor:pointer;transition:background .15s ease,border-color .15s ease,transform .12s ease;font-family:inherit}.accounts-stat-chip:hover{transform:translateY(-.5px)}.accounts-stat-chip:active{transform:translateY(0)}.accounts-stat-chip__dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}.accounts-stat-chip__label{color:inherit;opacity:.78;font-weight:500}.accounts-stat-chip__num{font-variant-numeric:tabular-nums;font-weight:700;letter-spacing:.01em}.accounts-stat-chip--total{background:#0f172a0d;border-color:#0f172a14;color:var(--n-text-color-2)}.accounts-stat-chip--total:hover{background:#0f172a14}.accounts-stat-chip--ok{background:#18a0581a;border-color:#18a0582e;color:#0f7a45}.accounts-stat-chip--ok .accounts-stat-chip__dot{background:#18a058;box-shadow:0 0 0 2px #18a05833}.accounts-stat-chip--ok:hover{background:#18a05829}.accounts-stat-chip--warn{background:#f0a0201f;border-color:#f0a02038;color:#a66a0a}.accounts-stat-chip--warn .accounts-stat-chip__dot{background:#f0a020;box-shadow:0 0 0 2px #f0a02038}.accounts-stat-chip--warn:hover{background:#f0a0202e}.accounts-stat-chip--mute{background:#64748b1a;border-color:#64748b29;color:#475569}.accounts-stat-chip--mute .accounts-stat-chip__dot{background:#94a3b8;box-shadow:0 0 0 2px #94a3b840}.accounts-stat-chip--mute:hover{background:#64748b29}.accounts-tab-embed-root{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.accounts-tab-embed-bar{position:relative;z-index:10;flex-shrink:0;padding:.5rem 0;background:#fff;color:#000000e0;border-bottom:1px solid #f0f0f0}.accounts-tab-embed-body{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.accounts-tab-embed-host-wrap{flex:1 1 0;min-height:120px;position:relative}.accounts-tab-embed-host{width:100%;height:100%;min-height:120px;box-sizing:border-box}.accounts-tab-embed-nav-wrap{flex-shrink:0;position:relative;z-index:2;background:var(--n-color, #fff)}.accounts-page-root{position:relative}.accounts-verify-overlay{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;pointer-events:auto}.accounts-verify-overlay__veil{position:absolute;inset:0;background:color-mix(in srgb,var(--n-color) 42%,transparent);backdrop-filter:blur(10px) saturate(1.15);-webkit-backdrop-filter:blur(10px) saturate(1.15)}.accounts-verify-card{position:relative;z-index:1;width:min(360px,100%);padding:28px 26px 22px;border-radius:18px;border:1px solid color-mix(in srgb,var(--n-border-color) 80%,transparent);background:color-mix(in srgb,var(--n-color-modal, var(--n-color)) 88%,transparent);box-shadow:0 18px 48px color-mix(in srgb,#000 28%,transparent),0 0 0 1px color-mix(in srgb,var(--n-primary-color) 12%,transparent);text-align:center}.accounts-verify-orb{position:relative;width:72px;height:72px;margin:0 auto 18px}.accounts-verify-orb__ring{position:absolute;inset:0;border-radius:999px;border:2px solid transparent}.accounts-verify-orb__ring--a{border-top-color:var(--n-primary-color);border-right-color:color-mix(in srgb,var(--n-primary-color) 35%,transparent);animation:accounts-verify-spin-91205c7d 1.1s linear infinite}.accounts-verify-orb__ring--b{inset:8px;border-bottom-color:color-mix(in srgb,var(--n-success-color, #18a058) 90%,transparent);border-left-color:color-mix(in srgb,var(--n-success-color, #18a058) 30%,transparent);animation:accounts-verify-spin-91205c7d 1.6s linear infinite reverse}.accounts-verify-orb__core{position:absolute;inset:22px;border-radius:999px;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--n-primary-color) 55%,#fff),color-mix(in srgb,var(--n-primary-color) 75%,transparent) 70%,transparent);opacity:.9;animation:accounts-verify-pulse-91205c7d 1.8s ease-in-out infinite}.accounts-verify-card__title{font-size:16px;font-weight:650;letter-spacing:.02em;color:var(--n-text-color-1);line-height:1.35}.accounts-verify-card__subtitle{margin-top:8px;min-height:36px;font-size:12.5px;line-height:1.45;color:var(--n-text-color-3)}.accounts-verify-progress{margin-top:18px;text-align:left}.accounts-verify-progress__track{height:6px;border-radius:999px;overflow:hidden;background:color-mix(in srgb,var(--n-border-color) 70%,transparent)}.accounts-verify-progress__fill{height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--n-primary-color) 70%,#0f0),var(--n-primary-color),color-mix(in srgb,var(--n-success-color, #18a058) 80%,var(--n-primary-color)));transition:width .28s ease}.accounts-verify-progress__fill--indeterminate{width:38%!important;animation:accounts-verify-indeterminate-91205c7d 1.35s ease-in-out infinite}.accounts-verify-progress__meta{margin-top:8px;display:flex;align-items:center;justify-content:space-between;font-size:11px;letter-spacing:.02em;color:var(--n-text-color-3);font-variant-numeric:tabular-nums}.accounts-verify-fade-enter-active,.accounts-verify-fade-leave-active{transition:opacity .22s ease}.accounts-verify-fade-enter-active .accounts-verify-card,.accounts-verify-fade-leave-active .accounts-verify-card{transition:transform .22s ease,opacity .22s ease}.accounts-verify-fade-enter-from,.accounts-verify-fade-leave-to{opacity:0}.accounts-verify-fade-enter-from .accounts-verify-card,.accounts-verify-fade-leave-to .accounts-verify-card{opacity:0;transform:translateY(8px) scale(.98)}@keyframes accounts-verify-spin-91205c7d{to{transform:rotate(360deg)}}@keyframes accounts-verify-pulse-91205c7d{0%,to{opacity:.55;transform:scale(.92)}50%{opacity:1;transform:scale(1)}}@keyframes accounts-verify-indeterminate-91205c7d{0%{transform:translate(-120%)}to{transform:translate(320%)}}

</style>
