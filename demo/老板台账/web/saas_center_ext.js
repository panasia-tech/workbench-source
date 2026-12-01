/* 老板全量台账 · SaaS中心（极简留白视觉画廊 · 复合计费 · 搬货AI洗图 · 社媒禁接口 · 强制折叠规范） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "experiments" | "billing"
  let modalEl = null;
  let newModalEl = null;
  let expModalEl = null;

  const MODE_META = {
    api: { cls: "badge-gray", label: "官方接口" },
    rpa_local: { cls: "badge-green", label: "本地模拟 · 禁接口" },
    desktop_client: { cls: "badge-gray", label: "桌面客户端" },
    hybrid_ab: { cls: "badge-amber", label: "🧪 5+5 对照中" },
  };

  const CAT_SHORT_LABEL = {
    copy_listing: "搬货 & 洗图",
    xianyu_ecom: "电商与发货",
    social_rpa: "群控(禁接口)",
    live_media: "录播与剪辑",
    spy_research: "选品监控",
    infra_ai: "AI 算力",
  };

  const STATUS_META = {
    active: { dot: "vc-dot-grn", text: "主力在用" },
    ab_testing: { dot: "vc-dot-amb", text: "对照测试中" },
    backup: { dot: "", text: "备选补充" },
    planned: { dot: "", text: "按需启用" },
  };

  const VERDICT_BADGE = {
    running: "badge-amber",
    api_win: "badge-blue",
    rpa_win: "badge-green",
    hybrid_keep: "badge-blue",
    rule_locked: "badge-green",
  };

  function getSC() {
    const sc = (B().state.boot && B().state.boot.saas_center) || {};
    return {
      categories: Array.isArray(sc.categories) ? sc.categories : [],
      tools: Array.isArray(sc.tools) ? sc.tools : [],
      experiments: Array.isArray(sc.experiments) ? sc.experiments : [],
      copySteps: Array.isArray(sc.copy_intervention_steps) ? sc.copy_intervention_steps : [],
      rules: Array.isArray(sc.governance_rules) ? sc.governance_rules : [],
      summary: sc.summary || {
        tool_count: 16,
        experiment_count: 3,
        total_monthly_yuan: 0,
        total_base_monthly_yuan: 0,
        total_usage_monthly_yuan: 0,
        total_seat_monthly_yuan: 0,
        xianyu_100_api_yearly_yuan: 20360,
      },
    };
  }

  function canEditMeta() {
    const st = B().state || {};
    return st.viewerRole === "boss" || (st.viewerRole === "supervisor" && (!st.viewerStaff || st.viewerStaff === "周安"));
  }

  function shortBillingHint(t) {
    if (t.per_seat_yearly_yuan > 0) return `¥${t.per_seat_yearly_yuan}/号/年`;
    if (t.tool_key === "agiso_saas") return "月费 + 奇豆";
    if (t.base_monthly_yuan === 0 && t.monthly_usage_yuan > 0) return "纯按量扣费";
    if (t.monthly_usage_yuan > 0) return "月费 + 按量";
    return "按月订阅";
  }

  function shortRedlineHint(t) {
    if (t.category_key === "social_rpa") return { text: "严禁接接口", tone: "red" };
    if (t.per_seat_yearly_yuan > 0 || t.projected_100_yearly_yuan >= 15000) {
      return { text: `百号 ¥${Math.round(t.projected_100_yearly_yuan / 10000 * 10) / 10}万/年`, tone: "amber" };
    }
    if (t.category_key === "copy_listing") return { text: "必过 AI 洗图", tone: "amber" };
    if (t.category_key === "live_media") return { text: "重剪 / 正版素材", tone: "neutral" };
    if (t.category_key === "spy_research") return { text: "当天选品上货", tone: "neutral" };
    return { text: "控量防超支", tone: "neutral" };
  }

  function toolMonoMark(t) {
    const clean = String(t.tool_name || "S").replace(/[·/（( ].*$/, "").trim();
    return clean.slice(0, 2);
  }

  function filterTools(list) {
    const { getViewDim } = B();
    const dim = getViewDim("saas_center");
    return list.filter((t) => {
      if (dim.status && dim.status !== "ALL" && t.category_key !== dim.status) {
        return false;
      }
      if (!dim.q) return true;
      const needle = dim.q.trim().toLowerCase();
      const hay = [
        t.tool_name,
        t.category_name,
        t.access_mode_label,
        t.billing_model,
        t.base_fee_desc,
        t.usage_fee_desc,
        t.use_case_summary,
        t.intervention_rule,
        t.ops_note,
      ].join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }

  function closeAllModals() {
    if (modalEl) { modalEl.remove(); modalEl = null; }
    if (newModalEl) { newModalEl.remove(); newModalEl = null; }
    if (expModalEl) { expModalEl.remove(); expModalEl = null; }
  }

  function renderToolCover(t) {
    const { esc } = B();
    const catShort = CAT_SHORT_LABEL[t.category_key] || t.category_name;
    const catChip = `<span class="badge badge-gray">${esc(catShort)}</span>`;
    let modeChip = "";
    if (t.access_mode === "rpa_local") modeChip = `<span class="badge badge-green">本地模拟 · 禁接口</span>`;
    else if (t.access_mode === "hybrid_ab") modeChip = `<span class="badge badge-amber">🧪 5+5 对照</span>`;
    else if (t.access_mode === "api") modeChip = `<span class="badge badge-gray">官方接口</span>`;

    if (t.cover_image) {
      return `
        <div class="vc-clean-cover is-photo" data-sc-open-tool="${esc(t.tool_key)}">
          <img src="${esc(t.cover_image)}" alt="${esc(t.tool_name)}" loading="lazy" />
          <div class="oc-cover-scrim"></div>
          <div class="vc-cover-top">${catChip}${modeChip}</div>
        </div>
      `;
    }

    const accent = t.theme_color || "#2563EB";
    const shortTitle = String(t.tool_name || "").split("·")[0].trim();
    return `
      <div class="vc-clean-cover vc-mono-cover" style="--vc-accent:${esc(accent)}" data-sc-open-tool="${esc(t.tool_key)}">
        <div class="vc-cover-top">${catChip}${modeChip}</div>
        <div class="vc-mono-center">
          <div class="vc-mono-emblem">${esc(toolMonoMark(t))}</div>
          <div class="vc-mono-name">${esc(shortTitle)}</div>
          <div class="vc-mono-sub">${esc((MODE_META[t.access_mode] || MODE_META.desktop_client).label)}</div>
        </div>
      </div>
    `;
  }

  function renderToolCard(t) {
    const { esc, renderRowActions } = B();
    const st = STATUS_META[t.status] || STATUS_META.active;
    const redline = shortRedlineHint(t);
    const shortTitle = String(t.tool_name || "");

    return `
      <article class="sc-card ${t.status === "ab_testing" ? "is-ab" : ""}">
        ${renderToolCover(t)}
        <div class="sc-card-body">
          <div class="sc-card-title-row">
            <h3 class="vc-card-title" title="${esc(shortTitle)}">${esc(shortTitle)}</h3>
            <strong class="sc-eff-cost">¥${t.effective_monthly_yuan}/月</strong>
          </div>
          <div class="vc-mini-metrics">
            <div class="vc-mini-metric">
              <span>计费方式</span>
              <strong>${esc(shortBillingHint(t))}</strong>
            </div>
            <div class="vc-mini-metric ${redline.tone === "red" ? "is-red" : redline.tone === "amber" ? "is-amber" : ""}">
              <span>核心红线</span>
              <strong>${esc(redline.text)}</strong>
            </div>
          </div>
        </div>
        <div class="vc-card-foot">
          <span class="vc-mini-status">
            ${st.dot ? `<i class="vc-dot ${st.dot}"></i>` : ""}
            ${esc(st.text)}
          </span>
          ${renderRowActions(
            `<button type="button" class="btn btn-primary btn-xs" data-sc-open-tool="${esc(t.tool_key)}">看计费与规则</button>`,
            [
              t.vendor_url ? `<a class="row-menu-link" href="${esc(t.vendor_url)}" target="_blank" rel="noopener noreferrer">↗ 打开厂商官网</a>` : "",
              `<button type="button" data-sc-open-tool="${esc(t.tool_key)}">✏️ 调整席位与月耗</button>`,
              t.status === "ab_testing" ? `<button type="button" data-sc-tab="experiments">🧪 看 5+5 对照实测</button>` : "",
            ]
          )}
        </div>
      </article>
    `;
  }

  function renderGalleryGrid(tools) {
    if (!tools.length) {
      return `<div class="empty-state">没有匹配的外购软件，点全部筛选或换个关键词试试。</div>`;
    }
    return `<div class="vc-cards-grid">${tools.map(renderToolCard).join("")}</div>`;
  }

  function renderExperimentsTab(sc) {
    const { esc } = B();
    const editable = canEditMeta();
    const cardsHtml = (sc.experiments || [])
      .map((ex) => {
        const ga = ex.group_a_metrics || {};
        const gb = ex.group_b_metrics || {};
        const badgeCls = VERDICT_BADGE[ex.verdict] || "badge-gray";
        return `
          <article class="sc-exp-card">
            <div class="sc-exp-head">
              <div>
                <div class="sc-exp-badges">
                  <span class="badge badge-gray">${esc(ex.platform_scope)}</span>
                  <span class="badge ${badgeCls}">${esc(ex.verdict_label)}</span>
                </div>
                <h3>${esc(ex.title)}</h3>
              </div>
              <div class="sc-exp-head-right">
                ${
                  ex.projected_100_savings_yuan > 0
                    ? `<div class="sc-savings-box"><span>满100号对比差额</span><strong>省 ¥${Number(ex.projected_100_savings_yuan).toLocaleString("zh-CN")}/年</strong></div>`
                    : ""
                }
                ${
                  editable
                    ? `<button type="button" class="btn btn-primary btn-xs" data-sc-edit-exp="${esc(ex.id)}">更新结论</button>`
                    : ""
                }
              </div>
            </div>
            <div class="sc-ab-grid">
              <div class="sc-ab-col is-a">
                <div class="sc-ab-hdr">
                  <strong>${esc(ex.group_a_label)}</strong>
                  <span>${ex.group_a_accounts} 个号 · 年费 ¥${Number(ex.group_a_yearly_cost_yuan).toLocaleString("zh-CN")}</span>
                </div>
                <ul class="sc-ab-metrics">
                  <li><span>日均曝光：</span><strong>${esc(ga.avg_daily_exposure || "-")}</strong></li>
                  <li><span>咨询 / 想要率：</span><strong>${esc(ga.consult_rate || "-")}</strong></li>
                  <li><span>成交转化率：</span><strong>${esc(ga.order_conv || "-")}</strong></li>
                  <li><span>运维复杂度：</span><strong>${esc(ga.ops_effort || "-")}</strong></li>
                  <li><span>百号缩放成本：</span><strong>${esc(ga.scale_100_cost || "-")}</strong></li>
                </ul>
              </div>
              <div class="sc-ab-col is-b">
                <div class="sc-ab-hdr">
                  <strong>${esc(ex.group_b_label)}</strong>
                  <span>${ex.group_b_accounts} 个号 · 年费 ¥${Number(ex.group_b_yearly_cost_yuan).toLocaleString("zh-CN")}</span>
                </div>
                <ul class="sc-ab-metrics">
                  <li><span>日均曝光：</span><strong>${esc(gb.avg_daily_exposure || "-")}</strong></li>
                  <li><span>咨询 / 想要率：</span><strong>${esc(gb.consult_rate || "-")}</strong></li>
                  <li><span>成交转化率：</span><strong>${esc(gb.order_conv || "-")}</strong></li>
                  <li><span>运维复杂度：</span><strong>${esc(gb.ops_effort || "-")}</strong></li>
                  <li><span>百号缩放成本：</span><strong>${esc(gb.scale_100_cost || "-")}</strong></li>
                </ul>
              </div>
            </div>
            <details class="vc-mini-fold">
              <summary>📝 展开看实验假设与最新观测记录（负责：${esc(ex.owner_staff)}）▸</summary>
              <div class="vc-mini-fold-body">
                <div><strong>实验假设：</strong>${esc(ex.hypothesis)}</div>
                <div style="margin-top:6px;"><strong>最新结论：</strong>${esc(ex.latest_observation)}</div>
              </div>
            </details>
          </article>
        `;
      })
      .join("");

    return `<div class="sc-exp-list">${cardsHtml}</div>`;
  }

  function renderBillingAndSopTab(sc, toolsList) {
    const { esc } = B();
    const stepsHtml = (sc.copySteps || [])
      .map(
        (s, idx) => `
          <div class="vc-stage-card">
            <div class="vc-stage-no">第 ${s.step_no} 步 · ${esc(s.tool)}</div>
            <div class="vc-stage-title">${esc(s.title)}</div>
            <div class="vc-stage-desc">${esc(s.desc)}</div>
            <div class="vc-stage-rule">强制干涉：${esc(s.guard)}</div>
          </div>
          ${idx < sc.copySteps.length - 1 ? `<div class="vc-stage-arrow">➜</div>` : ""}
        `
      )
      .join("");

    const rowsHtml = (toolsList || sc.tools || [])
      .map((t) => {
        const mode = MODE_META[t.access_mode] || MODE_META.desktop_client;
        return `
          <tr>
            <td><button type="button" class="vc-plat-link" data-sc-open-tool="${esc(t.tool_key)}"><strong>${esc(t.tool_name)}</strong></button></td>
            <td>${esc(CAT_SHORT_LABEL[t.category_key] || t.category_name)}</td>
            <td><span class="badge ${mode.cls}">${mode.label}</span></td>
            <td><strong>¥${t.effective_monthly_yuan}</strong></td>
            <td>¥${Number(t.projected_100_yearly_yuan).toLocaleString("zh-CN")}</td>
            <td class="vc-muted">${esc(t.renewal_date)} · ${esc(t.assigned_staff)}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>🎨 展开看：跨平台搬货 4 步 AI 洗图重绘流程（抓链接 → AI 重绘 → 改标题 → 试跑）▸</summary>
          <div class="vc-stages-row" style="margin-top:12px;">${stepsHtml}</div>
        </details>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>软件名称（点开改席位/看按量）</th><th>分类</th><th>接入方式</th><th>当月综合支出</th><th>百号年化测算</th><th>到期 / 负责人</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openToolModal(toolKey) {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const sc = getSC();
    const t = sc.tools.find((x) => x.tool_key === toolKey);
    if (!t) return;
    const mode = MODE_META[t.access_mode] || MODE_META.desktop_client;
    const editable = canEditMeta();

    const pros = (t.pros || []).map((x) => `<li>✅ ${esc(x)}</li>`).join("") || "<li class='vc-muted'>常规工具组件</li>";
    const cons = (t.cons || []).map((x) => `<li>⚠️ ${esc(x)}</li>`).join("") || "<li class='vc-muted'>无特殊限制</li>";
    const thumbHtml = t.cover_image
      ? `<img src="${esc(t.cover_image)}" alt="${esc(t.tool_name)}" class="vc-modal-thumb" />`
      : "";

    const editForm = editable
      ? `
        <details class="vc-mini-fold" style="margin-top:16px;">
          <summary>✏️ 调整在用席位 / 月费 / 按量消耗 / 批注 ▸</summary>
          <form id="sc-tool-edit-form" class="sc-edit-box">
            <div class="vc-form-grid">
              <label class="vc-form-block">
                <span>在用账号 / 席位数</span>
                <input type="number" name="active_seats" min="1" value="${t.active_seats}" />
              </label>
              <label class="vc-form-block">
                <span>基础软件月费（元/月）</span>
                <input type="number" name="base_monthly_yuan" min="0" value="${t.base_monthly_yuan}" />
              </label>
              <label class="vc-form-block">
                <span>单账号年费（元/号/年，如闲管家200）</span>
                <input type="number" name="per_seat_yearly_yuan" min="0" value="${t.per_seat_yearly_yuan}" />
              </label>
              <label class="vc-form-block">
                <span>当月按量消耗（奇豆/单量/算力 元/月）</span>
                <input type="number" name="monthly_usage_yuan" min="0" value="${t.monthly_usage_yuan}" />
              </label>
              <label class="vc-form-block">
                <span>状态</span>
                <select name="status">
                  <option value="active" ${t.status === "active" ? "selected" : ""}>主力在用</option>
                  <option value="ab_testing" ${t.status === "ab_testing" ? "selected" : ""}>对照测试中</option>
                  <option value="backup" ${t.status === "backup" ? "selected" : ""}>备选补充</option>
                  <option value="planned" ${t.status === "planned" ? "selected" : ""}>按需启用</option>
                </select>
              </label>
              <label class="vc-form-block">
                <span>续费日期 / 规则</span>
                <input name="renewal_date" value="${esc(t.renewal_date)}" />
              </label>
            </div>
            <label class="vc-form-block">
              <span>统筹批注</span>
              <textarea name="ops_note" rows="2">${esc(t.ops_note || "")}</textarea>
            </label>
            <div class="vc-modal-actions">
              <button type="submit" class="btn btn-primary btn-sm">保存计费与批注</button>
            </div>
          </form>
        </details>
      `
      : (t.ops_note ? `<div class="vc-mini-fold-body" style="margin-top:14px;"><strong>统筹批注：</strong>${esc(t.ops_note)}</div>` : "");

    modalEl = document.createElement("div");
    modalEl.className = "vc-modal-backdrop";
    modalEl.innerHTML = `
      <div class="vc-modal-shell">
        <div class="vc-modal-head">
          <div>
            <div class="vc-modal-badges">
              <span class="badge badge-gray">${esc(CAT_SHORT_LABEL[t.category_key] || t.category_name)}</span>
              <span class="badge ${mode.cls}">${mode.label}</span>
              <span class="badge badge-gray">当月 ¥${t.effective_monthly_yuan} · 百号 ¥${Number(t.projected_100_yearly_yuan).toLocaleString("zh-CN")}/年</span>
            </div>
            <h2>${esc(t.tool_name)}</h2>
            <div class="cell-sub">${esc(t.billing_model)} ｜ 基础：${esc(t.base_fee_desc)} ｜ 按量：${esc(t.usage_fee_desc)}</div>
          </div>
          <div class="vc-modal-head-right">
            ${t.vendor_url ? `<a class="btn btn-outline btn-xs" href="${esc(t.vendor_url)}" target="_blank" rel="noopener">↗ 厂商官网</a>` : ""}
            <button type="button" class="btn btn-outline btn-xs" data-sc-close-modal="1">✕</button>
          </div>
        </div>
        <div class="vc-modal-body">
          <div class="vc-modal-summary-strip">
            ${thumbHtml}
            <div class="vc-modal-facts">
              <div><span>业务用途：</span>${esc(t.use_case_summary)}</div>
              <div><span>强制干涉：</span><strong>${esc(t.intervention_rule)}</strong></div>
              ${t.api_risk_note ? `<div><span>风险评估：</span>${esc(t.api_risk_note)}</div>` : ""}
            </div>
          </div>
          <div class="vc-detail-cols">
            <div class="vc-detail-block">
              <h4>优点</h4>
              <ul class="vc-list">${pros}</ul>
            </div>
            <div class="vc-detail-block">
              <h4>缺点 / 成本提醒</h4>
              <ul class="vc-list">${cons}</ul>
            </div>
          </div>
          ${editForm}
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl || e.target.closest("[data-sc-close-modal]")) closeAllModals();
    });

    const form = modalEl.querySelector("#sc-tool-edit-form");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try {
          await apiCall("/api/saas-center/tools/update", {
            tool_key: t.tool_key,
            active_seats: Number(fd.get("active_seats") || 1),
            base_monthly_yuan: Number(fd.get("base_monthly_yuan") || 0),
            per_seat_yearly_yuan: Number(fd.get("per_seat_yearly_yuan") || 0),
            monthly_usage_yuan: Number(fd.get("monthly_usage_yuan") || 0),
            status: fd.get("status"),
            renewal_date: fd.get("renewal_date"),
            ops_note: fd.get("ops_note"),
          });
          toast("已更新外购软件计费与状态", "success");
          await reloadData();
          openToolModal(t.tool_key);
        } catch (err) {
          toast(err.message || "更新失败", "error");
        }
      });
    }
  }

  function openNewToolModal() {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const sc = getSC();
    const catOpts = (sc.categories || [])
      .filter((c) => c.key !== "all")
      .map((c) => `<option value="${esc(c.key)}">${esc(CAT_SHORT_LABEL[c.key] || c.label)}</option>`)
      .join("");

    newModalEl = document.createElement("div");
    newModalEl.className = "vc-modal-backdrop";
    newModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 登记外购软件 / 搬货 / 群控工具</h2>
            <div class="cell-sub">群控工具严禁接入第三方接口（选中官方接口提交时系统自动拦截）</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-sc-close-modal="1">✕</button>
          </div>
        </div>
        <form id="sc-new-tool-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>英文唯一标识 *</span>
              <input name="tool_key" required placeholder="例如：duoduo_copy_pro" />
            </label>
            <label class="vc-form-block">
              <span>软件 / 平台名称 *</span>
              <input name="tool_name" required placeholder="例如：多多大师 · 搬货助手" />
            </label>
            <label class="vc-form-block">
              <span>所属分类 *</span>
              <select name="category_key">${catOpts}</select>
            </label>
            <label class="vc-form-block">
              <span>接入模式（群控禁接接口）*</span>
              <select name="access_mode">
                <option value="desktop_client">桌面客户端 / 网页工具</option>
                <option value="rpa_local">本地模拟点击（禁接口）</option>
                <option value="api">官方授权接口</option>
                <option value="hybrid_ab">接口 vs 本地模拟对照</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>基础软件月费（元/月）</span>
              <input type="number" name="base_monthly_yuan" value="99" min="0" />
            </label>
            <label class="vc-form-block">
              <span>按账号年费（元/号/年，无填 0）</span>
              <input type="number" name="per_seat_yearly_yuan" value="0" min="0" />
            </label>
            <label class="vc-form-block">
              <span>按量月消耗（奇豆/单量/算力 元/月）</span>
              <input type="number" name="monthly_usage_yuan" value="30" min="0" />
            </label>
            <label class="vc-form-block">
              <span>在用账号 / 席位数</span>
              <input type="number" name="active_seats" value="1" min="1" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>核心用途与防呆规则</span>
            <textarea name="use_case_summary" rows="2" placeholder="说明怎么搬货/怎么用，以及洗图或禁接口要求..."></textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-sc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">登记并校验</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(newModalEl);

    newModalEl.addEventListener("click", (e) => {
      if (e.target === newModalEl || e.target.closest("[data-sc-close-modal]")) closeAllModals();
    });

    const form = newModalEl.querySelector("#sc-new-tool-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        await apiCall("/api/saas-center/tools", {
          tool_key: fd.get("tool_key"),
          tool_name: fd.get("tool_name"),
          category_key: fd.get("category_key"),
          access_mode: fd.get("access_mode"),
          base_monthly_yuan: Number(fd.get("base_monthly_yuan") || 0),
          per_seat_yearly_yuan: Number(fd.get("per_seat_yearly_yuan") || 0),
          monthly_usage_yuan: Number(fd.get("monthly_usage_yuan") || 0),
          active_seats: Number(fd.get("active_seats") || 1),
          use_case_summary: fd.get("use_case_summary"),
        });
        toast("已登记外购软件", "success");
        closeAllModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "规则校验拦截", "error");
      }
    });
  }

  function openExperimentModal(expId) {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const sc = getSC();
    const ex = sc.experiments.find((x) => x.id === expId);
    if (!ex) return;

    expModalEl = document.createElement("div");
    expModalEl.className = "vc-modal-backdrop";
    expModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>更新 5+5 对照实验结论</h2>
            <div class="cell-sub">${esc(ex.title)}</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-sc-close-modal="1">✕</button>
          </div>
        </div>
        <form id="sc-exp-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>当前裁决</span>
              <select name="verdict">
                <option value="running" ${ex.verdict === "running" ? "selected" : ""}>🧪 持续 14 天观测中</option>
                <option value="rpa_win" ${ex.verdict === "rpa_win" ? "selected" : ""}>🟢 本地模拟胜出（百号省 2 万）</option>
                <option value="api_win" ${ex.verdict === "api_win" ? "selected" : ""}>🔵 官方接口胜出（高并发占优）</option>
                <option value="hybrid_keep" ${ex.verdict === "hybrid_keep" ? "selected" : ""}>🧭 双轨并存（虚拟接口 · 实物模拟）</option>
                <option value="rule_locked" ${ex.verdict === "rule_locked" ? "selected" : ""}>🔒 已定版红线锁定</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>裁决标签</span>
              <input name="verdict_label" value="${esc(ex.verdict_label)}" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>实测观测记录（日均曝光、降权异常与转化对比）</span>
            <textarea name="latest_observation" rows="4">${esc(ex.latest_observation)}</textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-sc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">保存观测结论</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(expModalEl);

    expModalEl.addEventListener("click", (e) => {
      if (e.target === expModalEl || e.target.closest("[data-sc-close-modal]")) closeAllModals();
    });

    const form = expModalEl.querySelector("#sc-exp-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        await apiCall("/api/saas-center/experiments/update", {
          experiment_id: ex.id,
          verdict: fd.get("verdict"),
          verdict_label: fd.get("verdict_label"),
          latest_observation: fd.get("latest_observation"),
        });
        toast("已更新对照实验结论", "success");
        closeAllModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "更新失败", "error");
      }
    });
  }

  function renderSaasCenterView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const sc = getSC();
    const dim = getViewDim("saas_center");
    const filtered = filterTools(sc.tools);
    const editable = canEditMeta();

    const ruleRows = (sc.rules || [])
      .map(
        (r) => `
          <div class="vc-risk-item is-${esc(r.level)}">
            <strong>${r.level === "red" ? "🔴" : "🟡"} ${esc(r.title)}</strong>
            <p>${esc(r.detail)}</p>
          </div>
        `
      )
      .join("");

    let bodyHtml = "";
    if (activeTab === "experiments") {
      bodyHtml = renderExperimentsTab(sc);
    } else if (activeTab === "billing") {
      bodyHtml = renderBillingAndSopTab(sc, filtered);
    } else {
      const catCounts = {};
      sc.tools.forEach((t) => {
        catCounts[t.category_key] = (catCounts[t.category_key] || 0) + 1;
      });
      bodyHtml = `
        ${renderLedgerDimBar("saas_center", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜外购软件 / 搬货 / 洗图 / 闲管家 / 阿奇索 / 群控...",
          chips: [
            { value: "ALL", label: "全部软件", count: sc.tools.length },
            { value: "copy_listing", label: "搬货 & 洗图", count: catCounts.copy_listing || 0, dot: "grn" },
            { value: "xianyu_ecom", label: "电商与发货", count: catCounts.xianyu_ecom || 0, dot: "amb" },
            { value: "social_rpa", label: "群控(禁接口)", count: catCounts.social_rpa || 0, dot: "red" },
            { value: "live_media", label: "录播与剪辑", count: catCounts.live_media || 0 },
            { value: "spy_research", label: "选品监控", count: catCounts.spy_research || 0 },
            { value: "infra_ai", label: "AI 算力", count: catCounts.infra_ai || 0 },
          ],
        })}
        ${renderGroupedOrPagedRows("saas_center", filtered, {
          dim,
          renderGalleryFn: (rows) => renderGalleryGrid(rows),
          renderTableFn: (rows) => renderBillingAndSopTab(sc, rows),
        })}
      `;
    }

    return `
      <div class="vc-root sc-root">
        <header class="vi-head">
          <div class="vi-title-row">
            <h2>SaaS中心 ${qTip("saas_center_rules")}</h2>
          </div>
          <div class="vi-actions">
            ${editable ? `<button type="button" class="btn btn-primary btn-sm" data-sc-new-tool="1">+ 登记外购软件</button>` : ""}
          </div>
        </header>

        <details class="oc-strategy-pill">
          <summary>💡 ${sc.summary.tool_count} 款外购软件 · 本月实估 ¥${Number(sc.summary.total_monthly_yuan).toLocaleString("zh-CN")}/月 · 闲鱼满百号年费预警 ¥${Number(sc.summary.xianyu_100_api_yearly_yuan).toLocaleString("zh-CN")}（先跑 5+5 对照）· 点开看拆分与红线 ▸</summary>
          <div class="sc-kpi-row" style="margin-top:12px;">
            <div class="sc-kpi-card">
              <span>在管外购软件</span>
              <strong>${sc.summary.tool_count} 款</strong>
              <em>搬货 / 发卡 / 群控 / 录播 / AI</em>
            </div>
            <div class="sc-kpi-card">
              <span>本月综合支出</span>
              <strong>¥${Number(sc.summary.total_monthly_yuan).toLocaleString("zh-CN")}/月</strong>
              <em>基础 ¥${sc.summary.total_base_monthly_yuan} + 席位 ¥${sc.summary.total_seat_monthly_yuan} + 按量 ¥${sc.summary.total_usage_monthly_yuan}</em>
            </div>
            <div class="sc-kpi-card is-warn">
              <span>百号官方接口预警</span>
              <strong>¥${Number(sc.summary.xianyu_100_api_yearly_yuan).toLocaleString("zh-CN")}/年</strong>
              <em>先用 5 号对比 5 号本地模拟</em>
            </div>
            <div class="sc-kpi-card">
              <span>对照实验与红线</span>
              <strong>${sc.summary.experiment_count} 组实跑</strong>
              <em>群控禁接口 · 搬货必 AI 洗图</em>
            </div>
          </div>
          <div class="vc-risk-grid" style="margin-top:12px;">${ruleRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-sc-tab="gallery"><span>1. 外购软件画廊</span><em>${sc.summary.tool_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "experiments" ? "on" : ""}" data-sc-tab="experiments"><span>2. 5+5 对照实验</span><em>${sc.summary.experiment_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "billing" ? "on" : ""}" data-sc-tab="billing"><span>3. 月账单与搬货流程</span><em>${sc.summary.tool_count}</em></button>
          </div>
        </nav>

        ${bodyHtml}
      </div>
    `;
  }

  let eventsBound = false;
  function bindSaasCenterEvents() {
    if (eventsBound) return;
    eventsBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
    document.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-sc-tab]");
      if (tabBtn) {
        activeTab = tabBtn.getAttribute("data-sc-tab") || "gallery";
        B().renderCurrentView();
        return;
      }
      const openBtn = e.target.closest("[data-sc-open-tool]");
      if (openBtn) {
        openToolModal(openBtn.getAttribute("data-sc-open-tool"));
        return;
      }
      if (e.target.closest("[data-sc-new-tool]")) {
        openNewToolModal();
        return;
      }
      const expBtn = e.target.closest("[data-sc-edit-exp]");
      if (expBtn) {
        openExperimentModal(expBtn.getAttribute("data-sc-edit-exp"));
      }
    });
  }

  window.LedgerSaasCenter = {
    renderSaasCenterView,
    bindSaasCenterEvents,
    openToolModal,
    openNewToolModal,
  };
})();
