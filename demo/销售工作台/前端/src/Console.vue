<template>
  <div class="page cs" @click="toolsOpen = false; statsOpen = false">
    <!-- 顶部单行清爽页头（告别说明墙与 8 卡堆砌） -->
    <header class="cs-head">
      <div class="cs-head-l">
        <h1>{{ isPhys ? '实物会话接管' : '虚拟与服务接待' }}<Q :k="isPhys ? 'as-main' : 'rc-main'" /></h1>
        <div class="cs-quick-nums">
          <span class="qn-pill" :class="{ red: counts.queue > 0 }">待处理 <b>{{ counts.queue || 0 }}</b></span>
          <span class="qn-pill">我在处理 <b>{{ counts.human || 0 }}</b></span>
          <span v-if="headlineMetric" class="qn-pill">{{ headlineMetric.label }} <b>{{ headlineMetric.v }}</b></span>
        </div>
      </div>

      <div class="cs-head-r" @click.stop>
        <button v-if="isPhys" type="button" class="btn sm pri" @click="goCsWorkbench">
          外部客服工作台 ›
        </button>

        <div class="pop-wrap">
          <button type="button" class="btn sm" @click="statsOpen = !statsOpen; toolsOpen = false">
            回复统计 ▾
          </button>
          <div v-if="statsOpen" class="hd-pop wide">
            <p class="hp-cap">{{ isPhys ? '各客服回复表现' : '各平台接入与回复率' }}（{{ REAL ? '真实' : '演示' }}）</p>
            <div class="hp-plats">
              <span v-for="p in platforms" :key="p.k" class="hp-chip" :class="{ on: p.connected }">
                {{ p.name }} · {{ p.connected ? '已通' : '演示' }}
              </span>
              <span v-if="doorbell" class="hp-chip on">门铃 {{ doorbell.online }}/{{ doorbell.total }} 窗</span>
            </div>
            <table v-if="isPhys && (metrics.items || []).length" class="tb">
              <thead><tr><th>客服</th><th>会话</th><th>已回</th><th>回复率</th><th>超时</th></tr></thead>
              <tbody>
                <tr v-for="r in metrics.items" :key="r.staff_id + r.name">
                  <td>{{ r.name }}</td><td>{{ r.cycles }}</td><td>{{ r.replied }}</td>
                  <td :class="rate(r) < 80 ? 'redt' : ''">{{ rate(r) }}%</td><td>{{ r.late_reply }}</td>
                </tr>
              </tbody>
            </table>
            <table v-else-if="!isPhys && metrics.by_platform" class="tb">
              <thead><tr><th>平台</th><th>回复率</th><th>首响</th><th>自动率</th></tr></thead>
              <tbody>
                <tr v-for="r in metrics.by_platform" :key="r.k">
                  <td>{{ pname(r.k) }}</td><td>{{ r.reply }}</td><td>{{ r.first }}</td><td>{{ r.auto }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="!isPhys && isAdmin" class="pop-wrap">
          <button type="button" class="btn sm" @click="toolsOpen = !toolsOpen; statsOpen = false">⋯</button>
          <div v-if="toolsOpen" class="hd-pop">
            <button type="button" class="hp-btn" :class="{ warn: !kill }" @click="toggleKill(); toolsOpen = false">
              {{ kill ? '▶ 恢复 AI 自动回复' : '⏸ 暂停所有 AI 自动回复' }}
            </button>
          </div>
        </div>
      </div>
    </header>

    <div v-if="kill" class="killbar">
      <b>已暂停全部自动回复：</b>当前所有买家消息均需人工处理，完成后点击右上角「⋯ → 恢复 AI 自动回复」。
    </div>
    <div v-if="REAL && isPhys" class="realnote">
      真实数据只读：右侧可查货、看实拍，发送与接管请点右上角「外部客服工作台 ›」。
    </div>

    <!-- 主体左中右三栏：整屏自适应、各自独立滚动，确保底部操作区永远留在首屏 -->
    <div class="g3">
      <!-- 左栏：待处理 / 处理中会话列表 -->
      <aside class="cs-q card">
        <div class="tabs2">
          <button v-for="t in TABS" :key="t.k" :class="{ on: tab === t.k }" @click="tab = t.k">
            {{ t.t }}<em>{{ tabCount(t.k) }}</em>
          </button>
        </div>
        <div class="pf">
          <button v-for="f in PF" :key="f.k" :class="{ on: plat === f.k }" @click="plat = f.k">{{ f.t }}</button>
        </div>

        <div class="cv-scroll">
          <button v-for="c in shown" :key="c.id" class="cv" :class="[c.state, { on: c.id === sel }]" @click="pick(c.id)">
            <span class="cb">
              <b><i class="pb" :class="c.platform">{{ c.platform_name }}</i>{{ c.buyer }}</b>
              <em>{{ c.item_title || '未关联商品' }}</em>
              <span class="lm">{{ c.last }}</span>
            </span>
            <span class="cr">
              <span class="tag" :class="stateBadge(c).cls">{{ stateBadge(c).t }}</span>
              <small>{{ c.last_t || (c.waited_sec ? '等了 ' + waited(c.waited_sec) : '') }}</small>
              <span v-if="c.due_min != null" class="tag" :class="c.due_min <= 15 ? 'red' : 'amb'">剩 {{ c.due_min }} 分</span>
            </span>
          </button>
          <p v-if="!shown.length" class="muted pad">这一类现在没有会话。</p>
        </div>
      </aside>

      <!-- 中栏：对话内容 + 首屏固定底部操作区 -->
      <section v-if="d" class="th card">
        <div class="thh">
          <div class="tit">
            <b><i class="pb" :class="d.platform">{{ d.platform_name }}</i>{{ d.buyer }}<small>{{ d.account }}</small></b>
            <span class="ln" :class="lnCls(d.item)" @click="rtab = isPhys ? 'info' : 'id'">
              {{ d.item?.platform_name || '' }} {{ d.item?.kind_name || '链接' }} →
              <u>{{ d.item?.matched ? (d.item.product?.name || d.item.sku) : (d.item_title || '未匹配商品') }}</u>
            </span>
          </div>
          <span class="tag" :class="ST[d.state]?.cls">{{ ST[d.state]?.t }}</span>
          <span class="tag">{{ OWN(d) }}</span>
          <span v-if="d.order?.status" class="tag">{{ d.order.status }}</span>
        </div>

        <!-- 商品摘要条 -->
        <div v-if="d.item" class="pv" :class="{ miss: !peek.matched }">
          <button type="button" class="pvi" :class="{ ph: !peek.img || imgBroken[peek.img] }" @click="peekOpen = true">
            <img v-if="peek.img && !imgBroken[peek.img]" :src="peek.img" alt="" @error="markImgBroken(peek.img)" />
            <span v-else>商品</span>
          </button>
          <div class="pvb">
            <b>{{ peek.name }}</b>
            <p v-if="peek.matched" class="pvm">
              <span v-if="peek.price">¥{{ peek.price }}</span>
              <span v-if="peek.grade">{{ peek.grade }}成色</span>
              <span v-if="peek.status">{{ peek.status }}</span>
              <span v-if="peek.location">库位 {{ peek.location }}</span>
            </p>
            <p v-else class="pvm muted">这条链接还没对上我们的商品</p>
          </div>
          <div class="pva">
            <button type="button" class="btn sm" @click="peekOpen = true">{{ peek.matched ? '看商品' : '去匹配' }}</button>
          </div>
        </div>

        <!-- 简短转人工原因 / 交接提醒 -->
        <div v-if="d.triggers?.length" class="ban red">
          <b>为什么转给你：</b>
          <span v-for="t in d.triggers" :key="t.code">{{ t.text }}</span>
        </div>
        <div v-if="d.danger" class="ban amb">
          <b>安全提醒：</b>买家发了「{{ d.danger }}」，请提醒他撤回，不要保存或转述。
        </div>
        <details v-if="d.handoff && d.owner.type !== 'agent'" class="hand-fold">
          <summary>交接摘要（AI 已经做了什么 · 点开看详情）</summary>
          <dl>
            <dt>已做</dt><dd>{{ (d.handoff.done || []).join('；') }}</dd>
            <dt>卡住</dt><dd>{{ d.handoff.stuck }}</dd>
            <dt>建议</dt><dd>{{ d.handoff.next }}</dd>
          </dl>
        </details>
        <div v-if="d.commitments?.length" class="cmt">
          <b>已答应买家：</b>
          <span v-for="(c, i) in d.commitments" :key="i" class="tag">{{ c.text }}</span>
        </div>

        <!-- 消息记录滚动区 -->
        <div class="msgs" ref="box">
          <div v-for="(m, i) in d.msgs" :key="i" class="m" :class="[m.who, m.dir]">
            <span class="mw">
              {{ WHO[m.who] }}<template v-if="m.by"> · {{ m.by }}</template><template v-if="m.tag"> · {{ m.tag }}</template>
              <i>{{ m.t }}</i>
              <b v-if="m.status === 'queued'" class="st q">排队中</b>
              <b v-else-if="m.status === 'failed'" class="st f">没发出</b>
            </span>
            <p v-if="m.text">{{ m.text }}</p>
            <div v-if="m.card" class="mcard">{{ m.card.title }} {{ m.card.grade }} <b>¥{{ m.card.price }}</b></div>
            <div v-if="m.media" class="mimgs">
              <img v-for="u in m.media" :key="u" :src="u" alt="" @error="hideBrokenImg" />
            </div>
            <div v-if="m.video" class="mvid">🎬 <b>{{ m.video.title || '实拍视频.mp4' }}</b><span>{{ m.video.duration || '00:15' }} · 原片直发</span></div>
            <div v-if="m.location" class="mloc">📍 {{ m.location }}</div>
            <small v-if="m.hint" class="mhint">{{ m.hint }}</small>
          </div>
        </div>

        <!-- AI 起草的草稿审核框 -->
        <div v-if="d.draft" class="dfc">
          <div class="dfc-hd">
            <b>AI 起草了一条回复（把握 {{ Math.round(d.draft.conf * 100) }}%）</b>
            <small class="muted">{{ d.draft.why }}</small>
          </div>
          <textarea v-model="draftText" :disabled="!mine"></textarea>
          <div v-if="mine" class="rw">
            <button type="button" class="btn pri sm" @click="draftAct('approve')">直接发送</button>
            <button type="button" class="btn sm" @click="draftAct('edit', { text: draftText })">改后发送</button>
            <input v-model="rejWhy" placeholder="不合适原因（≥4字）" class="cin sm-in" />
            <button type="button" class="btn sm" @click="draftAct('reject', { reason: rejWhy })">退回</button>
          </div>
          <p v-else class="muted sm" style="margin: 4px 0 0">先点下面「我来接」，才能审和发草稿。</p>
        </div>

        <!-- 底部固定操作区（首屏必见） -->
        <div class="composer-dock">
          <div class="ctabs">
            <button type="button" :class="{ on: ctab === 'buyer' }" @click="ctab = 'buyer'">对买家说</button>
            <button v-if="!isPhys" type="button" :class="{ on: ctab === 'int' }" @click="ctab = 'int'">交代 AI 怎么回 <small>买家看不见</small></button>
          </div>

          <div v-if="ctab === 'buyer'" class="comp">
            <div v-if="d.state === 'done'" class="off"><span>这个会话已经处理完了。</span></div>
            <div v-else-if="REAL && isPhys" class="off"><span>真实环境只读：看货与实拍点右侧，接管回买家请点右上角外部客服台。</span></div>
            <div v-else-if="!mine" class="off">
              <span>
                {{ d.owner.type === 'human'
                  ? `${d.owner.who} 正在跟进；同一时间只允许 1 个人回复，避免回重。`
                  : isPhys
                    ? '现在是外包客服在回。需要自己沟通，点「我来接管」让对方先停手。'
                    : '现在是 AI 在回。需要自己沟通，点「我来接」让 AI 先暂停。' }}
              </span>
              <button v-if="d.owner.type !== 'human'" type="button" class="btn pri" @click="act('claim')">
                {{ isPhys ? '我来接管' : '我来接' }}
              </button>
            </div>

            <template v-else>
              <div class="qk">
                <button v-for="q in d.quick" :key="q.k" type="button" class="chip" :title="q.text" @click="text = q.text">{{ q.k }}</button>
                <button v-if="!isPhys && d.domain === 'svc'" type="button" class="chip" @click="text = '请先安装向日葵或 ToDesk 远程控制软件（官方免费下载），装好后把屏幕上的识别码发我就行。'">远控安装指引</button>
              </div>
              <textarea v-model="text" placeholder="输入发给买家的话（禁留微信、手机号、外链，勿索要密码验证码）"></textarea>
              <div class="cf">
                <!-- 仅实物接管台才显示实物 10 宫格工具箱 -->
                <button v-if="isPhys" type="button" class="btn sm" :class="{ pri: plusOpen }" @click="plusOpen = !plusOpen">
                  ＋ 发实拍 / 视频 / 地址
                </button>
                <button type="button" class="btn pri sm" @click="act('send', { text })">发送</button>
                <button type="button" class="btn sm" @click="relOpen = !relOpen">交还…</button>
                <input v-model="note" class="cin" placeholder="写处理结果（≥6字才能结案）" />
                <button type="button" class="btn sm" @click="act('resolve', { note })">已处理，结案</button>
              </div>

              <div v-if="isPhys && plusOpen" class="plus-grid-wrap">
                <div class="pg-head">
                  <b>实物快捷发送（发 ERP 原图与预设仓点，不用微信压缩图）</b>
                  <span class="muted">右侧已勾实拍 {{ pickedN }}/{{ MAXI }} 张</span>
                </div>
                <div class="plus-grid">
                  <button type="button" class="pg-btn" @click="plusFixedScript"><i>💬</i><b>固定话术</b><span>成色当天发</span></button>
                  <button type="button" class="pg-btn" @click="plusImgPack"><i>🗂</i><b>配件图片包</b><span>全家福套图</span></button>
                  <button type="button" class="pg-btn" @click="plusOrigImg"><i>🖼</i><b>商品原图</b><span>高清无水印</span></button>
                  <button type="button" class="pg-btn" @click="plusRealImg"><i>📷</i><b>实拍细节图</b><span>一机一拍</span></button>
                  <button type="button" class="pg-btn" @click="plusVideo"><i>🎬</i><b>实拍视频</b><span>15s 通电片</span></button>
                  <button type="button" class="pg-btn" :class="{ on: addrOpen }" @click="addrOpen = !addrOpen"><i>📍</i><b>选仓库地址</b><span>10 个自提点</span></button>
                  <button type="button" class="pg-btn" @click="act('send', { location: true, tag: '自提地址' })"><i>🏢</i><b>富阳主仓</b><span>一键发指引</span></button>
                  <button type="button" class="pg-btn" @click="plusShippingNote"><i>🚚</i><b>运费说明</b><span>固定 ¥12</span></button>
                  <button type="button" class="pg-btn" @click="plusPriceNote"><i>🏷</i><b>价格说明</b><span>实价不刀</span></button>
                  <button type="button" class="pg-btn" @click="plusQcReport"><i>🛡</i><b>验机报告</b><span>入库质检单</span></button>
                </div>
                <div v-if="addrOpen" class="addr-pool">
                  <div class="addr-list">
                    <button v-for="ad in (d.address_pool || addrPool)" :key="ad.id" type="button" class="addr-item" @click="sendAddrPool(ad)">
                      <b>{{ ad.label }}</b><span>{{ ad.addr }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div v-if="relOpen" class="rel">
                <p class="muted sm" style="margin: 0">写清你决定了什么（≥6 字），交还给{{ isPhys ? '外包客服' : 'AI 助手' }}接着跟进：</p>
                <div class="cf">
                  <input v-model="relNote" class="cin" placeholder="交还说明（必填，≥6字）" />
                  <input v-model="relCm" class="cin" placeholder="已答应买家的事（选填）" />
                  <button type="button" class="btn pri sm" @click="act('release', { note: relNote, commitments: relCm ? [relCm] : [] })">确认交还</button>
                </div>
              </div>
            </template>
          </div>

          <div v-else class="comp int">
            <div class="imsgs">
              <p v-if="!d.internal?.length" class="muted sm" style="margin: 0">在这里直接吩咐 AI 下一步怎么回（比如「先问机型」「别主动降价」），买家看不到。</p>
              <div v-for="(m, i) in d.internal" :key="i" class="im" :class="m.who">
                <span>{{ m.who === 'agent' ? 'AI 助手' : (m.by || '你') }} <i>{{ m.t }}</i></span>
                <p>{{ m.text }}</p>
              </div>
            </div>
            <div class="cf">
              <input v-model="ins" class="cin" placeholder="吩咐 AI：例如下一条先问对方是不是 Windows 电脑" @keyup.enter="act('internal', { text: ins })" />
              <button type="button" class="btn pri sm" @click="act('internal', { text: ins })">发给 AI</button>
            </div>
          </div>
          <p v-if="err" class="errbox">{{ err }}</p>
        </div>

        <!-- 站内商品详情弹窗 -->
        <div v-if="peekOpen" class="pmask" @click.self="peekOpen = false">
          <div class="pmodal">
            <div class="pmh"><h3>{{ peek.name }}</h3><button type="button" class="btn sm" @click="peekOpen = false">返回聊天</button></div>
            <div class="pmb">
              <div class="pmpic" :class="{ ph: !peek.img || imgBroken[peek.img] }">
                <img v-if="peek.img && !imgBroken[peek.img]" :src="peek.img" alt="" @error="markImgBroken(peek.img)" />
                <span v-else>暂无图片</span>
              </div>
              <dl class="kv">
                <dt>商品编号</dt><dd>{{ peek.code || '待匹配' }}</dd>
                <dt>参考价</dt><dd>{{ peek.price ? '¥' + peek.price : '待定' }}</dd>
                <dt>成色</dt><dd>{{ peek.grade || '—' }}</dd>
                <dt>状态</dt><dd>{{ peek.status || '—' }}</dd>
                <dt>库位</dt><dd>{{ peek.location || '—' }}</dd>
                <dt>来源</dt><dd>{{ d.item.platform_name }}</dd>
              </dl>
            </div>
            <div v-if="peekFix || !peek.matched" class="pfix">
              <input v-model="fixCode" placeholder="输入我们的货号或商品编号" />
              <button type="button" class="btn sm pri" @click="doFix">确认匹配</button>
            </div>
            <div class="pmf">
              <button type="button" class="btn sm" @click="peekOpen = false">返回聊天</button>
              <button v-if="peek.matched" type="button" class="btn sm pri" @click="goLink">去原平台商品页</button>
            </div>
          </div>
        </div>
      </section>
      <section v-else class="th card"><p class="muted pad">从左边选一条会话。</p></section>

      <!-- 右栏：查链接 / AI 设置 / 查货发图 / 订单规则 -->
      <aside v-if="d" class="rp card">
        <div class="rtabs">
          <button v-for="t in RT" :key="t.k" :class="{ on: rtab === t.k }" @click="rtab = t.k">{{ t.t }}</button>
        </div>

        <div v-if="rtab === 'id'" class="pn">
          <h4>这条链接是什么<Q k="rc-link" /></h4>
          <div class="lcard" :class="lnCls(d.item)">
            <b>{{ d.item.platform_name || '外部链接' }} · {{ d.item.kind_name }}</b>
            <template v-if="d.item.matched && d.item.product">
              <p><b>{{ d.item.product.name }}</b></p>
              <a @click="goProduct(d.item.product)">查看商品详情 ›</a>
            </template>
            <p class="muted">{{ d.item.note }}</p>
          </div>
          <p class="k">粘贴别的链接检查安全性</p>
          <div class="rw">
            <input v-model="lurl" class="cin" placeholder="把买家发的链接贴进来" @keyup.enter="resolveUrl" />
            <button type="button" class="btn sm" @click="resolveUrl">查一下</button>
          </div>
          <div v-if="lres" class="lcard" :class="lnCls(lres)">
            <b>{{ lres.platform_name || '未知来源' }} · {{ lres.kind_name }}</b>
            <p v-if="lres.matched && lres.product"><b>→ {{ lres.product.name }}</b></p>
            <p class="muted">{{ lres.note }}</p>
          </div>
        </div>

        <div v-else-if="rtab === 'agent'" class="pn">
          <h4>AI 自动接待设置<Q k="rc-agent" /></h4>
          <div v-if="d.agent" class="acard">
            <dl>
              <dt>当前状态</dt><dd><span class="tag" :class="AST[d.agent.status]?.cls">{{ AST[d.agent.status]?.t }}</span></dd>
              <dt>刚才做了</dt><dd>{{ d.agent.last }}</dd>
            </dl>
          </div>
          <p class="k">希望 AI 怎么配合你</p>
          <label v-for="(m, k) in modes" :key="k" class="md" :class="{ on: d.mode === k }">
            <input type="radio" :checked="d.mode === k" @change="setMode(k)" />
            <span><b>{{ m.t }}</b><small>{{ m.d }}</small></span>
          </label>
          <details class="rp-fold">
            <summary>什么时候会自动停下找你</summary>
            <ul>
              <li>涉及退款、投诉、平台介入</li>
              <li>客户发密码、验证码或来路不明的链接</li>
              <li>讲了两次还不会、或超出处理范围</li>
              <li>临近超时还没解决</li>
            </ul>
          </details>
        </div>

        <div v-else-if="rtab === 'info'" class="pn">
          <h4>查这件货的信息<Q k="as-find" /></h4>
          <div class="rw">
            <input v-model="q" class="cin" placeholder="搜货号或型号" @keyup.enter="search" />
            <button type="button" class="btn sm" @click="search">查</button>
          </div>
          <div v-if="hits.length > 1" class="hits">
            <button v-for="h in hits" :key="h.code" :class="{ on: info && info.code === h.code }" @click="useSku(h)">
              <b>{{ h.code }}</b><span>{{ h.name }}</span>
            </button>
          </div>
          <template v-if="info">
            <div class="facts">
              <div><span>商品</span><b>{{ info.name }}</b></div>
              <div><span>货号</span><b>{{ info.code }}</b></div>
              <div><span>成色</span><b>{{ info.grade || '未标' }}</b></div>
              <div><span>库位</span><b>{{ info.location || '—' }}</b></div>
              <div><span>建议价</span><b>{{ info.suggest_price ? '¥' + info.suggest_price : '—' }}</b></div>
              <div><span>最低能卖</span><b>{{ info.floor ? '¥' + info.floor : '问主管' }}</b></div>
            </div>
            <p class="k">勾实拍发给买家（最多 9 张）<Q k="as-media" /></p>
            <div v-if="info.real.length || info.defect.length" class="pics">
              <label v-for="u in [...info.real, ...info.defect]" :key="u" class="pic">
                <img :src="u" alt="" @error="hideBrokenImg" />
                <input v-model="picked" type="checkbox" :value="u" :disabled="!picked.includes(u) && picked.length >= MAXI" />
                <small :class="{ d: info.defect.includes(u) }">{{ info.defect.includes(u) ? '瑕疵' : '实拍' }}</small>
              </label>
            </div>
            <p v-else class="warn">还没有实拍图，请喊仓管补拍。<button type="button" class="btn sm" @click="askWh">喊仓管补拍</button></p>

            <p class="k">不接管，直接给外包留一句话<Q k="as-note" /></p>
            <div class="rw">
              <input v-model="onote" class="cin" placeholder="例如：最低 ¥350，不能再低" />
              <button type="button" class="btn sm" :disabled="REAL" @click="sendNote">留言</button>
            </div>
            <div v-for="(n, i) in d.notes" :key="i" class="nt"><b>{{ n.by }}</b> {{ n.t }} · {{ n.text }}</div>
          </template>
          <p v-else class="muted sm">选中会话自动带出对应商品；没对上可在上面搜。</p>
        </div>

        <div v-else-if="rtab === 'cust'" class="pn">
          <h4>买家历史与订单</h4>
          <dl class="kv">
            <dt>当前订单</dt><dd>{{ d.order ? d.order.status + (d.order.amount ? ' · ¥' + d.order.amount : '') : '—' }}</dd>
            <dt>买过几单</dt><dd>{{ d.buyer_stats.orders }} 单</dd>
            <dt>退过几次</dt><dd>{{ d.buyer_stats.refunds }} 次</dd>
            <dt>聊过几次</dt><dd>{{ d.buyer_stats.talk }} 次</dd>
            <dt>买家标签</dt><dd><span v-for="t in d.tags" :key="t" class="tag">{{ t }}</span><template v-if="!d.tags.length">—</template></dd>
          </dl>
        </div>

        <div v-else class="pn">
          <h4>回复红线<Q k="rc-guard" /></h4>
          <ul>
            <li>不要向买家要密码、验证码、银行卡号</li>
            <li>不要留微信、QQ、手机号或说「加我」</li>
            <li>外链只允许发向日葵、ToDesk 官网</li>
            <li>一次最多发 9 张图；库位照与议价截图不发</li>
          </ul>
          <h4>回复时限<Q k="as-list" /></h4>
          <ul>
            <li>5 分钟内点开看，15 分钟内回复</li>
            <li>夜间 23 点到次日 9 点不扣考核分</li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import Q from './Q.vue'
import { api, me, post, REAL } from './api.js'
import { state, imageKinds } from './store.js'
import { toast } from './ui.js'

const props = defineProps({ domain: String })
const isPhys = computed(() => props.domain === 'phys')
const myName = computed(() => me().name || '陈小满')
const isAdmin = (localStorage.getItem('erp_user') || '') === 'admin'
const MAXI = 9
const items = ref([]), counts = ref({}), platforms = ref([]), modes = ref({}), kill = ref(false), metrics = ref({}), sel = ref(''), d = ref(null)
const doorbell = ref(null), addrPool = ref([]), plusOpen = ref(false), addrOpen = ref(false)
const statsOpen = ref(false), toolsOpen = ref(false)
const tab = ref('queue'), plat = ref('all'), ctab = ref('buyer'), rtab = ref(isPhys.value ? 'info' : 'id')
const text = ref(''), note = ref(''), err = ref(''), box = ref(null), draftText = ref(''), rejWhy = ref(''), ins = ref(''), relOpen = ref(false), relNote = ref(''), relCm = ref('')
const lurl = ref(''), lres = ref(null), q = ref(''), hits = ref([]), info = ref(null), picked = ref([]), onote = ref('')
const peekOpen = ref(false), peekFix = ref(false), fixCode = ref('')
const imgBroken = reactive({})

const TABS = computed(() => (isPhys.value
  ? [{ k: 'queue', t: '要接管' }, { k: 'outsource', t: '外包在回' }, { k: 'human', t: '我在处理' }, { k: 'all', t: '全部' }]
  : [{ k: 'queue', t: '待处理' }, { k: 'ai', t: 'AI 在回' }, { k: 'human', t: '我在处理' }, { k: 'done', t: '已处理' }, { k: 'all', t: '全部' }]))
const PF = [{ k: 'all', t: '全部' }, { k: 'xianyu', t: '闲鱼' }, { k: 'xhs', t: '小红书' }, { k: 'taobao', t: '淘宝' }, { k: 'jd', t: '京东' }]
const ST = { need: { t: '需人工', cls: 'red' }, draft: { t: '待审草稿', cls: 'amb' }, agent: { t: 'AI 在回', cls: 'grn' }, bot: { t: '自动回复', cls: 'grn' }, human: { t: '处理中', cls: 'acc' }, outsource: { t: '外包在回', cls: '' }, done: { t: '已办结', cls: '' } }
const AST = { running: { t: '正在帮回', cls: 'grn' }, draft_ready: { t: '等你审草稿', cls: 'amb' }, paused: { t: '已暂停等你接', cls: 'red' }, stuck: { t: '遇到卡点', cls: 'red' }, idle: { t: '已结束', cls: '' } }
const WHO = { buyer: '买家', bot: '自动回复', agent: 'AI 助手', staff: '我方客服', sys: '系统', outsource: '外包客服' }
const RT = computed(() => (isPhys.value ? [{ k: 'info', t: '商品图' }, { k: 'cust', t: '买家' }, { k: 'rule', t: '规则' }] : [{ k: 'id', t: '链接' }, { k: 'agent', t: 'AI 设置' }, { k: 'cust', t: '买家' }, { k: 'rule', t: '规则' }]))
const OWN = (c) => (c.owner?.type === 'human' ? c.owner.who : c.owner?.type === 'outsource' ? '外包 ' + (c.owner.who || '').replace('外包客服', '') : c.domain === 'phys' ? '' : (c.agent_status === 'paused' ? 'AI 已暂停' : 'AI 接待中'))
const pname = (k) => platforms.value.find((p) => p.k === k)?.name || k
const mine = computed(() => !!d.value?.mine)
const lnCls = (l) => (l?.matched ? 'grn' : l?.safe ? 'amb' : 'red')
const waited = (s) => { const m = Math.round((s || 0) / 60); return m < 60 ? m + ' 分钟' : m < 1440 ? Math.floor(m / 60) + ' 小时' : Math.floor(m / 1440) + ' 天' }
const rate = (r) => (r.cycles ? Math.round((r.replied / r.cycles) * 100) : 0)
const pickedN = computed(() => picked.value.length)

function markImgBroken(u) { if (u) imgBroken[u] = true }
function hideBrokenImg(e) { if (e?.target) e.target.style.display = 'none' }

function isMineItem(c) {
  return c.state === 'human' && (c.owner?.who === myName.value || c.id === sel.value)
}

function stateBadge(c) {
  if (c.state === 'human') return { t: c.owner?.who === myName.value ? '我已接手' : (c.owner?.who || '人在回'), cls: 'acc' }
  return ST[c.state] || { t: c.state, cls: '' }
}

function tabCount(k) {
  if (k === 'ai') return (counts.value.agent || 0) + (counts.value.bot || 0)
  return counts.value[k] || 0
}

const shown = computed(() => items.value.filter((c) => {
  const matchTab = tab.value === 'all'
    || (tab.value === 'queue' && (['need', 'draft'].includes(c.state) || isMineItem(c)))
    || (tab.value === 'ai' && ['agent', 'bot'].includes(c.state))
    || (tab.value !== 'queue' && tab.value !== 'ai' && c.state === tab.value)
  const matchPlat = plat.value === 'all' || c.platform === plat.value
  return matchTab && matchPlat
}).sort((a, b) => (tab.value === 'queue' ? (isMineItem(b) - isMineItem(a)) || (a.urgent - b.urgent) : 0) || (b.waited_sec || 0) - (a.waited_sec || 0)))

const headlineMetric = computed(() => {
  if (isPhys.value) return physMets.value[0] || null
  const first = (metrics.value.kpis || []).find((x) => x.k === 'sla') || (metrics.value.kpis || [])[0]
  return first ? { label: first.label, v: first.v } : null
})

const physMets = computed(() => {
  const its = metrics.value.items || [], t = (k) => its.reduce((s, r) => s + (r[k] || 0), 0), cy = t('cycles')
  if (!cy) return []
  const rp = t('replied')
  return [{ k: 'rate', label: '回复率', v: Math.round((rp / cy) * 100) + '%' }]
})

let timer
async function load(keep) {
  try {
    if (isPhys.value && REAL) {
      const d7 = new Date(), d0 = new Date(Date.now() - 7 * 864e5), f = (x) => x.toISOString().slice(0, 10)
      const [w, st] = await Promise.all([api('/gc-ops/chat-sla/waiting'), api(`/gc-ops/chat-sla/stats?date_from=${f(d0)}&date_to=${f(d7)}`).catch(() => null)])
      platforms.value = [{ k: 'xianyu', name: '闲鱼', connected: true }, { k: 'xhs', name: '小红书', connected: false }, { k: 'taobao', name: '淘宝', connected: false }, { k: 'jd', name: '京东', connected: false }]
      items.value = (w.items || []).slice(0, 80).map((x) => ({ id: x.conversation_id, domain: 'phys', platform: 'xianyu', platform_name: '闲鱼', account: x.account, buyer: x.buyer, state: x.escalated ? 'need' : 'outsource', owner: { type: 'outsource', who: x.read_by || '外包客服' }, need: x.escalated ? '已超过回复 15 分钟' : '', last: x.last_message || '', last_t: '', waited_sec: x.waited_sec, escalated: x.escalated, item_title: x.item_title || '', urgent: 15 - (x.waited_sec || 0) / 60, read_by: x.read_by, owners: x.owners || [], item_url: '' }))
      counts.value = { all: items.value.length, queue: items.value.filter((i) => i.state === 'need').length, outsource: items.value.filter((i) => i.state === 'outsource').length, human: 0 }
      metrics.value = st || {}
    } else {
      const r = await api(`/demo/inbox?domain=${props.domain}`)
      items.value = r.items || []; counts.value = r.counts || {}; platforms.value = r.platforms || []; modes.value = r.modes || {}; kill.value = !!r.kill
      doorbell.value = r.doorbell || null; addrPool.value = r.address_pool || []
      metrics.value = await api(`/demo/inbox-metrics?domain=${props.domain}`).catch(() => ({}))
    }
  } catch { /* 空 */ }
  if (!keep || !sel.value) {
    const f = shown.value[0] || items.value[0]
    if (f) await pick(f.id)
  } else {
    await pick(sel.value, true)
  }
}

async function pick(id, quiet) {
  sel.value = id
  if (!quiet) { err.value = ''; text.value = ''; note.value = ''; picked.value = []; relOpen.value = false; plusOpen.value = false; addrOpen.value = false; lres.value = null }
  const c = items.value.find((x) => x.id === id)
  try {
    if (isPhys.value && REAL) {
      d.value = { ...c, msgs: [{ dir: 'in', who: 'buyer', text: c.last, t: '' }], internal: [], draft: null, agent: null, commitments: [], handoff: null, order: null, buyer_stats: { orders: 0, refunds: 0, talk: 0 }, tags: [], triggers: c.need ? [{ code: 'sla', text: c.need }] : [], item: { matched: false, safe: true, kind_name: '没有链接', host: '', note: '在右侧搜货号查看商品与实拍。' }, links: [], quick: [], info: null, pickup: '', mine: false, notes: [], gap_sec: 30, modes: {} }
      info.value = null
    } else {
      d.value = await api('/demo/inbox/' + encodeURIComponent(id))
      if (d.value.info && !quiet) info.value = d.value.info
      modes.value = d.value.modes || modes.value
      if (d.value.draft && !quiet) draftText.value = d.value.draft.text
    }
  } catch { d.value = null }
  if (!quiet && d.value && !isPhys.value) rtab.value = d.value.item?.matched ? 'agent' : 'id'
  await nextTick()
  if (box.value) box.value.scrollTop = box.value.scrollHeight
}

async function act(a, body = {}) {
  err.value = ''
  try {
    await post(`/demo/inbox/${encodeURIComponent(sel.value)}/${a}`, body)
    if (a === 'claim') toast(isPhys.value ? '已接管，外包客服已暂停' : '已接手，AI 已暂停自动回复')
    if (a === 'send') { text.value = ''; picked.value = []; plusOpen.value = false; addrOpen.value = false }
    if (a === 'internal') ins.value = ''
    if (a === 'resolve') { note.value = ''; toast('已处理并结案') }
    if (a === 'release') { relOpen.value = false; relNote.value = ''; relCm.value = ''; toast('已交还') }
    await load(true)
    window.dispatchEvent(new CustomEvent('erp-inbox-updated'))
    if (a === 'resolve') {
      const nxt = shown.value[0]
      if (nxt && nxt.id !== sel.value) await pick(nxt.id)
    }
  } catch (e) { err.value = e.message }
}

const plusFixedScript = () => act('send', { text: '亲，这件在库的，仓库已完成全套通电功能测试，原图实拍所见即所得，今天 17:00 前拍下当天打包发出～', tag: '固定话术' })
const plusImgPack = () => act('send', { media: (info.value?.real || info.value?.orig || ['/api/demo-img/MON1-1.jpg', '/api/demo-img/MON1-2.jpg']).slice(0, 3), text: '附上商品与配件图供您核对：', tag: '图片包' })
const plusOrigImg = () => act('send', { media: (info.value?.orig?.length ? info.value.orig : (info.value?.real?.length ? [info.value.real[0]] : ['/api/demo-img/MON1-1.jpg'])).slice(0, 2), text: '这是高清原图：', tag: '商品原图' })
const plusRealImg = () => act('send', { media: picked.value.length ? [...picked.value] : (info.value?.real?.length ? info.value.real.slice(0, 2) : ['/api/demo-img/DYS-1.jpg']), text: '这是本件一机一码验货实拍图：', tag: '商品实拍图' })
const plusVideo = () => act('send', { video: info.value?.videos?.[0] || { title: `${peek.value.name || '在库商品'} · 15秒通电成色实拍.mp4`, duration: '00:15' }, text: '已为您调取开机实拍视频：', tag: '实拍视频' })
const sendAddrPool = (ad) => { addrOpen.value = false; plusOpen.value = false; act('send', { location_text: `${ad.label}：${ad.addr}`, tag: '地址池' }) }
const plusShippingNote = () => act('send', { text: info.value?.shipping_note || '亲，本店固定运费 ¥12，当天 17:00 前拍下当天发出。', tag: '运费说明' })
const plusPriceNote = () => act('send', { card: !!info.value, text: info.value?.price_note || '亲，本店价格均对照最新成交行情核定实价，签收 48 小时功能异常包退换。', tag: '价格说明' })
const plusQcReport = () => act('send', { media: [info.value?.qc_report || '/api/demo-img/GC-QC-REPORT.jpg'], text: '附上该件入库真机质检报告单：', tag: '验机报告' })

async function draftAct(a, body = {}) {
  err.value = ''
  try {
    await post(`/demo/inbox/${encodeURIComponent(sel.value)}/draft/${a}`, body)
    rejWhy.value = ''
    await load(true)
    window.dispatchEvent(new CustomEvent('erp-inbox-updated'))
    if (d.value?.draft) draftText.value = d.value.draft.text
  } catch (e) { err.value = e.message }
}
async function setMode(m) { err.value = ''; try { await post(`/demo/inbox/${encodeURIComponent(sel.value)}/mode`, { mode: m }); await load(true) } catch (e) { err.value = e.message; toast(e.message) } }
async function toggleKill() { try { await post('/demo/inbox-kill', { on: !kill.value }); await load(true) } catch (e) { toast(e.message) } }
async function resolveUrl() { try { lres.value = await api('/demo/link-resolve?url=' + encodeURIComponent(lurl.value)) } catch (e) { toast(e.message) } }
const goProduct = (p) => { location.hash = `#/item/${p.kind === 'svc' ? 'svc' : 'virt'}/${encodeURIComponent(p.id)}` }
const goCsWorkbench = () => { location.hash = '#/cs-workbench' }
async function sendNote() { try { await post(`/demo/inbox/${encodeURIComponent(sel.value)}/note`, { text: onote.value }); onote.value = ''; await load(true); toast('已发给外包客服') } catch (e) { err.value = e.message } }
async function askWh() { try { await post('/demo/exceptions', { text: `接管请求（${d.value.buyer}）：请仓管给 ${info.value.code} 补拍验货实拍图` }); toast('已喊仓管补拍') } catch (e) { toast(e.message) } }

const SAFE = (u) => !/_order_|\/location|location_images|negotiat|redispatch/i.test(decodeURIComponent(String(u)))
const physItems = computed(() => state.items.filter((i) => i.kind === 'phys'))
function buildInfo(it) {
  const r = it.raw || {}, k = imageKinds(r), cost = Number(r.cost_price) || 0, key = (x) => (x.raw?.spu?.code || '') + '|' + (x.raw?.model || x.raw?.product_name || '') + '|' + (x.raw?.spec || '')
  return { code: it.code, name: it.name, grade: r.condition_grade || '', location: r.location_code || '', short_code: r.short_code || '', status: r.status, suggest_price: Number(r.suggest_price) || null, floor: cost ? Math.ceil(cost * 1.3) : 0,
    real: k.real.filter(SAFE), defect: k.defect.filter(SAFE), videos: [], slots: physItems.value.filter((x) => key(x) === key(it) && x.raw?.status === 'IN_STOCK').slice(0, 8).map((x) => ({ code: x.code, grade: x.raw?.condition_grade || '未分级', location: x.raw?.location_code || '', me: x.code === it.code })) }
}
function search() {
  const t = q.value.trim().toLowerCase(); picked.value = []
  hits.value = t ? physItems.value.filter((i) => [i.code, i.name, i.raw?.model, i.raw?.brand, i.raw?.product_name].some((x) => String(x || '').toLowerCase().includes(t))).slice(0, 6) : []
  const ex = hits.value.find((h) => String(h.code).toLowerCase() === t)
  if (ex) useSku(ex); else if (hits.value.length === 1) useSku(hits.value[0])
}
const useSku = (h) => { info.value = buildInfo(h); picked.value = [] }
const peek = computed(() => {
  const it = d.value?.item
  if (!it) return { matched: false, name: '未关联商品' }
  const prod = it.product || null
  const si = state.items.find((x) => (it.sku && x.code === it.sku) || (prod && x.kind !== 'phys' && x.id === prod.id))
  const inf = si && si.kind === 'phys' ? buildInfo(si) : (info.value && info.value.code === it.sku ? info.value : null)
  const matched = !!(prod || inf)
  const price = inf?.suggest_price || si?.price || prod?.price || null
  const status = si?.raw?.status === 'IN_STOCK' ? '在售' : si ? '在库' : (prod ? '在架' : '')
  return { matched, name: prod?.name || inf?.name || si?.name || it.platform_name || '未对上', img: si?.img || (prod?.cover ? `/api/demo-img/V-${prod.cover}.jpg` : ''), price, grade: inf?.grade || si?.raw?.condition_grade || '', status, location: inf?.location || si?.raw?.location_code || '', code: inf?.code || it.sku || '' }
})
function goLink() { toast('演示：正式版点开原平台商品页') }
function doFix() { if (!fixCode.value.trim()) return toast('先写商品编号'); toast('已提交匹配 ' + fixCode.value + '（演示）'); peekFix.value = false; fixCode.value = '' }
watch(() => physItems.value.length, () => { if (isPhys.value && REAL && q.value && !info.value) search() })
watch(() => d.value?.id, () => { if (isPhys.value && d.value?.info) info.value = d.value.info })
onMounted(() => { load(); timer = setInterval(() => load(true), 15000) })
onUnmounted(() => clearInterval(timer))
</script>

<style scoped>
.cs {
  height: calc(100dvh - 57px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
  max-width: 1700px;
}
.cs-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  min-height: 36px;
}
.cs-head-l {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  white-space: nowrap;
}
.cs-head-l h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 750;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.cs-quick-nums {
  display: flex;
  align-items: center;
  gap: 8px;
}
.qn-pill {
  font-size: 12.5px;
  color: var(--ink2);
  background: var(--soft);
  border: 1px solid var(--line);
  padding: 3px 10px;
  border-radius: 999px;
}
.qn-pill.red {
  background: var(--red-soft);
  color: var(--red-ink);
  border-color: transparent;
}
.qn-pill b { font-weight: 800; margin-left: 3px; }
.cs-head-r {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  white-space: nowrap;
}
.pop-wrap { position: relative; }
.hd-pop {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 40;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: var(--sh-up);
  padding: 12px;
  min-width: 210px;
  white-space: normal;
}
.hd-pop.wide { width: 420px; }
.hp-cap { margin: 0 0 8px; font-size: 12px; font-weight: 700; color: var(--mute); }
.hp-plats { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.hp-chip { font-size: 11.5px; padding: 2px 8px; border-radius: 6px; background: var(--soft); color: var(--mute); }
.hp-chip.on { background: var(--grn-soft); color: var(--grn-ink); font-weight: 600; }
.hp-btn { width: 100%; text-align: left; padding: 8px 10px; border-radius: 8px; font-size: 13px; font-weight: 600; }
.hp-btn:hover { background: var(--soft); }
.hp-btn.warn { color: var(--red-ink); }

.killbar, .realnote {
  flex: none;
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 13px;
}
.killbar { background: var(--red-soft); color: var(--red-ink); }
.realnote { background: var(--acc-soft); color: var(--ink2); }

.tb { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.tb th { text-align: left; color: var(--mute); padding: 5px 6px; font-weight: 600; }
.tb td { padding: 5px 6px; border-top: 1px solid var(--line); }
.redt { color: var(--red); font-weight: 700; }

/* 三栏各自独立滚动，底部输入与接管按钮永远留在首屏 */
.g3 {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 276px minmax(0, 1fr) 296px;
  gap: 14px;
}
.cs-q, .th, .rp {
  height: 100%;
  min-height: 0;
  border: 1px solid var(--line);
}
.cs-q {
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}
.tabs2 { display: flex; gap: 3px; background: var(--soft); padding: 3px; border-radius: 10px; flex-wrap: wrap; flex: none; }
.tabs2 button { height: 28px; padding: 0 7px; border-radius: 7px; font-weight: 650; font-size: 12px; color: var(--ink2); display: inline-flex; align-items: center; gap: 3px; }
.tabs2 button.on { background: var(--panel); color: var(--ink); box-shadow: var(--sh); }
.tabs2 em { font-style: normal; font-size: 11px; color: var(--mute); }
.pf { display: flex; gap: 5px; flex-wrap: wrap; flex: none; }
.pf button { height: 24px; padding: 0 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; background: var(--soft); color: var(--ink2); }
.pf button.on { background: var(--acc-soft); color: var(--acc); }
.cv-scroll { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
.cv { display: grid; grid-template-columns: 1fr auto; gap: 6px; width: 100%; text-align: left; padding: 9px 10px; border-radius: 10px; border-left: 3px solid transparent; flex: none; }
.cv:hover { background: var(--soft); }
.cv.on { background: var(--acc-soft); }
.cv.need { border-left-color: var(--red); }
.cv.draft { border-left-color: var(--amb); }
.cv.agent, .cv.bot { border-left-color: var(--grn); }
.cv.human { border-left-color: var(--acc); }
.cb { min-width: 0; display: grid; gap: 2px; }
.cb b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cb em { font-style: normal; font-size: 11.5px; color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lm { font-size: 12px; color: var(--ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr { display: grid; gap: 3px; justify-items: end; align-content: start; }
.cr small { color: var(--mute); font-size: 11px; }
.pad { padding: 12px; }
.pb { font-style: normal; font-size: 10.5px; font-weight: 700; padding: 1px 5px; border-radius: 5px; margin-right: 5px; background: var(--soft); color: var(--ink2); }
.pb.xianyu { background: #ffe9a8; color: #6a4a00; }
.pb.xhs { background: #ffd1d6; color: #8a1c2b; }
.pb.taobao { background: #ffd9bd; color: #8a3b00; }
.pb.jd { background: #ffc9c9; color: #8a0f0f; }

.th {
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.thh {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  flex-wrap: wrap;
}
.tit { flex: 1; min-width: 180px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tit b small { color: var(--mute); font-weight: 400; margin-left: 6px; font-size: 12px; }
.ln { font-size: 12px; cursor: pointer; padding: 2px 8px; border-radius: 7px; }
.ln.grn { background: var(--grn-soft); color: var(--grn-ink); }
.ln.amb { background: var(--amb-soft); color: var(--amb-ink); }
.ln.red { background: var(--red-soft); color: var(--red-ink); }

.pv {
  flex: none;
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 8px 14px 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--soft);
  border: 1px solid var(--line);
}
.pv.miss { border-color: var(--amb); background: var(--amb-soft); }
.pvi { width: 46px; height: 46px; border-radius: 8px; overflow: hidden; flex: none; background: var(--panel); display: grid; place-items: center; color: var(--mute); font-size: 11px; }
.pvi img { width: 100%; height: 100%; object-fit: cover; }
.pvi.ph { border: 1px dashed var(--line); }
.pvb { flex: 1; min-width: 0; display: grid; gap: 2px; }
.pvb b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pvm { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 12px; margin: 0; color: var(--ink2); }
.pva { flex: none; }

.ban { flex: none; margin: 8px 14px 0; padding: 7px 11px; border-radius: 9px; font-size: 12.5px; line-height: 1.45; }
.ban.red { background: var(--red-soft); color: var(--red-ink); }
.ban.amb { background: var(--amb-soft); color: var(--amb-ink); }
.hand-fold { flex: none; margin: 6px 14px 0; padding: 6px 10px; border-radius: 9px; background: var(--soft); font-size: 12px; }
.hand-fold summary { cursor: pointer; font-weight: 600; color: var(--ink2); }
.hand-fold dl { display: grid; grid-template-columns: 44px 1fr; gap: 3px 8px; margin: 6px 0 0; }
.hand-fold dt { color: var(--mute); }
.hand-fold dd { margin: 0; }
.cmt { flex: none; margin: 6px 14px 0; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; font-size: 12px; }

.msgs {
  flex: 1;
  min-height: 100px;
  overflow-y: auto;
  padding: 12px 14px;
  display: grid;
  gap: 8px;
  align-content: start;
}
.m { max-width: 82%; }
.m p { margin: 2px 0 0; padding: 8px 12px; border-radius: 12px; background: var(--soft); font-size: 13.5px; line-height: 1.5; white-space: pre-wrap; }
.mw { font-size: 11px; color: var(--mute); }
.mw i { font-style: normal; margin-left: 5px; }
.st { margin-left: 5px; font-size: 10.5px; padding: 0 5px; border-radius: 5px; }
.st.q { background: var(--amb-soft); color: var(--amb-ink); }
.st.f { background: var(--red-soft); color: var(--red-ink); }
.m.out { justify-self: end; text-align: right; }
.m.bot p, .m.agent p { background: var(--grn-soft); color: var(--grn-ink); text-align: left; }
.m.staff p { background: var(--acc-soft); color: var(--ink); text-align: left; }
.m.sys { justify-self: center; text-align: center; max-width: 92%; }
.m.sys p { background: none; color: var(--mute); font-size: 12px; padding: 2px; }
.mcard, .mloc { margin-top: 4px; padding: 6px 10px; border-radius: 8px; background: var(--panel); border: 1px solid var(--line); font-size: 12.5px; text-align: left; }
.mimgs { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 4px; justify-content: flex-end; }
.mimgs img { width: 56px; height: 56px; object-fit: cover; border-radius: 7px; }
.mvid { margin-top: 4px; padding: 7px 10px; border-radius: 9px; background: #0f172a; color: #fff; font-size: 12px; text-align: left; display: grid; gap: 2px; }
.mvid span { font-size: 11px; color: #94a3b8; }
.mhint { display: block; color: var(--amb-ink); font-size: 11px; }

.dfc {
  flex: none;
  margin: 0 14px 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1.5px solid var(--amb);
  background: var(--amb-soft);
}
.dfc-hd { display: flex; justify-content: space-between; gap: 8px; align-items: baseline; margin-bottom: 6px; font-size: 12.5px; flex-wrap: wrap; }
.dfc textarea { width: 100%; min-height: 54px; border: 1px solid var(--line); border-radius: 8px; padding: 7px 9px; background: var(--panel); color: var(--ink); font: inherit; font-size: 13px; }
.sm-in { max-width: 180px; }

.composer-dock {
  flex: none;
  border-top: 1px solid var(--line);
  background: var(--soft);
}
.ctabs { display: flex; gap: 4px; padding: 6px 14px 0; background: var(--panel); }
.ctabs button { height: 30px; padding: 0 12px; border-radius: 8px 8px 0 0; font-weight: 650; font-size: 12.5px; color: var(--mute); }
.ctabs button.on { background: var(--soft); color: var(--ink); }
.ctabs small { margin-left: 4px; font-weight: 400; font-size: 11px; }
.comp { padding: 10px 14px; display: grid; gap: 7px; }
.off { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; color: var(--ink2); }
.qk { display: flex; gap: 5px; flex-wrap: wrap; }
.chip { height: 25px; padding: 0 10px; border-radius: 999px; background: var(--panel); border: 1px solid var(--line); font-size: 12px; font-weight: 600; color: var(--ink2); }
.chip:hover { background: var(--acc-soft); color: var(--acc); border-color: transparent; }
.comp textarea { width: 100%; min-height: 52px; max-height: 92px; border: 1px solid var(--line); border-radius: 9px; background: var(--panel); color: var(--ink); padding: 8px 10px; font: inherit; font-size: 13px; resize: none; }
.cf, .rw { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.cin { flex: 1; min-width: 140px; height: 32px; border: 1px solid var(--line); border-radius: 8px; padding: 0 9px; background: var(--panel); color: var(--ink); font-size: 12.5px; }
.rel { padding: 8px 10px; border-radius: 9px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 6px; }
.imsgs { display: grid; gap: 5px; max-height: 110px; overflow-y: auto; }
.im { max-width: 86%; }
.im.agent { justify-self: start; }
.im.staff { justify-self: end; text-align: right; }
.im span { font-size: 11px; color: var(--mute); }
.im p { margin: 2px 0 0; padding: 6px 10px; border-radius: 9px; background: var(--panel); font-size: 12.5px; }
.im.agent p { background: var(--grn-soft); color: var(--grn-ink); }
.errbox { margin: 0 14px 8px; font-size: 12px; color: var(--red-ink); }

.plus-grid-wrap { padding: 10px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 8px; }
.pg-head { display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
.plus-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.pg-btn { padding: 7px 6px; border-radius: 9px; background: var(--soft); border: 1px solid transparent; display: grid; gap: 1px; text-align: center; }
.pg-btn:hover, .pg-btn.on { background: var(--acc-soft); border-color: var(--acc); }
.pg-btn i { font-style: normal; font-size: 15px; }
.pg-btn b { font-size: 12px; color: var(--ink); }
.pg-btn span { font-size: 10.5px; color: var(--mute); }
.addr-pool { padding: 8px; border-radius: 9px; background: var(--soft); }
.addr-list { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; max-height: 130px; overflow-y: auto; }
.addr-item { text-align: left; padding: 6px 8px; border-radius: 7px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 1px; }
.addr-item b { font-size: 11.5px; color: var(--acc); }
.addr-item span { font-size: 11px; color: var(--ink2); }

.rp { padding: 12px; overflow-y: auto; }
.rtabs { display: flex; gap: 3px; background: var(--soft); padding: 3px; border-radius: 9px; margin-bottom: 10px; }
.rtabs button { flex: 1; height: 28px; border-radius: 7px; font-weight: 650; font-size: 12px; color: var(--ink2); }
.rtabs button.on { background: var(--panel); color: var(--ink); box-shadow: var(--sh); }
.pn h4 { margin: 4px 0 8px; font-size: 14px; display: flex; align-items: center; gap: 5px; }
.pn .k { margin: 12px 0 5px; font-size: 12px; font-weight: 700; color: var(--ink2); display: flex; align-items: center; gap: 5px; }
.pn ul { margin: 0; padding-left: 16px; font-size: 12.5px; line-height: 1.65; color: var(--ink2); }
.lcard { padding: 9px 10px; border-radius: 9px; margin: 6px 0; display: grid; gap: 3px; font-size: 12.5px; }
.lcard p { margin: 2px 0; }
.lcard a { color: var(--acc); cursor: pointer; font-weight: 600; }
.lcard.grn { background: var(--grn-soft); color: var(--grn-ink); }
.lcard.amb { background: var(--amb-soft); color: var(--amb-ink); }
.lcard.red { background: var(--red-soft); color: var(--red-ink); }
.acard { padding: 10px; border-radius: 9px; background: var(--soft); }
.acard dl, .kv { display: grid; grid-template-columns: 72px 1fr; gap: 5px 8px; margin: 0; font-size: 12.5px; }
.acard dt, .kv dt { color: var(--mute); }
.acard dd, .kv dd { margin: 0; }
.md { display: flex; gap: 8px; align-items: flex-start; padding: 7px 9px; border-radius: 9px; margin: 4px 0; cursor: pointer; border: 1px solid transparent; }
.md.on { background: var(--acc-soft); border-color: var(--acc); }
.md b { font-size: 13px; display: block; }
.md small { display: block; color: var(--mute); font-size: 11.5px; }
.rp-fold { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 12.5px; }
.rp-fold summary { cursor: pointer; font-weight: 600; color: var(--mute); margin-bottom: 6px; }

.hits { display: grid; gap: 4px; margin: 6px 0; }
.hits button { display: flex; gap: 8px; padding: 6px 8px; border-radius: 8px; background: var(--soft); text-align: left; font-size: 12px; }
.hits button.on { background: var(--acc-soft); }
.facts { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 8px 0; }
.facts div { background: var(--soft); border-radius: 8px; padding: 6px 8px; display: grid; }
.facts span { font-size: 11px; color: var(--mute); }
.facts b { font-size: 12.5px; }
.pics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; }
.pic { position: relative; display: block; }
.pic img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 7px; display: block; background: var(--soft); }
.pic input { position: absolute; left: 4px; top: 4px; width: 15px; height: 15px; }
.pic small { position: absolute; right: 3px; bottom: 3px; background: rgba(0, 0, 0, .65); color: #fff; padding: 0 4px; border-radius: 4px; font-size: 10px; }
.pic small.d { background: var(--red); }
.warn { margin: 6px 0; padding: 8px 10px; border-radius: 9px; background: var(--red-soft); color: var(--red-ink); font-size: 12px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.nt { padding: 5px 0; border-top: 1px solid var(--line); font-size: 12px; }

.pmask { position: fixed; inset: 0; z-index: 80; background: rgba(8, 12, 22, .55); display: flex; align-items: center; justify-content: center; padding: 18px; }
.pmodal { width: min(620px, 100%); max-height: 88vh; overflow: auto; background: var(--panel); border-radius: 16px; padding: 18px 20px; box-shadow: var(--sh-up); }
.pmh { display: flex; justify-content: space-between; gap: 10px; align-items: center; }
.pmh h3 { margin: 0; font-size: 18px; }
.pmb { display: grid; grid-template-columns: 180px 1fr; gap: 16px; margin: 14px 0; align-items: start; }
.pmpic { width: 100%; aspect-ratio: 1 / 1; border-radius: 12px; overflow: hidden; background: var(--soft); display: grid; place-items: center; color: var(--mute); font-size: 12px; }
.pmpic img { width: 100%; height: 100%; object-fit: cover; }
.pmpic.ph { border: 1px dashed var(--line); }
.pfix { display: flex; gap: 8px; align-items: center; margin: 10px 0; padding: 8px 10px; border-radius: 10px; background: var(--amb-soft); }
.pfix input { flex: 1; height: 32px; border: 1px solid var(--line); border-radius: 7px; padding: 0 9px; background: var(--panel); color: var(--ink); }
.pmf { display: flex; justify-content: flex-end; gap: 8px; }
.sm { font-size: 12px; }
</style>
