/* 老板全量台账 · 内容分发中心（授权搬运二创 + Agent 代码生成动画 · 赛马选优 · 直连抖快红小店与MCN） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "jobs" | "matrix"
  let modalEl = null;
  let newPipeModalEl = null;
  let newJobModalEl = null;

  const PLAT_LABELS = {
    douyin_shop: "抖店 · 小黄车",
    kuaishou_shop: "快手小店 · 挂车",
    xhs_shop: "小红书小店 · 商品卡",
    wechat_channels: "微信视频号",
    x_twitter: "X / Twitter 矩阵",
    bilibili: "Bilibili 专栏/视频",
  };

  const GOAL_LABELS = {
    shop_cart: { cls: "badge-green", label: "🛒 小店挂车转化" },
    mcn_ip: { cls: "badge-blue", label: "📣 MCN 主IP扩声" },
    private_funnel: { cls: "badge-amber", label: "🧲 导流进私域池" },
  };

  const JOB_STATUS_META = {
    queued: { cls: "badge-gray", label: "待排队" },
    producing: { cls: "badge-amber", label: "🔄 后台合成中" },
    publishing: { cls: "badge-blue", label: "📱 待真机发出" },
    live: { cls: "badge-green", label: "🟢 已发布盯转化" },
    archived: { cls: "badge-gray", label: "已归档" },
  };

  const SLOT_LABELS = {
    primary: "主用槽",
    backup_a: "备选槽 A",
    backup_b: "备选槽 B",
  };

  function getCH() {
    const ch = (B().state.boot && B().state.boot.content_hub) || {};
    return {
      pipelines: Array.isArray(ch.pipelines) ? ch.pipelines : [],
      jobs: Array.isArray(ch.jobs) ? ch.jobs : [],
      flowSteps: ch.flow_steps || { licensed_repost: [], agent_code_anim: [] },
      rules: Array.isArray(ch.governance_rules) ? ch.governance_rules : [],
      compare: Array.isArray(ch.route_compare) ? ch.route_compare : [],
      summary: ch.summary || {
        pipeline_count: 10,
        licensed_count: 5,
        code_anim_count: 5,
        job_count: 6,
        daily_capacity_total: 259,
      },
    };
  }

  function canEditMeta() {
    const st = B().state || {};
    return st.viewerRole === "boss" || (st.viewerRole === "supervisor" && (!st.viewerStaff || st.viewerStaff === "周安"));
  }

  function closeAllModals() {
    if (modalEl) { modalEl.remove(); modalEl = null; }
    if (newPipeModalEl) { newPipeModalEl.remove(); newPipeModalEl = null; }
    if (newJobModalEl) { newJobModalEl.remove(); newJobModalEl = null; }
  }

  function filterPipelines(list) {
    const { getViewDim } = B();
    const dim = getViewDim("content_hub");
    return list.filter((p) => {
      if (dim.status && dim.status !== "ALL") {
        if (dim.status === "licensed_repost" || dim.status === "agent_code_anim") {
          if (p.route_type !== dim.status) return false;
        } else if (dim.status === "racing") {
          if (p.status !== "racing") return false;
        }
      }
      if (!dim.q) return true;
      const needle = dim.q.trim().toLowerCase();
      return [
        p.title,
        p.source_or_engine,
        p.license_label,
        p.license_proof,
        p.voice_preset,
        ...(p.target_channels || []),
      ].join(" ").toLowerCase().includes(needle);
    });
  }

  function monoMark(p) {
    const clean = String(p.title || "AI").replace(/[（(· ].*$/, "").trim();
    return clean.slice(0, 3);
  }

  function renderPipelineCover(p) {
    const { esc } = B();
    const isAnim = p.route_type === "agent_code_anim";
    const leftPill = `<span class="badge badge-gray">${isAnim ? "🤖 代码动画" : "🌍 授权搬运"}</span>`;
    const rightPill = isAnim
      ? `<span class="badge ${p.status === "racing" ? "badge-amber" : "badge-green"}">🏁 ${esc(SLOT_LABELS[p.active_slot] || "主用槽")}</span>`
      : `<span class="badge badge-green">✔ 已验授权</span>`;

    if (p.cover_image) {
      return `
        <div class="vc-clean-cover is-photo" data-ch-open-pipe="${esc(p.pipeline_key)}">
          <img src="${esc(p.cover_image)}" alt="${esc(p.title)}" loading="lazy" />
          <div class="oc-cover-scrim"></div>
          <div class="vc-cover-top">${leftPill}${rightPill}</div>
        </div>
      `;
    }

    const accent = p.theme_color || "#7C3AED";
    return `
      <div class="vc-clean-cover vc-mono-cover" style="--vc-accent:${esc(accent)}" data-ch-open-pipe="${esc(p.pipeline_key)}">
        <div class="vc-cover-top">${leftPill}${rightPill}</div>
        <div class="vc-mono-center">
          <div class="vc-mono-emblem">${esc(monoMark(p))}</div>
          <div class="vc-mono-name">${esc(p.source_or_engine || p.title)}</div>
          <div class="vc-mono-sub">${esc(p.voice_preset || "千问 Serena")}</div>
        </div>
      </div>
    `;
  }

  function renderPipelineCard(p) {
    const { esc, renderRowActions } = B();
    const isAnim = p.route_type === "agent_code_anim";
    const editable = canEditMeta();
    const rightMetaLabel = isAnim ? "当前赛马" : "授权口径";
    const rightMetaVal = isAnim
      ? (SLOT_LABELS[p.active_slot] || "主用槽")
      : (p.license_label || "已获授权").slice(0, 8);
    const chCount = (p.target_channels || []).length;

    const menuItems = [
      p.source_url ? `<a class="row-menu-link" href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer">↗ 打开原站/引擎</a>` : "",
      isAnim && editable ? `<button type="button" data-ch-switch-slot="${esc(p.pipeline_key)}">🔁 切换赛马备选槽</button>` : "",
      editable ? `<button type="button" data-ch-new-job="${esc(p.pipeline_key)}">🚀 派发这条到小店/MCN</button>` : "",
    ];

    return `
      <article class="vc-card">
        ${renderPipelineCover(p)}
        <div class="vc-card-body">
          <div class="vc-card-title-row">
            <h3 class="vc-card-title" title="${esc(p.title)}">${esc(p.title)}</h3>
            <span class="vc-mini-status">
              <i class="vc-dot ${p.status === "racing" ? "vc-dot-amb" : "vc-dot-grn"}"></i>
              ${chCount} 渠道
            </span>
          </div>
          <div class="vc-mini-metrics">
            <div class="vc-mini-metric">
              <span>日产能</span>
              <strong>约 ${p.daily_capacity} 条/天</strong>
            </div>
            <div class="vc-mini-metric ${isAnim && p.active_slot !== "primary" ? "is-amber" : ""}">
              <span>${rightMetaLabel}</span>
              <strong>${esc(rightMetaVal)}</strong>
            </div>
          </div>
        </div>
        <div class="vc-card-foot">
          <span class="cell-sub">${esc((p.target_channels || []).slice(0, 2).join(" / ") || "全渠道")}</span>
          ${renderRowActions(
            `<button type="button" class="btn btn-primary btn-xs" data-ch-open-pipe="${esc(p.pipeline_key)}">${isAnim ? "看步骤与赛马" : "看授权与步骤"}</button>`,
            menuItems
          )}
        </div>
      </article>
    `;
  }

  function renderGalleryTab(ch, filtered) {
    if (!filtered.length) {
      return `<div class="empty-state">没有匹配的内容流水线，试试清空筛选或搜索关键词。</div>`;
    }
    const routeA = filtered.filter((p) => p.route_type === "licensed_repost");
    const routeB = filtered.filter((p) => p.route_type === "agent_code_anim");
    const blocks = [];
    if (routeA.length) {
      blocks.push(`
        <div class="vc-group-bar">
          <strong>🌍 路线 A · 授权搬运与二创（须先验授权 · 禁无证硬搬）</strong>
          <span class="badge badge-green">${routeA.length} 条流水线</span>
        </div>
        <div class="vc-cards-grid">${routeA.map(renderPipelineCard).join("")}</div>
      `);
    }
    if (routeB.length) {
      blocks.push(`
        <div class="vc-group-bar" style="${routeA.length ? "margin-top:26px;" : ""}">
          <strong>🤖 路线 B · Agent 代码生成动画（Remotion / Manim / 录屏 · 3 槽赛马）</strong>
          <span class="badge badge-amber">${routeB.length} 条流水线</span>
        </div>
        <div class="vc-cards-grid">${routeB.map(renderPipelineCard).join("")}</div>
      `);
    }
    return blocks.join("");
  }

  function renderJobsTab(ch) {
    const { esc } = B();
    const editable = canEditMeta();
    const pipeMap = {};
    (ch.pipelines || []).forEach((p) => { pipeMap[p.pipeline_key] = p; });

    const flowCard = (title, items) => `
      <div class="vc-mini-fold-body" style="margin-bottom:10px;">
        <div style="font-weight:700;margin-bottom:8px;">${title}</div>
        <div class="vc-stages-row">
          ${(items || []).map((s, idx) => `
            <div class="vc-stage-card">
              <div class="vc-stage-no">第 ${s.step_no} 步</div>
              <div class="vc-stage-title">${esc(s.title)}</div>
              <div class="vc-stage-desc">${esc(s.desc)}</div>
              <div class="vc-stage-rule">${esc(s.guard)}</div>
            </div>
            ${idx < items.length - 1 ? `<div class="vc-stage-arrow">➜</div>` : ""}
          `).join("")}
        </div>
      </div>
    `;

    const jobsHtml = (ch.jobs || []).map((j) => {
      const pipe = pipeMap[j.pipeline_key] || {};
      const goal = GOAL_LABELS[j.dispatch_goal] || GOAL_LABELS.shop_cart;
      const st = JOB_STATUS_META[j.status] || JOB_STATUS_META.publishing;
      const pubTxt = j.publish_method === "mobile_real" ? "📱 5G真机发出" : "🪟 本地模拟发出";
      return `
        <div class="vc-route-card">
          <div class="vc-route-head">
            <div>
              <div class="vc-route-title">
                <span class="badge ${goal.cls}" style="margin-right:6px;">${goal.label}</span>
                ${esc(j.job_title)}
              </div>
              <div class="vc-route-sub">${esc(PLAT_LABELS[j.target_platform] || j.target_platform)} · ${esc(j.target_store_name)} · ${pubTxt} · 负责：${esc(j.assigned_staff)}</div>
            </div>
            <span class="badge ${st.cls}">${st.label}</span>
          </div>
          <div class="vc-route-foot">
            <div class="vc-route-budget">
              来源：<button type="button" class="vc-plat-link" data-ch-open-pipe="${esc(j.pipeline_key)}"><strong>${esc(pipe.title || j.pipeline_key)}</strong></button>
              ｜ 7 天播放 <b>${Number(j.views_7d).toLocaleString("zh-CN")}</b> · 转化/引流 <b>${j.leads_or_orders_7d}</b>
            </div>
            <div class="vc-route-actions">
              ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-ch-step-job="${esc(j.id)}">推进状态</button>` : ""}
            </div>
          </div>
          ${j.notes ? `<details class="vc-mini-fold"><summary>📝 备注 ▸</summary><div class="vc-mini-fold-body">${esc(j.notes)}</div></details>` : ""}
        </div>
      `;
    }).join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>🧭 展开看：双路线 4 步成片与挂车/MCN 发布流程 ▸</summary>
          <div style="margin-top:12px;">
            ${flowCard("路线 A · 授权搬运二创 4 步", ch.flowSteps.licensed_repost)}
            ${flowCard("路线 B · Agent 代码生成动画 4 步", ch.flowSteps.agent_code_anim)}
          </div>
        </details>

        <div class="vc-group-bar">
          <strong>🚀 当前在跑分发任务（抖店 / 快手小店 / 小红书小店 / MCN）</strong>
          ${editable ? `<button type="button" class="btn btn-outline btn-xs" data-ch-new-job="">+ 派发新内容任务</button>` : ""}
        </div>
        <div class="vc-routes-list">${jobsHtml}</div>
      </div>
    `;
  }

  function renderMatrixTab(ch, filtered) {
    const { esc } = B();
    const diffRows = (ch.compare || []).map((r) => `
      <tr>
        <td><strong>${esc(r.dimension)}</strong></td>
        <td>${esc(r.licensed)}</td>
        <td>${esc(r.code_anim)}</td>
      </tr>
    `).join("");

    const rows = (filtered || []).map((p) => `
      <tr>
        <td><button type="button" class="vc-plat-link" data-ch-open-pipe="${esc(p.pipeline_key)}"><strong>${esc(p.title)}</strong></button></td>
        <td><span class="badge ${p.route_type === "agent_code_anim" ? "badge-amber" : "badge-green"}">${esc(p.route_label)}</span></td>
        <td>${esc(p.license_label || p.license_type)}</td>
        <td>约 ${p.daily_capacity} 条/天</td>
        <td class="vc-muted">${esc((p.target_channels || []).join(" · "))}</td>
      </tr>
    `).join("");

    return `
      <div class="vc-matrix-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>⚖️ 展开对照：路线 A（授权搬运） vs 路线 B（Agent 代码生成动画）差异 ▸</summary>
          <div class="table-wrap" style="margin-top:12px;">
            <table class="data-table">
              <thead><tr><th>对比维度</th><th>路线 A：授权搬运二创</th><th>路线 B：Agent 代码生成动画</th></tr></thead>
              <tbody>${diffRows}</tbody>
            </table>
          </div>
        </details>

        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>流水线（点名称看明细/切赛马槽）</th><th>制作路线</th><th>授权与源码性质</th><th>日均产能</th><th>直推去向</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openPipelineModal(pipelineKey) {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const ch = getCH();
    const p = ch.pipelines.find((x) => x.pipeline_key === pipelineKey);
    if (!p) return;
    const isAnim = p.route_type === "agent_code_anim";
    const editable = canEditMeta();

    const thumbHtml = p.cover_image
      ? `<img src="${esc(p.cover_image)}" alt="${esc(p.title)}" class="vc-modal-thumb" />`
      : "";
    const stepsHtml = (p.steps || [])
      .map((s, i) => `<div class="vc-step-row"><span class="vc-step-no">${i + 1}</span><span>${esc(s)}</span></div>`)
      .join("");

    const slotsHtml = isAnim && p.racing_slots
      ? `
        <div class="vc-detail-block">
          <h4>🏁 Agent 动画赛马槽位（点击一键切换）</h4>
          <div class="vc-steps-list">
            ${["primary", "backup_a", "backup_b"].map((sk) => {
              const desc = p.racing_slots[sk];
              if (!desc) return "";
              const isOn = p.active_slot === sk;
              return `
                <div class="vc-step-row" style="justify-content:space-between;align-items:center;${isOn ? "border:1px solid var(--green-border);background:var(--green-bg);" : ""}">
                  <span><strong>${esc(SLOT_LABELS[sk])}：</strong>${esc(desc)}</span>
                  ${editable ? `<button type="button" class="btn ${isOn ? "btn-primary" : "btn-outline"} btn-xs" data-ch-set-slot="${esc(p.pipeline_key)}" data-ch-slot-val="${sk}">${isOn ? "✓ 当前主用" : "切换此槽"}</button>` : ""}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `
      : `
        <div class="vc-detail-block">
          <h4>📜 授权证明与配音配置</h4>
          <div class="vc-mini-fold-body" style="padding:12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-light);">
            <div><strong>授权类型：</strong>${esc(p.license_label)}</div>
            <div style="margin-top:6px;"><strong>授权凭据：</strong>${esc(p.license_proof || "自研源码")}</div>
            <div style="margin-top:6px;"><strong>有效期：</strong>${esc(p.license_expires_at)}</div>
            <div style="margin-top:6px;"><strong>统一配音：</strong>${esc(p.voice_preset)}</div>
          </div>
        </div>
      `;

    modalEl = document.createElement("div");
    modalEl.className = "vc-modal-backdrop";
    modalEl.innerHTML = `
      <div class="vc-modal-shell">
        <div class="vc-modal-head">
          <div>
            <div class="vc-modal-badges">
              <span class="badge ${isAnim ? "badge-amber" : "badge-green"}">${esc(p.route_label)}</span>
              <span class="badge badge-gray">约 ${p.daily_capacity} 条/天</span>
              <span class="badge badge-gray">负责：${esc(p.assigned_staff)}</span>
            </div>
            <h2>${esc(p.title)}</h2>
            <div class="cell-sub">${esc(p.source_or_engine)} · 直推：${esc((p.target_channels || []).join(" / "))}</div>
          </div>
          <div class="vc-modal-head-right">
            ${p.source_url ? `<a class="btn btn-outline btn-xs" href="${esc(p.source_url)}" target="_blank" rel="noopener">↗ 原站/引擎</a>` : ""}
            ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-ch-new-job="${esc(p.pipeline_key)}">🚀 派发分发任务</button>` : ""}
            <button type="button" class="btn btn-outline btn-xs" data-ch-close-modal="1">✕</button>
          </div>
        </div>
        <div class="vc-modal-body">
          <div class="vc-modal-summary-strip">
            ${thumbHtml}
            <div class="vc-modal-facts">
              <div><span>引擎/片源：</span><strong>${esc(p.source_or_engine)}</strong></div>
              <div><span>配音规范：</span>${esc(p.voice_preset)}（耗时渲染全程后台异步跑）</div>
              <div><span>运营备注：</span>${esc(p.ops_note || "-")}</div>
            </div>
          </div>
          <div class="vc-detail-cols">
            ${slotsHtml}
            <div class="vc-detail-block">
              <h4>🎬 标准 4 步产出流程</h4>
              <div class="vc-steps-list">${stepsHtml}</div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", async (e) => {
      if (e.target === modalEl || e.target.closest("[data-ch-close-modal]")) {
        closeAllModals();
        return;
      }
      const slotBtn = e.target.closest("[data-ch-set-slot]");
      if (slotBtn) {
        try {
          await apiCall("/api/content-hub/pipelines/switch-slot", {
            pipeline_key: slotBtn.getAttribute("data-ch-set-slot"),
            active_slot: slotBtn.getAttribute("data-ch-slot-val"),
          });
          toast("已切换 Agent 赛马模板槽", "success");
          await reloadData();
          openPipelineModal(p.pipeline_key);
        } catch (err) {
          toast(err.message || "切换失败", "error");
        }
      }
    });
  }

  function openNewPipelineModal() {
    closeAllModals();
    const { toast, apiCall, reloadData } = B();
    newPipeModalEl = document.createElement("div");
    newPipeModalEl.className = "vc-modal-backdrop";
    newPipeModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 新建内容生产线（授权搬运 / Agent 代码动画）</h2>
            <div class="cell-sub">选「授权搬运」时必须填写授权类型与凭据编号，无授权提交将被系统拦截。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-ch-close-modal="1">✕</button>
          </div>
        </div>
        <form id="ch-new-pipe-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>英文唯一标识 *</span>
              <input name="pipeline_key" required placeholder="例如：repost_yt_desk_2026" />
            </label>
            <label class="vc-form-block">
              <span>生产线名称 *</span>
              <input name="title" required placeholder="例如：YouTube 桌面效率切片" />
            </label>
            <label class="vc-form-block">
              <span>制作路线 *</span>
              <select name="route_type">
                <option value="agent_code_anim">🤖 Agent 代码生成动画（配3槽赛马）</option>
                <option value="licensed_repost">🌍 授权搬运二创（须填授权凭据）</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>授权 / 版权方式</span>
              <select name="license_type">
                <option value="self_code">自研代码 100% 原创</option>
                <option value="written_auth">书面独家授权</option>
                <option value="rev_share">切片 CPS 分成</option>
                <option value="cc_by">CC-BY 署名开源</option>
                <option value="brand_kit">官方品牌素材包</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>授权凭据编号 / 源码标识</span>
              <input name="license_proof" placeholder="例如：AUTH-YT-2026-08 或 Remotion模板库" />
            </label>
            <label class="vc-form-block">
              <span>预计日产能（条/天）</span>
              <input type="number" name="daily_capacity" value="15" min="1" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>直推目标渠道（逗号分隔）</span>
            <input name="target_channels" value="抖店, 快手小店, 小红书小店" />
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-ch-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">保存并校验授权</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(newPipeModalEl);

    newPipeModalEl.addEventListener("click", (e) => {
      if (e.target === newPipeModalEl || e.target.closest("[data-ch-close-modal]")) closeAllModals();
    });
    newPipeModalEl.querySelector("#ch-new-pipe-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiCall("/api/content-hub/pipelines", {
          pipeline_key: fd.get("pipeline_key"),
          title: fd.get("title"),
          route_type: fd.get("route_type"),
          license_type: fd.get("license_type"),
          license_proof: fd.get("license_proof"),
          daily_capacity: Number(fd.get("daily_capacity") || 15),
          target_channels: fd.get("target_channels"),
        });
        toast("已登记内容流水线", "success");
        closeAllModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "规则校验被拦截", "error");
      }
    });
  }

  function openNewJobModal(defaultPipeKey = "") {
    closeAllModals();
    const { esc, toast, apiCall, reloadData } = B();
    const ch = getCH();
    const pipeOpts = (ch.pipelines || [])
      .map((p) => `<option value="${esc(p.pipeline_key)}" ${p.pipeline_key === defaultPipeKey ? "selected" : ""}>${esc(p.title)}</option>`)
      .join("");

    newJobModalEl = document.createElement("div");
    newJobModalEl.className = "vc-modal-backdrop";
    newJobModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 派发分发任务（小店挂车 / MCN / 私域）</h2>
            <div class="cell-sub">只允许真机发出或本地模拟点击；严禁接第三方协议 API 自动发帖。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-ch-close-modal="1">✕</button>
          </div>
        </div>
        <form id="ch-new-job-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>分发任务标题 *</span>
              <input name="job_title" required placeholder="例如：抖店·新品餐饮券 Remotion 每日2条" />
            </label>
            <label class="vc-form-block">
              <span>内容生产流水线 *</span>
              <select name="pipeline_key">${pipeOpts}</select>
            </label>
            <label class="vc-form-block">
              <span>目标平台 *</span>
              <select name="target_platform">
                <option value="douyin_shop">抖店 · 小黄车</option>
                <option value="kuaishou_shop">快手小店 · 挂车</option>
                <option value="xhs_shop">小红书小店 · 商品卡</option>
                <option value="x_twitter">X / Twitter 油条矩阵</option>
                <option value="wechat_channels">微信视频号</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>店铺 / 账号名称 *</span>
              <input name="target_store_name" value="青川抖店1号" />
            </label>
            <label class="vc-form-block">
              <span>分发目标</span>
              <select name="dispatch_goal">
                <option value="shop_cart">🛒 小店挂车转化</option>
                <option value="mcn_ip">📣 MCN 主IP扩声</option>
                <option value="private_funnel">🧲 导流进私域池</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>发布方式（禁 API）</span>
              <select name="publish_method">
                <option value="mobile_real">📱 手机 5G 真机发出</option>
                <option value="local_rpa">🪟 AdsPower 本地模拟发出</option>
              </select>
            </label>
          </div>
          <label class="vc-form-block">
            <span>备注</span>
            <textarea name="notes" rows="2" placeholder="选填发布时间段或挂车商品卡ID..."></textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-ch-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">派发并盯转化</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(newJobModalEl);

    newJobModalEl.addEventListener("click", (e) => {
      if (e.target === newJobModalEl || e.target.closest("[data-ch-close-modal]")) closeAllModals();
    });
    newJobModalEl.querySelector("#ch-new-job-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        await apiCall("/api/content-hub/jobs", {
          job_title: fd.get("job_title"),
          pipeline_key: fd.get("pipeline_key"),
          target_platform: fd.get("target_platform"),
          target_store_name: fd.get("target_store_name"),
          dispatch_goal: fd.get("dispatch_goal"),
          publish_method: fd.get("publish_method"),
          notes: fd.get("notes"),
        });
        toast("已派发内容分发任务", "success");
        closeAllModals();
        activeTab = "jobs";
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "派发失败", "error");
      }
    });
  }

  function renderContentHubView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const ch = getCH();
    const dim = getViewDim("content_hub");
    const filtered = filterPipelines(ch.pipelines);
    const editable = canEditMeta();

    const ruleRows = (ch.rules || []).map((r) => `
      <div class="vc-risk-item is-${esc(r.level)}">
        <strong>${r.level === "red" ? "🔴" : "🟡"} ${esc(r.title)}</strong>
        <p>${esc(r.detail)}</p>
      </div>
    `).join("");

    let bodyHtml = "";
    if (activeTab === "jobs") {
      bodyHtml = renderJobsTab(ch);
    } else if (activeTab === "matrix") {
      bodyHtml = renderMatrixTab(ch, filtered);
    } else {
      bodyHtml = `
        ${renderLedgerDimBar("content_hub", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜搬运授权 / Remotion / Manim / 抖店 / 小红书...",
          chips: [
            { value: "ALL", label: "全部流水线", count: ch.pipelines.length },
            { value: "licensed_repost", label: "🌍 授权搬运二创", count: ch.summary.licensed_count || 5, dot: "grn" },
            { value: "agent_code_anim", label: "🤖 代码生成动画", count: ch.summary.code_anim_count || 5, dot: "amb" },
          ],
        })}
        ${renderGroupedOrPagedRows("content_hub", filtered, {
          dim,
          renderGalleryFn: (rows) => renderGalleryTab(ch, rows),
          renderTableFn: (rows) => renderMatrixTab(ch, rows),
        })}
      `;
    }

    return `
      <div class="vc-root">
        <header class="vi-head">
          <div class="vi-title-row">
            <h2>内容分发 ${qTip("content_hub_rules")}</h2>
          </div>
          <div class="vi-actions">
            ${editable ? `<button type="button" class="btn btn-primary btn-sm" data-ch-new-pipe="1">+ 新建流水线</button>` : ""}
          </div>
        </header>

        <details class="oc-strategy-pill">
          <summary>💡 双路线日产约 ${ch.summary.daily_capacity_total} 条 · 路线 A 授权搬运(${ch.summary.licensed_count}线) + 路线 B Agent 代码动画(${ch.summary.code_anim_count}线·配3槽赛马) · 禁API发帖 · 点开看详情 ▸</summary>
          <div class="sc-kpi-row" style="margin-top:12px;">
            <div class="sc-kpi-card"><span>路线 A · 授权搬运</span><strong>${ch.summary.licensed_count} 条线</strong><em>必须先存授权凭据</em></div>
            <div class="sc-kpi-card"><span>路线 B · 代码动画</span><strong>${ch.summary.code_anim_count} 条线</strong><em>Remotion/Manim · 3槽赛马</em></div>
            <div class="sc-kpi-card"><span>合计日产能</span><strong>${ch.summary.daily_capacity_total} 条/天</strong><em>后台异步 + Serena 配音</em></div>
            <div class="sc-kpi-card"><span>在跑分发任务</span><strong>${ch.summary.job_count} 组</strong><em>直挂抖快红小店与MCN</em></div>
          </div>
          <div class="vc-risk-grid" style="margin-top:12px;">${ruleRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-ch-tab="gallery"><span>1. 双路线生产画廊</span><em>${ch.summary.pipeline_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "jobs" ? "on" : ""}" data-ch-tab="jobs"><span>2. 分发任务队列</span><em>${ch.summary.job_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "matrix" ? "on" : ""}" data-ch-tab="matrix"><span>3. 授权台账与对照</span><em>${ch.summary.pipeline_count}</em></button>
          </div>
        </nav>

        ${bodyHtml}
      </div>
    `;
  }

  let eventsBound = false;
  function bindContentHubEvents() {
    if (eventsBound) return;
    eventsBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
    document.addEventListener("click", async (e) => {
      const tabBtn = e.target.closest("[data-ch-tab]");
      if (tabBtn) {
        activeTab = tabBtn.getAttribute("data-ch-tab") || "gallery";
        B().renderCurrentView();
        return;
      }
      const openBtn = e.target.closest("[data-ch-open-pipe]");
      if (openBtn) {
        openPipelineModal(openBtn.getAttribute("data-ch-open-pipe"));
        return;
      }
      if (e.target.closest("[data-ch-new-pipe]")) {
        openNewPipelineModal();
        return;
      }
      const jobBtn = e.target.closest("[data-ch-new-job]");
      if (jobBtn) {
        openNewJobModal(jobBtn.getAttribute("data-ch-new-job") || "");
        return;
      }
      const switchBtn = e.target.closest("[data-ch-switch-slot]");
      if (switchBtn) {
        try {
          const res = await B().apiCall("/api/content-hub/pipelines/switch-slot", {
            pipeline_key: switchBtn.getAttribute("data-ch-switch-slot"),
          });
          B().toast(`已切换至：${SLOT_LABELS[res.active_slot] || res.active_slot}`, "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "切换失败", "error");
        }
        return;
      }
      const stepJobBtn = e.target.closest("[data-ch-step-job]");
      if (stepJobBtn) {
        try {
          await B().apiCall("/api/content-hub/jobs/status", {
            job_id: stepJobBtn.getAttribute("data-ch-step-job"),
          });
          B().toast("已推进分发任务状态", "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "推进失败", "error");
        }
      }
    });
  }

  window.LedgerContentHub = {
    renderContentHubView,
    bindContentHubEvents,
    openPipelineModal,
  };
})();
