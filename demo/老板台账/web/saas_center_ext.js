/* 老板全量台账 · SaaS中心（外购软件资产 · 复合计费账本 · 链接搬货image2image干涉 · API vs RPA对照实验） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "experiments" | "billing"
  let modalEl = null;
  let newModalEl = null;
  let expModalEl = null;
  let openMenuKey = null;

  const MODE_META = {
    api: { cls: "badge-blue", label: "官方授权 API" },
    rpa_local: { cls: "badge-green", label: "本地 RPA · 严禁API" },
    desktop_client: { cls: "badge-gray", label: "客户端 / 算力工具" },
    hybrid_ab: { cls: "badge-amber", label: "🧪 API vs RPA 对照" },
  };

  const STATUS_META = {
    active: { dot: "vc-dot-grn", text: "主力在用" },
    ab_testing: { dot: "vc-dot-amb", text: "A/B 对照测试中" },
    backup: { dot: "vc-dot-amb", text: "备选补充" },
    planned: { dot: "vc-dot-amb", text: "阈值启用计划" },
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

  function renderToolCard(t) {
    const { esc } = B();
    const mode = MODE_META[t.access_mode] || MODE_META.desktop_client;
    const st = STATUS_META[t.status] || STATUS_META.active;
    const isMenuOpen = openMenuKey === t.tool_key;
    const show100Warn = t.per_seat_yearly_yuan > 0 || t.projected_100_yearly_yuan >= 15000;
    const accent = t.theme_color || "#2563EB";

    return `
      <article class="sc-card ${t.status === "ab_testing" ? "is-ab" : ""}" style="--sc-accent:${esc(accent)}">
        <div class="sc-card-top">
          <div class="sc-card-top-badges">
            <span class="badge badge-gray">${esc(t.category_name)}</span>
            <span class="badge ${mode.cls}">${mode.label}</span>
          </div>
          <span class="vc-heat-pill"><i class="vc-dot ${st.dot}"></i>${esc(st.text)}</span>
        </div>
        <div class="sc-card-body">
          <div class="sc-card-title-row">
            <h3 class="vc-card-title" title="${esc(t.tool_name)}">${esc(t.tool_name)}</h3>
            <strong class="sc-eff-cost">¥${t.effective_monthly_yuan}/月</strong>
          </div>
          <p class="vc-card-desc">${esc(t.use_case_summary)}</p>
          <div class="sc-rule-pill ${t.category_key === "social_rpa" ? "is-red" : ""}">
            <strong>干涉 / 规则：</strong>${esc(t.intervention_rule)}
          </div>
          <div class="vc-meta-pair">
            <div class="vc-meta-cell">
              <span>基础订阅 / 席位</span>
              <strong>${esc(t.base_fee_desc)}</strong>
            </div>
            <div class="vc-meta-cell">
              <span>按量：奇豆 / 算力 / 单量</span>
              <strong>${esc(t.usage_fee_desc)}</strong>
            </div>
          </div>
          ${
            show100Warn
              ? `<div class="sc-100-warn">⚠️ 满 100 号规模测算年费：<b>¥${Number(t.projected_100_yearly_yuan).toLocaleString("zh-CN")}/年</b></div>`
              : ""
          }
        </div>
        <div class="vc-card-foot">
          <button type="button" class="btn btn-primary vc-foot-cta" data-sc-open-tool="${esc(t.tool_key)}">查看计费与规则</button>
          <div class="vc-more-wrap">
            <button type="button" class="btn vc-more-btn" title="更多操作" data-sc-menu-toggle="${esc(t.tool_key)}">⋯</button>
            ${
              isMenuOpen
                ? `<div class="vc-more-pop">
                    ${t.vendor_url ? `<a href="${esc(t.vendor_url)}" target="_blank" rel="noopener">↗ 打开厂商官网</a>` : ""}
                    <button type="button" data-sc-open-tool="${esc(t.tool_key)}">✏️ 调整席位与月耗</button>
                    ${t.status === "ab_testing" ? `<button type="button" data-sc-tab="experiments">🧪 看 A/B 对照实测</button>` : ""}
                  </div>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderGalleryGrid(tools) {
    if (!tools.length) {
      return `<div class="empty-state">没有匹配的外购 SaaS 软件或算力工具，试试清空筛选或搜索关键词。</div>`;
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
                <p class="vc-muted">${esc(ex.hypothesis)}</p>
              </div>
              <div class="sc-exp-head-right">
                ${
                  ex.projected_100_savings_yuan > 0
                    ? `<div class="sc-savings-box"><span>满100号对比差额</span><strong>省 ¥${Number(ex.projected_100_savings_yuan).toLocaleString("zh-CN")}/年</strong></div>`
                    : ""
                }
                ${
                  editable
                    ? `<button type="button" class="btn btn-primary btn-sm" data-sc-edit-exp="${esc(ex.id)}">更新观测结论</button>`
                    : ""
                }
              </div>
            </div>
            <div class="sc-ab-grid">
              <div class="sc-ab-col is-a">
                <div class="sc-ab-hdr">
                  <strong>${esc(ex.group_a_label)}</strong>
                  <span>${ex.group_a_accounts} 个账号 · 年软件费 ¥${Number(ex.group_a_yearly_cost_yuan).toLocaleString("zh-CN")}</span>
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
                  <span>${ex.group_b_accounts} 个账号 · 年软件费 ¥${Number(ex.group_b_yearly_cost_yuan).toLocaleString("zh-CN")}</span>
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
            <div class="sc-exp-obs">
              <strong>最新阶段结论（负责人：${esc(ex.owner_staff)}）：</strong>${esc(ex.latest_observation)}
            </div>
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
            <td>${esc(t.category_name)}</td>
            <td><span class="badge ${mode.cls}">${mode.label}</span></td>
            <td>${esc(t.base_fee_desc)}</td>
            <td>${esc(t.usage_fee_desc)}</td>
            <td><strong>¥${t.effective_monthly_yuan}</strong></td>
            <td>¥${Number(t.projected_100_yearly_yuan).toLocaleString("zh-CN")}</td>
            <td class="vc-muted">${esc(t.renewal_date)} · ${esc(t.assigned_staff)}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="vc-pipeline-wrap">
        <div class="vc-panel-hdr">
          <div>
            <h3>跨平台链接搬货 × image2image 强干涉上货 SOP</h3>
            <p class="vc-muted">支持输入闲鱼/淘宝/同行链接快速抓商品，但全流程严禁原图原标上架，必须先经 AI 重绘洗图与文案改写。</p>
          </div>
        </div>
        <div class="vc-stages-row">${stepsHtml}</div>
        <div class="vc-panel-hdr" style="margin-top:22px;">
          <div>
            <h3>外购 SaaS 复合计费总账（基础订阅 + 按号席位 + 按量奇豆/算力）</h3>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>软件名称</th><th>分类</th><th>接入方式</th><th>基础订购/席位</th><th>按量消耗（奇豆/单量/算力）</th><th>当月综合支出</th><th>百号年化测算</th><th>到期 / 负责人</th></tr>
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

    const editForm = editable
      ? `
        <form id="sc-tool-edit-form" class="sc-edit-box">
          <h4>调整在用席位 / 复合月账 / 运维批注</h4>
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>在用账号/席位数</span>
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
                <option value="ab_testing" ${t.status === "ab_testing" ? "selected" : ""}>A/B 对照测试中</option>
                <option value="backup" ${t.status === "backup" ? "selected" : ""}>备选补充</option>
                <option value="planned" ${t.status === "planned" ? "selected" : ""}>阈值启用计划</option>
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
            <button type="submit" class="btn btn-primary">保存计费与批注</button>
          </div>
        </form>
      `
      : `<div class="vc-boss-note"><strong>统筹批注：</strong>${esc(t.ops_note || "")}</div>`;

    modalEl = document.createElement("div");
    modalEl.className = "vc-modal-backdrop";
    modalEl.innerHTML = `
      <div class="vc-modal-shell">
        <div class="vc-modal-head">
          <div>
            <div class="vc-modal-badges">
              <span class="badge badge-gray">${esc(t.category_name)}</span>
              <span class="badge ${mode.cls}">${mode.label}</span>
              <span class="badge badge-blue">当月综合 ¥${t.effective_monthly_yuan} · 百号测算 ¥${Number(t.projected_100_yearly_yuan).toLocaleString("zh-CN")}/年</span>
            </div>
            <h2>${esc(t.tool_name)}</h2>
            <div class="vc-muted">${esc(t.billing_model)}</div>
          </div>
          <div class="vc-modal-head-right">
            ${t.vendor_url ? `<a class="btn" href="${esc(t.vendor_url)}" target="_blank" rel="noopener">↗ 厂商官网</a>` : ""}
            <button type="button" class="btn" data-sc-close-modal="1">✕ 关闭</button>
          </div>
        </div>
        <div class="vc-modal-body">
          <div class="vc-traffic-callout">
            <div><strong>业务用途：</strong>${esc(t.use_case_summary)}</div>
            <div style="margin-top:4px;"><strong>强制干涉与防呆：</strong>${esc(t.intervention_rule)}</div>
            ${t.api_risk_note ? `<div style="margin-top:4px;"><strong>接口与降权评估：</strong>${esc(t.api_risk_note)}</div>` : ""}
          </div>
          <div class="vc-detail-cols">
            <div class="vc-detail-block">
              <h4>优点</h4>
              <ul class="vc-list">${pros}</ul>
            </div>
            <div class="vc-detail-block">
              <h4>缺点 / 成本陷阱</h4>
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
          toast("已更新外购 SaaS 计费与统筹状态", "success");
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
      .map((c) => `<option value="${esc(c.key)}">${esc(c.label)}</option>`)
      .join("");

    newModalEl = document.createElement("div");
    newModalEl.className = "vc-modal-backdrop";
    newModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 登记外部采购 SaaS / 搬货 / 群控 / 算力软件</h2>
            <div class="vc-muted">硬规则防呆：分类选择「群控 / RPA」时严禁接入 API（选中 API 提交将被系统直接拦截）。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn" data-sc-close-modal="1">✕ 关闭</button>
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
              <span>接入模式（社媒禁选 API）*</span>
              <select name="access_mode">
                <option value="desktop_client">桌面客户端 / 网页工具</option>
                <option value="rpa_local">纯本地 RPA 模拟（禁 API）</option>
                <option value="api">官方服务市场授权 API</option>
                <option value="hybrid_ab">API vs RPA 对照实验</option>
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
              <span>按量月消耗预估（奇豆/单量/算力 元/月）</span>
              <input type="number" name="monthly_usage_yuan" value="30" min="0" />
            </label>
            <label class="vc-form-block">
              <span>在用账号/席位数</span>
              <input type="number" name="active_seats" value="1" min="1" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>核心用途与干涉规则</span>
            <textarea name="use_case_summary" rows="2" placeholder="说明怎么搬货/怎么用，及强制洗图/禁API要求..."></textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn" data-sc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">登记并校验 SaaS 资产</button>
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
        toast("已登记并校验外购 SaaS 资产", "success");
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
            <h2>更新 A/B 对照实验观测结论</h2>
            <div class="vc-muted">${esc(ex.title)}</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn" data-sc-close-modal="1">✕ 关闭</button>
          </div>
        </div>
        <form id="sc-exp-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>当前实验裁决</span>
              <select name="verdict">
                <option value="running" ${ex.verdict === "running" ? "selected" : ""}>🧪 持续跑 14 天 A/B 观测中</option>
                <option value="rpa_win" ${ex.verdict === "rpa_win" ? "selected" : ""}>🟢 RPA 胜出（省2万年费且曝光更高）</option>
                <option value="api_win" ${ex.verdict === "api_win" ? "selected" : ""}>🔵 API 胜出（高并发效率明显占优）</option>
                <option value="hybrid_keep" ${ex.verdict === "hybrid_keep" ? "selected" : ""}>🧭 双轨并存（虚拟走API · 实物走RPA）</option>
                <option value="rule_locked" ${ex.verdict === "rule_locked" ? "selected" : ""}>🔒 已定版红线锁定</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>裁决展示标签</span>
              <input name="verdict_label" value="${esc(ex.verdict_label)}" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>实测观测记录（日均曝光、降权异常、转化率与决策依据）</span>
            <textarea name="latest_observation" rows="4">${esc(ex.latest_observation)}</textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn" data-sc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">保存实验观测结论</button>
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
        toast("已更新 A/B 实验观测记录", "success");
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
          searchPlaceholder: "搜外购软件 / 搬货 / image2image / 闲管家 / 阿奇索 / 群控RPA / 录播...",
          chips: [
            { value: "ALL", label: "全部软件", count: sc.tools.length },
            { value: "copy_listing", label: "搬货 & 洗图", count: catCounts.copy_listing || 0, dot: "grn" },
            { value: "xianyu_ecom", label: "电商/闲管家API", count: catCounts.xianyu_ecom || 0, dot: "amb" },
            { value: "social_rpa", label: "群控RPA(禁API)", count: catCounts.social_rpa || 0, dot: "red" },
            { value: "live_media", label: "直播录像/配音", count: catCounts.live_media || 0 },
            { value: "spy_research", label: "选品监控", count: catCounts.spy_research || 0 },
            { value: "infra_ai", label: "AI 赛马算力", count: catCounts.infra_ai || 0 },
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
            <span class="sub">外购软件与复合计费台账 · 搬货强制 image2image 重绘 · 社媒禁API · 闲鱼 API vs RPA 对照实验</span>
          </div>
          <div class="vi-actions">
            ${editable ? `<button type="button" class="btn btn-primary btn-sm" data-sc-new-tool="1">+ 登记外购 SaaS</button>` : ""}
          </div>
        </header>

        <div class="sc-kpi-row">
          <div class="sc-kpi-card">
            <span>在管外购 SaaS</span>
            <strong>${sc.summary.tool_count} 款</strong>
            <em>涵盖搬货/发卡/群控/录播/AI</em>
          </div>
          <div class="sc-kpi-card">
            <span>当月综合支出（实估）</span>
            <strong>¥${Number(sc.summary.total_monthly_yuan).toLocaleString("zh-CN")}/月</strong>
            <em>基础 ¥${sc.summary.total_base_monthly_yuan} + 席位 ¥${sc.summary.total_seat_monthly_yuan} + 按量 ¥${sc.summary.total_usage_monthly_yuan}</em>
          </div>
          <div class="sc-kpi-card is-warn">
            <span>闲鱼满 100 号 API 预警</span>
            <strong>¥${Number(sc.summary.xianyu_100_api_yearly_yuan).toLocaleString("zh-CN")}/年</strong>
            <em>先跑 5 号闲管家 vs 5 号 RPA 对照</em>
          </div>
          <div class="sc-kpi-card">
            <span>A/B 实验与红线规则</span>
            <strong>${sc.summary.experiment_count} 组实跑</strong>
            <em>社媒严禁API · 搬货必过重绘</em>
          </div>
        </div>

        <details class="oc-strategy-pill">
          <summary>💡 SaaS 采购与风控铁律：社媒群控<b>严禁接 API</b>；闲鱼先跑 5+5 对照测降权（百号年省 <b>¥2万</b>）；搬货必须过 <b>image2image</b> 重绘；盯死基础费+奇豆/算力 · 点开看详情 ▸</summary>
          <div class="vc-risk-grid">${ruleRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-sc-tab="gallery"><span>1. 外购软件库与复合计费</span><em>${sc.summary.tool_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "experiments" ? "on" : ""}" data-sc-tab="experiments"><span>2. API vs RPA 对照实验</span><em>${sc.summary.experiment_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "billing" ? "on" : ""}" data-sc-tab="billing"><span>3. 复合计费总表 & 搬货洗图SOP</span><em>${sc.summary.tool_count}</em></button>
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
      if (!e.target.closest(".vc-more-wrap") && openMenuKey) {
        openMenuKey = null;
        if (B().state.view === "saas_center") B().renderCurrentView();
      }
      const tabBtn = e.target.closest("[data-sc-tab]");
      if (tabBtn) {
        activeTab = tabBtn.getAttribute("data-sc-tab") || "gallery";
        openMenuKey = null;
        B().renderCurrentView();
        return;
      }
      const menuBtn = e.target.closest("[data-sc-menu-toggle]");
      if (menuBtn) {
        e.stopPropagation();
        const k = menuBtn.getAttribute("data-sc-menu-toggle");
        openMenuKey = openMenuKey === k ? null : k;
        B().renderCurrentView();
        return;
      }
      const openBtn = e.target.closest("[data-sc-open-tool]");
      if (openBtn) {
        openMenuKey = null;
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
