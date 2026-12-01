/* 老板全量台账 · MCN私域运营中心（Twitter“油条”式三层流量金字塔 · 物理隔离 · 私域池 · MCN商单） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "pools" | "deals"
  let modalEl = null;
  let newAccModalEl = null;
  let poolModalEl = null;
  let dealModalEl = null;

  const TIER_META = {
    flagship_ip: { cls: "badge-green", label: "👑 主IP旗舰" },
    vertical_matrix: { cls: "badge-blue", label: "🧩 垂直矩阵" },
    funnel_scout: { cls: "badge-amber", label: "🎯 引流先锋(油条)" },
  };

  const CARRIER_META = {
    wecom: { cls: "badge-green", label: "企微活码主池" },
    wechat_group: { cls: "badge-green", label: "微信复购社群" },
    tg_discord: { cls: "badge-blue", label: "海外 TG / Discord" },
    self_faka: { cls: "badge-amber", label: "自建发卡/爱发电" },
  };

  const DEAL_TYPE_LABELS = {
    brand_sponsorship: "品牌测评商单",
    private_membership: "私域会员/高客单",
    affiliate_rev: "联盟工具分佣",
    shop_commission: "抖快小店佣金",
  };

  function getMP() {
    const mp = (B().state.boot && B().state.boot.mcn_private) || {};
    return {
      accounts: Array.isArray(mp.accounts) ? mp.accounts : [],
      pools: Array.isArray(mp.pools) ? mp.pools : [],
      deals: Array.isArray(mp.deals) ? mp.deals : [],
      funnelSteps: Array.isArray(mp.funnel_steps) ? mp.funnel_steps : [],
      rules: Array.isArray(mp.governance_rules) ? mp.governance_rules : [],
      summary: mp.summary || {
        account_count: 10,
        flagship_count: 3,
        matrix_count: 4,
        scout_count: 3,
        pool_count: 4,
        deal_count: 5,
        total_followers: 0,
        total_private_members: 0,
        monthly_gmv_yuan: 0,
        monthly_deal_net_yuan: 0,
      },
    };
  }

  function canEditMeta() {
    const st = B().state || {};
    return st.viewerRole === "boss" || (st.viewerRole === "supervisor" && (!st.viewerStaff || st.viewerStaff === "周安"));
  }

  function closeAllModals() {
    if (modalEl) { modalEl.remove(); modalEl = null; }
    if (newAccModalEl) { newAccModalEl.remove(); newAccModalEl = null; }
    if (poolModalEl) { poolModalEl.remove(); poolModalEl = null; }
    if (dealModalEl) { dealModalEl.remove(); dealModalEl = null; }
  }

  function formatFollowers(n) {
    const num = Number(n || 0);
    if (num >= 10000) return `${(num / 10000).toFixed(1)}万粉`;
    return `${num.toLocaleString("zh-CN")}粉`;
  }

  function shortPoolLabel(name) {
    const s = String(name || "私域承接池");
    if (s.includes("企业微信")) return "企微主池";
    if (s.includes("复购")) return "微信复购群";
    if (s.includes("Telegram") || s.includes("海外")) return "海外 TG 群";
    if (s.includes("ACG") || s.includes("爱发电")) return "自建订阅站";
    return s.slice(0, 8);
  }

  function accMonoMark(a) {
    const clean = String(a.platform_label || a.account_name || "IP").replace(/[@·/（( ].*$/, "").trim();
    return clean.slice(0, 2);
  }

  function filterAccounts(list) {
    const { getViewDim } = B();
    const dim = getViewDim("mcn_private");
    return list.filter((a) => {
      if (dim.status && dim.status !== "ALL") {
        if (["flagship_ip", "vertical_matrix", "funnel_scout"].includes(dim.status)) {
          if (a.tier_role !== dim.status) return false;
        } else if (a.platform !== dim.status) {
          return false;
        }
      }
      if (!dim.q) return true;
      const needle = dim.q.trim().toLowerCase();
      return [
        a.account_name,
        a.platform_label,
        a.persona_topic,
        a.funnel_hook,
        a.private_pool_name,
        a.isolation_env,
      ].join(" ").toLowerCase().includes(needle);
    });
  }

  function renderAccountCover(a) {
    const { esc } = B();
    const tier = TIER_META[a.tier_role] || TIER_META.vertical_matrix;
    const leftPill = `<span class="badge badge-gray">${esc(a.platform_label || a.platform)}</span>`;
    const rightPill = `<span class="badge ${tier.cls}">${tier.label}</span>`;

    if (a.cover_image) {
      return `
        <div class="vc-clean-cover is-photo" data-mcn-open-acc="${esc(a.account_key)}">
          <img src="${esc(a.cover_image)}" alt="${esc(a.account_name)}" loading="lazy" />
          <div class="oc-cover-scrim"></div>
          <div class="vc-cover-top">${leftPill}${rightPill}</div>
        </div>
      `;
    }

    const accent = a.theme_color || "#D97706";
    const shortName = String(a.account_name || "").replace(/[（(].*?[）)]/g, "").trim();
    return `
      <div class="vc-clean-cover vc-mono-cover" style="--vc-accent:${esc(accent)}" data-mcn-open-acc="${esc(a.account_key)}">
        <div class="vc-cover-top">${leftPill}${rightPill}</div>
        <div class="vc-mono-center">
          <div class="vc-mono-emblem">${esc(accMonoMark(a))}</div>
          <div class="vc-mono-name">${esc(shortName)}</div>
          <div class="vc-mono-sub">${a.tier_role === "funnel_scout" ? "独立消耗 · 物理隔离" : "垂直矩阵协同"}</div>
        </div>
      </div>
    `;
  }

  function renderAccountCard(a) {
    const { esc, renderRowActions } = B();
    const isScout = a.tier_role === "funnel_scout";
    const modeLabel = a.publish_mode === "mobile_real" ? "📱 5G真机" : "🪟 本地模拟";
    const editable = canEditMeta();

    return `
      <article class="vc-card">
        ${renderAccountCover(a)}
        <div class="vc-card-body">
          <div class="vc-card-title-row">
            <h3 class="vc-card-title" title="${esc(a.account_name)}">${esc(a.account_name)}</h3>
            <strong class="sc-eff-cost">${formatFollowers(a.followers_cnt)}</strong>
          </div>
          <div class="vc-mini-metrics">
            <div class="vc-mini-metric">
              <span>月引流进池</span>
              <strong>${a.monthly_leads_cnt} 人/月</strong>
            </div>
            <div class="vc-mini-metric ${isScout ? "is-amber" : ""}">
              <span>导流承接</span>
              <strong>${esc(shortPoolLabel(a.private_pool_name))}</strong>
            </div>
          </div>
        </div>
        <div class="vc-card-foot">
          <span class="cell-sub">${modeLabel} · ${esc(a.assigned_staff)}</span>
          ${renderRowActions(
            `<button type="button" class="btn btn-primary btn-xs" data-mcn-open-acc="${esc(a.account_key)}">看人设与漏斗</button>`,
            [
              `<button type="button" data-mcn-tab="pools">🧲 去私域承接池</button>`,
              editable ? `<button type="button" data-mcn-new-deal="${esc(a.account_key)}">💰 为此号记商单/收入</button>` : "",
            ]
          )}
        </div>
      </article>
    `;
  }

  function renderGalleryTab(filtered) {
    if (!filtered.length) {
      return `<div class="empty-state">没有匹配的 MCN 账号，试试清空筛选或搜索关键词。</div>`;
    }
    const groups = [
      { key: "flagship_ip", title: "👑 第一层 · 主 IP 旗舰号（品牌口碑 + 高客单转化）", badge: "badge-green" },
      { key: "vertical_matrix", title: "🧩 第二层 · 垂直矩阵号（内容扩声 + 抖快红小店导流）", badge: "badge-blue" },
      { key: "funnel_scout", title: "🎯 第三层 · 引流先锋号（Twitter“油条”式放量测钩子 · 物理隔离）", badge: "badge-amber" },
    ];
    return groups.map((grp, idx) => {
      const items = filtered.filter((a) => a.tier_role === grp.key);
      if (!items.length) return "";
      return `
        <div class="vc-group-bar" style="${idx > 0 ? "margin-top:26px;" : ""}">
          <strong>${grp.title}</strong>
          <span class="badge ${grp.badge}">${items.length} 席</span>
        </div>
        <div class="vc-cards-grid">${items.map(renderAccountCard).join("")}</div>
      `;
    }).join("");
  }

  function renderPoolsTab(mp) {
    const { esc } = B();
    const editable = canEditMeta();
    const flowHtml = (mp.funnelSteps || []).map((s, idx) => `
      <div class="vc-stage-card">
        <div class="vc-stage-no">第 ${s.step_no} 步</div>
        <div class="vc-stage-title">${esc(s.title)}</div>
        <div class="vc-stage-desc">${esc(s.desc)}</div>
        <div class="vc-stage-rule">${esc(s.guard)}</div>
      </div>
      ${idx < mp.funnelSteps.length - 1 ? `<div class="vc-stage-arrow">➜</div>` : ""}
    `).join("");

    const poolsHtml = (mp.pools || []).map((p) => {
      const car = CARRIER_META[p.carrier_type] || CARRIER_META.wecom;
      return `
        <div class="vc-route-card">
          <div class="vc-route-head">
            <div>
              <div class="vc-route-title">
                <span class="badge ${car.cls}" style="margin-right:6px;">${car.label}</span>
                ${esc(p.pool_name)}
              </div>
              <div class="vc-route-sub">总沉淀：<b>${Number(p.members_cnt).toLocaleString("zh-CN")} 人</b> · 日新增 ${p.daily_new_cnt} 人 · 转化率 ${p.conversion_rate_pct}% · 负责：${esc(p.owner_staff)}</div>
            </div>
            <span class="badge badge-green">月GMV ¥${Number(p.monthly_gmv_yuan).toLocaleString("zh-CN")}</span>
          </div>
          <div class="vc-route-foot">
            <div class="vc-route-budget">入池规矩：${esc(p.entry_guard_rule)}</div>
            <div class="vc-route-actions">
              ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-mcn-edit-pool="${esc(p.pool_key)}">更新人数/流水</button>` : ""}
            </div>
          </div>
          ${p.notes ? `<details class="vc-mini-fold"><summary>📝 备注 ▸</summary><div class="vc-mini-fold-body">${esc(p.notes)}</div></details>` : ""}
        </div>
      `;
    }).join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>🧭 展开看：公域「油条号」放量 → 主IP互推 → 私域承接复购 4 步漏斗 ▸</summary>
          <div class="vc-stages-row" style="margin-top:12px;">${flowHtml}</div>
        </details>

        <div class="vc-group-bar">
          <strong>🧲 四大私域安全岛承接池（公域随时会限流，粉丝沉淀进私域才长期稳）</strong>
          <span class="badge badge-green">总沉淀 ${Number(mp.summary.total_private_members).toLocaleString("zh-CN")} 人</span>
        </div>
        <div class="vc-routes-list">${poolsHtml}</div>
      </div>
    `;
  }

  function renderDealsTab(mp) {
    const { esc } = B();
    const editable = canEditMeta();
    const rows = (mp.deals || []).map((d) => `
      <tr>
        <td><strong>${esc(d.deal_title)}</strong></td>
        <td><button type="button" class="vc-plat-link" data-mcn-open-acc="${esc(d.account_key)}">${esc(d.account_name)}</button></td>
        <td><span class="badge badge-gray">${esc(DEAL_TYPE_LABELS[d.deal_type] || d.deal_type)}</span></td>
        <td>¥${Number(d.gross_amount_yuan).toLocaleString("zh-CN")}（${d.company_share_pct}%）</td>
        <td><strong>¥${Number(d.company_net_yuan).toLocaleString("zh-CN")}</strong></td>
        <td class="vc-muted">${esc(d.settlement_cycle)} · ${esc(d.owner_staff)}</td>
      </tr>
    `).join("");

    return `
      <div class="vc-matrix-wrap">
        <div class="vc-group-bar" style="margin-bottom:14px;">
          <strong>💰 MCN 商单、私域会员与带货分佣台账（本月合计净入：¥${Number(mp.summary.monthly_deal_net_yuan).toLocaleString("zh-CN")}）</strong>
          ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-mcn-new-deal="">+ 记一笔商单/私域变现</button>` : ""}
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>变现项目</th><th>关联矩阵账号</th><th>收入类型</th><th>流水总额（留存%）</th><th>我司净入账</th><th>结算周期 / 负责人</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openAccountModal(accountKey) {
    closeAllModals();
    const { esc } = B();
    const mp = getMP();
    const a = mp.accounts.find((x) => x.account_key === accountKey);
    if (!a) return;
    const tier = TIER_META[a.tier_role] || TIER_META.vertical_matrix;
    const editable = canEditMeta();
    const thumbHtml = a.cover_image
      ? `<img src="${esc(a.cover_image)}" alt="${esc(a.account_name)}" class="vc-modal-thumb" />`
      : "";

    modalEl = document.createElement("div");
    modalEl.className = "vc-modal-backdrop";
    modalEl.innerHTML = `
      <div class="vc-modal-shell">
        <div class="vc-modal-head">
          <div>
            <div class="vc-modal-badges">
              <span class="badge badge-gray">${esc(a.platform_label)}</span>
              <span class="badge ${tier.cls}">${tier.label}</span>
              <span class="badge badge-gray">${formatFollowers(a.followers_cnt)} · 月引流 ${a.monthly_leads_cnt} 人</span>
            </div>
            <h2>${esc(a.account_name)}</h2>
            <div class="cell-sub">负责：${esc(a.assigned_staff)} ｜ 发布：${a.publish_mode === "mobile_real" ? "📱 5G真机（禁API）" : "🪟 AdsPower 本地模拟（禁API）"}</div>
          </div>
          <div class="vc-modal-head-right">
            ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-mcn-new-deal="${esc(a.account_key)}">💰 登记商单</button>` : ""}
            <button type="button" class="btn btn-outline btn-xs" data-mcn-close-modal="1">✕</button>
          </div>
        </div>
        <div class="vc-modal-body">
          <div class="vc-modal-summary-strip">
            ${thumbHtml}
            <div class="vc-modal-facts">
              <div><span>账号定位：</span><strong>${esc(a.persona_topic)}</strong></div>
              <div><span>引流钩子：</span>${esc(a.funnel_hook)}</div>
              <div><span>导出私域池：</span>${esc(a.private_pool_name)}</div>
            </div>
          </div>
          <div class="vc-detail-cols">
            <div class="vc-detail-block">
              <h4>🛡️ 物理隔离与防连坐环境</h4>
              <div class="vc-mini-fold-body" style="padding:12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
                <div><strong>独立设备 / 窗口：</strong>${esc(a.isolation_env)}</div>
                <div style="margin-top:6px;"><strong>发帖机制：</strong>${a.publish_mode === "mobile_real" ? "纯真机 5G（1机1卡）" : "AdsPower 本地 RPA 拟真点击（禁用第三方协议 API）"}</div>
              </div>
            </div>
            <div class="vc-detail-block">
              <h4>📝 运营分工与变现说明</h4>
              <div class="vc-mini-fold-body" style="padding:12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
                <div>${esc(a.ops_note || "正常按日排期发片引流")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl || e.target.closest("[data-mcn-close-modal]")) closeAllModals();
    });
  }

  function openNewAccountModal() {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const mp = getMP();
    const poolOpts = (mp.pools || [])
      .map((p) => `<option value="${esc(p.pool_key)}">${esc(p.pool_name)}</option>`)
      .join("");

    newAccModalEl = document.createElement("div");
    newAccModalEl.className = "vc-modal-backdrop";
    newAccModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 新增 MCN 矩阵号 / 引流先锋号</h2>
            <div class="cell-sub">硬防呆：全矩阵禁止选 API 发帖；油条先锋号严禁勾选「与主 IP 共用手机或宽带」。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-mcn-close-modal="1">✕</button>
          </div>
        </div>
        <form id="mcn-new-acc-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>英文唯一标识 *</span>
              <input name="account_key" required placeholder="例如：mcn_x_scout_group_b" />
            </label>
            <label class="vc-form-block">
              <span>账号名称 / 代号 *</span>
              <input name="account_name" required placeholder="例如：X 先锋油条组 B" />
            </label>
            <label class="vc-form-block">
              <span>所属社媒平台 *</span>
              <select name="platform">
                <option value="x_twitter">X / Twitter</option>
                <option value="xiaohongshu">小红书</option>
                <option value="douyin">抖音</option>
                <option value="kuaishou">快手</option>
                <option value="wechat_channels">微信视频号</option>
                <option value="youtube">YouTube</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>金字塔层级 *</span>
              <select name="tier_role">
                <option value="funnel_scout">🎯 引流先锋号（油条式消耗号）</option>
                <option value="vertical_matrix">🧩 垂直矩阵号</option>
                <option value="flagship_ip">👑 主 IP 旗舰号</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>发布方式（禁 API）*</span>
              <select name="publish_mode">
                <option value="mobile_real">📱 5G 真机手发</option>
                <option value="local_rpa">🪟 AdsPower 本地 RPA 模拟</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>导流目标私域池</span>
              <select name="private_pool_key">${poolOpts}</select>
            </label>
          </div>
          <label class="vc-form-block">
            <span>物理隔离环境描述（独立真机/独立住宅家宽）</span>
            <input name="isolation_env" value="独立测试手机+一主4副副卡（与主IP物理隔离）" />
          </label>
          <label class="vc-form-block" style="margin-top:8px;">
            <span>引流钩子话术</span>
            <input name="funnel_hook" value="评论区神评截流 -> 主页短链转企微/TG群" />
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-mcn-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">登记并校验隔离</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(newAccModalEl);

    newAccModalEl.addEventListener("click", (e) => {
      if (e.target === newAccModalEl || e.target.closest("[data-mcn-close-modal]")) closeAllModals();
    });
    newAccModalEl.querySelector("#mcn-new-acc-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiCall("/api/mcn-private/accounts", {
          account_key: fd.get("account_key"),
          account_name: fd.get("account_name"),
          platform: fd.get("platform"),
          tier_role: fd.get("tier_role"),
          publish_mode: fd.get("publish_mode"),
          private_pool_key: fd.get("private_pool_key"),
          isolation_env: fd.get("isolation_env"),
          funnel_hook: fd.get("funnel_hook"),
        });
        toast("已登记 MCN 矩阵账号", "success");
        closeAllModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "校验被拦截", "error");
      }
    });
  }

  function openPoolModal(poolKey) {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const p = getMP().pools.find((x) => x.pool_key === poolKey);
    if (!p) return;

    poolModalEl = document.createElement("div");
    poolModalEl.className = "vc-modal-backdrop";
    poolModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>更新私域承接池数据</h2>
            <div class="cell-sub">${esc(p.pool_name)}</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-mcn-close-modal="1">✕</button>
          </div>
        </div>
        <form id="mcn-pool-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>累计沉淀人数</span>
              <input type="number" name="members_cnt" min="0" value="${p.members_cnt}" />
            </label>
            <label class="vc-form-block">
              <span>近期日均新增人数</span>
              <input type="number" name="daily_new_cnt" min="0" value="${p.daily_new_cnt}" />
            </label>
            <label class="vc-form-block">
              <span>当月私域 GMV（元）</span>
              <input type="number" name="monthly_gmv_yuan" min="0" value="${p.monthly_gmv_yuan}" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>承接与复购备注</span>
            <textarea name="notes" rows="2">${esc(p.notes || "")}</textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-mcn-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">保存私域统计</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(poolModalEl);

    poolModalEl.addEventListener("click", (e) => {
      if (e.target === poolModalEl || e.target.closest("[data-mcn-close-modal]")) closeAllModals();
    });
    poolModalEl.querySelector("#mcn-pool-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiCall("/api/mcn-private/pools/update", {
          pool_key: p.pool_key,
          members_cnt: Number(fd.get("members_cnt") || 0),
          daily_new_cnt: Number(fd.get("daily_new_cnt") || 0),
          monthly_gmv_yuan: Number(fd.get("monthly_gmv_yuan") || 0),
          notes: fd.get("notes"),
        });
        toast("已更新私域承接池统计", "success");
        closeAllModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "更新失败", "error");
      }
    });
  }

  function openNewDealModal(defaultAccountKey = "") {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const accOpts = (getMP().accounts || [])
      .map((a) => `<option value="${esc(a.account_key)}" ${a.account_key === defaultAccountKey ? "selected" : ""}>${esc(a.account_name)}</option>`)
      .join("");

    dealModalEl = document.createElement("div");
    dealModalEl.className = "vc-modal-backdrop";
    dealModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 登记 MCN 商单 / 私域变现入账</h2>
            <div class="cell-sub">按「流水总额 × 我司留存比例」自动核算我司净收入。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-mcn-close-modal="1">✕</button>
          </div>
        </div>
        <form id="mcn-deal-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>变现项目名称 *</span>
              <input name="deal_title" required placeholder="例如：某剪辑工具品牌测评单" />
            </label>
            <label class="vc-form-block">
              <span>关联矩阵账号 *</span>
              <select name="account_key">${accOpts}</select>
            </label>
            <label class="vc-form-block">
              <span>收入类型</span>
              <select name="deal_type">
                <option value="brand_sponsorship">品牌测评商单</option>
                <option value="private_membership">私域会员/高客单</option>
                <option value="affiliate_rev">联盟工具分佣</option>
                <option value="shop_commission">抖快小店佣金</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>流水总额（元）</span>
              <input type="number" name="gross_amount_yuan" value="5000" min="0" />
            </label>
            <label class="vc-form-block">
              <span>我司净留存比例（%）</span>
              <input type="number" name="company_share_pct" value="80" min="0" max="100" />
            </label>
            <label class="vc-form-block">
              <span>结算方式</span>
              <input name="settlement_cycle" value="月结对公" />
            </label>
          </div>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-mcn-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">入账并核算净额</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(dealModalEl);

    dealModalEl.addEventListener("click", (e) => {
      if (e.target === dealModalEl || e.target.closest("[data-mcn-close-modal]")) closeAllModals();
    });
    dealModalEl.querySelector("#mcn-deal-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiCall("/api/mcn-private/deals", {
          deal_title: fd.get("deal_title"),
          account_key: fd.get("account_key"),
          deal_type: fd.get("deal_type"),
          gross_amount_yuan: Number(fd.get("gross_amount_yuan") || 0),
          company_share_pct: Number(fd.get("company_share_pct") || 80),
          settlement_cycle: fd.get("settlement_cycle"),
        });
        toast("已登记 MCN / 私域变现记录", "success");
        closeAllModals();
        activeTab = "deals";
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "登记失败", "error");
      }
    });
  }

  function renderMcnPrivateView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const mp = getMP();
    const dim = getViewDim("mcn_private");
    const filtered = filterAccounts(mp.accounts);
    const editable = canEditMeta();

    const ruleRows = (mp.rules || []).map((r) => `
      <div class="vc-risk-item is-${esc(r.level)}">
        <strong>${r.level === "red" ? "🔴" : "🟡"} ${esc(r.title)}</strong>
        <p>${esc(r.detail)}</p>
      </div>
    `).join("");

    let bodyHtml = "";
    if (activeTab === "pools") {
      bodyHtml = renderPoolsTab(mp);
    } else if (activeTab === "deals") {
      bodyHtml = renderDealsTab(mp);
    } else {
      bodyHtml = `
        ${renderLedgerDimBar("mcn_private", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜 X油条号 / 小红书 / 抖音 / 企微 / TG群...",
          chips: [
            { value: "ALL", label: "全部矩阵", count: mp.accounts.length },
            { value: "flagship_ip", label: "👑 主IP旗舰", count: mp.summary.flagship_count || 3, dot: "grn" },
            { value: "vertical_matrix", label: "🧩 垂直矩阵", count: mp.summary.matrix_count || 4 },
            { value: "funnel_scout", label: "🎯 引流先锋(油条)", count: mp.summary.scout_count || 3, dot: "amb" },
          ],
        })}
        ${renderGroupedOrPagedRows("mcn_private", filtered, {
          dim,
          renderGalleryFn: (rows) => renderGalleryTab(rows),
          renderTableFn: () => renderDealsTab(mp),
        })}
      `;
    }

    return `
      <div class="vc-root">
        <header class="vi-head">
          <div class="vi-title-row">
            <h2>MCN私域 ${qTip("mcn_private_rules")}</h2>
          </div>
          <div class="vi-actions">
            ${editable ? `<button type="button" class="btn btn-primary btn-sm" data-mcn-new-acc="1">+ 新增矩阵号</button>` : ""}
          </div>
        </header>

        <details class="oc-strategy-pill">
          <summary>💡 10 组矩阵号(${formatFollowers(mp.summary.total_followers)}) → 4 大私域池(${Number(mp.summary.total_private_members).toLocaleString("zh-CN")}人) · 月私域与商单合计 ¥${Number(mp.summary.monthly_gmv_yuan + mp.summary.monthly_deal_net_yuan).toLocaleString("zh-CN")} · 点开看三层铁律 ▸</summary>
          <div class="sc-kpi-row" style="margin-top:12px;">
            <div class="sc-kpi-card"><span>三层矩阵号</span><strong>${mp.summary.account_count} 组</strong><em>旗舰${mp.summary.flagship_count} · 矩阵${mp.summary.matrix_count} · 先锋${mp.summary.scout_count}</em></div>
            <div class="sc-kpi-card"><span>公域总覆盖</span><strong>${formatFollowers(mp.summary.total_followers)}</strong><em>X / 抖 / 快 / 红 / 油管</em></div>
            <div class="sc-kpi-card"><span>私域池总沉淀</span><strong>${Number(mp.summary.total_private_members).toLocaleString("zh-CN")} 人</strong><em>企微 / 微信群 / TG / 自建站</em></div>
            <div class="sc-kpi-card"><span>月商单 + 私域GMV</span><strong>¥${Number(mp.summary.monthly_gmv_yuan + mp.summary.monthly_deal_net_yuan).toLocaleString("zh-CN")}</strong><em>先导流再复购高净值</em></div>
          </div>
          <div class="vc-risk-grid" style="margin-top:12px;">${ruleRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-mcn-tab="gallery"><span>1. 账号矩阵画廊</span><em>${mp.summary.account_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "pools" ? "on" : ""}" data-mcn-tab="pools"><span>2. 私域承接池</span><em>${mp.summary.pool_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "deals" ? "on" : ""}" data-mcn-tab="deals"><span>3. MCN 商单与变现</span><em>${mp.summary.deal_count}</em></button>
          </div>
        </nav>

        ${bodyHtml}
      </div>
    `;
  }

  let eventsBound = false;
  function bindMcnPrivateEvents() {
    if (eventsBound) return;
    eventsBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
    document.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-mcn-tab]");
      if (tabBtn) {
        activeTab = tabBtn.getAttribute("data-mcn-tab") || "gallery";
        B().renderCurrentView();
        return;
      }
      const openBtn = e.target.closest("[data-mcn-open-acc]");
      if (openBtn) {
        openAccountModal(openBtn.getAttribute("data-mcn-open-acc"));
        return;
      }
      if (e.target.closest("[data-mcn-new-acc]")) {
        openNewAccountModal();
        return;
      }
      const poolBtn = e.target.closest("[data-mcn-edit-pool]");
      if (poolBtn) {
        openPoolModal(poolBtn.getAttribute("data-mcn-edit-pool"));
        return;
      }
      const dealBtn = e.target.closest("[data-mcn-new-deal]");
      if (dealBtn) {
        openNewDealModal(dealBtn.getAttribute("data-mcn-new-deal") || "");
      }
    });
  }

  window.LedgerMcnPrivate = {
    renderMcnPrivateView,
    bindMcnPrivateEvents,
    openAccountModal,
  };
})();
