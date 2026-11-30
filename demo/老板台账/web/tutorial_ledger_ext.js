(function () {
  "use strict";

  const B = () => window.LedgerBridge;

  const STAGE_META = [
    { key: "01_pending_prod", short: "01 待排产制作", badge: "badge-red", dot: "red", desc: "尚未生成首版成片与源码" },
    { key: "02_ai_ready_pending_review", short: "02 AI已出片·待初审", badge: "badge-amber", dot: "amb", desc: "AI已出片并入库可播（待人工复核）" },
    { key: "03_revision_queued", short: "03 按时间码修订重渲", badge: "badge-purple", dot: "amb", desc: "已标问题时间码待局部重渲" },
    { key: "04_supervisor_approved", short: "04 主管已复核口径", badge: "badge-blue", dot: "grn", desc: "业务主管已逐片核验权限与口径" },
    { key: "05_published_live", short: "05 终审正式启用", badge: "badge-green", dot: "grn", desc: "老板/发起人终审确认正式点亮" },
  ];

  const STAGE_MAP = {};
  STAGE_META.forEach((s) => {
    STAGE_MAP[s.key] = s;
  });

  const SHORT_GROUP_MAP = {
    "01 统筹与委托建档": "统筹导图",
    "02 资金池·税务·合规": "企支财税",
    "03 专窗·网络·设备·号码": "设备专窗",
    "04 开店与开户步骤": "开店步骤",
    "05 微信小店·编排与台账": "编排草案",
  };

  const SHORT_STAGE_MAP = {
    "01_pending_prod": "待排产",
    "02_ai_ready_pending_review": "待初审",
    "03_revision_queued": "修订重渲",
    "04_supervisor_approved": "主管已核",
    "05_published_live": "正式启用",
  };
  const ROLE_ZH = { boss: "老板", gm_office: "总经办", supervisor: "主管", employee: "开店员工" };
  function rolesZh(arr) {
    return (Array.isArray(arr) ? arr : []).map((r) => ROLE_ZH[r] || r).join(" / ") || "开店员工";
  }

  function shortGroup(raw) {
    if (!raw) return "全部分组";
    if (SHORT_GROUP_MAP[raw]) return SHORT_GROUP_MAP[raw];
    return String(raw).replace(/^\d+[\s｜·]+/, "").slice(0, 6) || "其他";
  }

  function getPayload() {
    const { state } = B();
    return (state.boot && state.boot.tutorial_ledger) || {};
  }

  function getNodes() {
    const p = getPayload();
    return Array.isArray(p.nodes) ? p.nodes : [];
  }

  function stageInfo(stageKey) {
    return STAGE_MAP[stageKey] || STAGE_MAP["02_ai_ready_pending_review"];
  }

  function findNodeForQTip(tipKey, pageRoute) {
    const { state } = B();
    if (state.viewerRole === "gm_office") return null;
    const nodes = getNodes();
    if (!nodes.length) return null;
    const key = String(tipKey || "").trim();
    const candidates = nodes.filter((n) => Array.isArray(n.qtip_keys) && n.qtip_keys.includes(key));
    if (!candidates.length) return null;
    if (pageRoute) {
      const exact = candidates.find((n) => n.page_route === pageRoute);
      if (exact) return exact;
    }
    return candidates[0];
  }

  function renderPageNodeTutorialChip(nodeId, customLabel) {
    const { state, esc } = B();
    if (!state || state.viewerRole === "gm_office") return "";
    const n = getNodes().find((x) => x.id === nodeId);
    if (!n) return "";
    const st = stageInfo(n.workflow_stage);
    const label = customLabel || "▶ 看本页短片";
    return `<button type="button" class="btn btn-outline btn-xs" data-open-tut-node="${esc(n.id)}" title="${esc(n.node_name)}（00:00 起播 · ${esc(st.short)}）">${esc(label)}</button>`;
  }

  function covBadge(status) {
    if (status === "ready") return `<span class="badge badge-green">✓ 已终审正式点亮</span>`;
    if (status === "pending_review") return `<span class="badge badge-amber">🎬 AI已出片·待初审</span>`;
    if (status === "needs_update") return `<span class="badge badge-purple">✂ 按时间码修订重渲</span>`;
    if (status === "missing_generic_video") return `<span class="badge badge-red">✕ 缺待排产</span>`;
    return `<span class="badge badge-gray">⏳ 待入库</span>`;
  }

  function skillBadge(status) {
    if (status === "skill_verified") return `<span class="badge badge-green">⚙ 已配自动化</span>`;
    if (status === "manual_only") return `<span class="badge badge-gray">纯手工操作</span>`;
    return `<span class="badge badge-amber">⏳ 待核对</span>`;
  }

  function renderSummaryAndLinksGm(tl, sum) {
    const readyPct = sum.coverage_pct ?? 100.0;
    return `
      <div class="stat-strip" style="grid-template-columns: repeat(4, minmax(0, 1fr));margin-bottom:14px;">
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>纳入节点总数</span></div>
          <div class="stat-pill-val"><strong class="num">${Number(sum.total_nodes || 0)}</strong><span class="badge badge-gray">全量统计</span></div>
        </div>
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>AI已出片·待初审</span></div>
          <div class="stat-pill-val"><strong class="num" style="color:var(--amber-ink);">${Number(sum.ai_ready_pending_review_nodes || 0)}</strong><span class="badge badge-amber">可播放待审</span></div>
        </div>
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>已复核启用</span></div>
          <div class="stat-pill-val"><strong class="num" style="color:var(--green);">${Number(sum.reviewed_nodes || sum.published_live_nodes || 0)}</strong><span class="badge badge-green">${Number(readyPct)}%</span></div>
        </div>
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>待补缺口</span></div>
          <div class="stat-pill-val"><strong class="num" style="color:${Number(sum.gap_nodes || 0) > 0 ? "var(--red)" : "var(--green)"};">${Number(sum.gap_nodes || 0)}</strong><span class="badge ${Number(sum.gap_nodes || 0) > 0 ? "badge-red" : "badge-green"}">${Number(sum.gap_nodes || 0) > 0 ? "待补齐" : "0缺口"}</span></div>
        </div>
      </div>
    `;
  }

  function renderTutorialLedgerView() {
    const { state, esc, qTip, renderRowActions, plainForViewer } = B();
    const tl = getPayload();
    const sum = tl.summary || {};
    const byGroup = tl.by_group || [];
    const nodes = getNodes();
    const isGm = state.viewerRole === "gm_office";
    const isEmp = state.viewerRole === "employee";
    const canEdit = Boolean(tl.can_edit);

    if (tl.access_denied) {
      return `
        <div class="warn-flat-box">
          ⛔ ${esc(tl.message || "权限隔离：非开店业务主管严禁查看老板全量台账「教程与视频台账」。")}
        </div>
      `;
    }

    const activeGroup = state.tutLedgerGroup || "all";
    const activeStage = state.tutLedgerStage || "all";
    const kw = (state.tutLedgerKw || "").trim().toLowerCase();
    const viewMode = state.tutViewMode || "grid";

    const filtered = nodes.filter((n) => {
      if (activeGroup !== "all" && n.parent_group !== activeGroup) return false;
      if (activeStage !== "all" && (n.workflow_stage || "02_ai_ready_pending_review") !== activeStage) return false;
      if (kw) {
        const hay = [
          n.id,
          n.node_name,
          n.ui_location,
          n.entry,
          n.owner_staff,
          n.skill_name,
          n.gap_reason,
          (n.qtip_keys || []).join(" "),
        ].join(" ").toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (isGm) {
      return `
        <div class="page-header">
          <div>
            <h2>📚 教程与视频覆盖汇总 (${Number(sum.total_nodes || 0)}) ${qTip("tutorial_ledger_cov")}</h2>
          </div>
          <span class="badge badge-gray">总经办隔离态 · 0 条明细下发</span>
        </div>
        ${renderSummaryAndLinksGm(tl, sum)}
        <div class="panel-card">
          <div class="table-wrap">
            <table class="ledger-table">
              <thead>
                <tr><th>业务路径分组</th><th>节点数</th><th>AI已出片/就绪</th><th>已终审正式启用</th><th>待补缺口数</th><th>Skill 已核验</th></tr>
              </thead>
              <tbody>
                ${byGroup.map((g) => `
                  <tr>
                    <td><strong>${esc(g.group)}</strong></td>
                    <td class="mono">${g.total}</td>
                    <td class="mono">${g.ready}</td>
                    <td class="mono">${g.published ?? 0}</td>
                    <td class="mono">${g.gaps}</td>
                    <td class="mono">${g.skill_verified}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const byStage = Array.isArray(tl.by_stage) && tl.by_stage.length
      ? tl.by_stage
      : STAGE_META.map((m) => ({
          key: m.key,
          label: m.short,
          desc: m.desc,
          count: nodes.filter((n) => (n.workflow_stage || "02_ai_ready_pending_review") === m.key).length,
        }));

    const gapCnt = Number(sum.gap_nodes || 0);
    const toolsMenuItems = [
      `<div class="pop-cap">${isEmp ? esc(state.viewerStaff + " · 员工视角") : esc(state.viewerStaff + " · 管理视角")} · V3.4</div>`,
      `<button type="button" data-go-manual="1">📘 打开操作说明书</button>`,
      tl.wiki_index_url ? `<a href="${esc(tl.wiki_index_url)}" target="_blank" rel="noopener">📖 钉钉知识库总索引 ↗</a>` : "",
      tl.employee_pdf_url ? `<a href="${esc(tl.employee_pdf_url)}" target="_blank" rel="noopener">📄 员工操作手册 PDF ↗</a>` : "",
      tl.h5_url && !isEmp ? `<a href="${esc(tl.h5_url)}" target="_blank" rel="noopener">🖥 离线双视角 H5 ↗</a>` : "",
      tl.wiki_archive_folder_url && !isEmp ? `<a href="${esc(tl.wiki_archive_folder_url)}" target="_blank" rel="noopener">☁️ 教程视频与源码夹 ↗</a>` : "",
      canEdit ? `<button type="button" id="btn-export-mcp-cov">📋 导出覆盖核对清单</button>` : "",
    ].filter(Boolean);

    const gridHtml = filtered.length === 0
      ? `<div class="tl-empty"><p>没有找到匹配的教程视频。</p><button type="button" class="btn btn-outline btn-sm" id="btn-tut-clear-filter">查看全部</button></div>`
      : `
        <div class="tut-grid">
          ${filtered.map((n) => {
            const st = stageInfo(n.workflow_stage);
            const isUnrev = n.external_review_status === "unreviewed";
            const dispName = isEmp && plainForViewer ? plainForViewer(n.node_name) : n.node_name;
            const durTxt = n.duration_label || "01:20";
            const thumbUrl = n.local_thumb_url || "";
            return `
              <article class="tut-card ${isUnrev ? "is-unreviewed" : ""}" data-tut-row="${esc(n.id)}">
                <button type="button" class="tut-thumb" data-open-tut-node="${esc(n.id)}" aria-label="播放 ${esc(n.id)} ${esc(dispName)}">
                  ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="${esc(dispName)}" loading="lazy" onerror="this.style.display='none'" />` : ""}
                  <span class="play-ring" aria-hidden="true">▶</span>
                  <span class="dur-tag">${esc(durTxt)}</span>
                  ${isUnrev ? `<span class="unrev-tag">此内容未经过审查</span>` : ""}
                </button>
                <div class="tut-body">
                  <div class="tut-meta">
                    <span class="tut-id">${esc(shortGroup(n.parent_group))} · ${esc(n.id)}</span>
                    <span class="tut-stat">
                      <i class="sem-dot ${st.dot}"></i>
                      ${esc(n.human_review_status === "reviewed" ? "已复核" : (n.workflow_stage === "01_pending_prod" ? "待制作" : "待初审"))}
                    </span>
                  </div>
                  <h3 class="tut-title" data-open-tut-node="${esc(n.id)}" title="${esc(dispName)}">${esc(dispName)}</h3>
                  <div class="tut-foot">
                    ${renderRowActions(
                      `<button type="button" class="btn btn-primary btn-xs" data-open-tut-node="${esc(n.id)}">▶ 00:00 播放</button>`,
                      [
                        n.sop_wiki_url ? `<a href="${esc(n.sop_wiki_url)}" target="_blank" rel="noopener">📖 图文说明页 ↗</a>` : "",
                        `<button type="button" data-open-tut-node="${esc(n.id)}">📋 详情与音轨</button>`,
                        n.generic_video_url ? `<a href="${esc(n.generic_video_url)}" target="_blank" rel="noopener">🎬 钉盘成片 ↗</a>` : "",
                        n.audio_url ? `<a href="${esc(n.audio_url)}" target="_blank" rel="noopener">🔊 语音配音 ↗</a>` : "",
                        n.render_source_url && !isEmp ? `<a href="${esc(n.render_source_url)}" target="_blank" rel="noopener">📦 源码包 ↗</a>` : "",
                        tl.employee_pdf_url ? `<a href="${esc(tl.employee_pdf_url)}" target="_blank" rel="noopener">📄 员工手册 PDF ↗</a>` : "",
                      ]
                    )}
                    ${n.sop_wiki_url ? `<a class="tut-act-link" href="${esc(n.sop_wiki_url)}" target="_blank" rel="noopener">图文 ↗</a>` : ""}
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;

    const tableHtml = filtered.length === 0
      ? `<div class="tl-empty"><p>没有找到匹配的教程视频。</p><button type="button" class="btn btn-outline btn-sm" id="btn-tut-clear-filter">查看全部</button></div>`
      : `
        <div class="panel-card">
          <div class="table-wrap">
            <table class="ledger-table tl-tbl">
              <thead>
                <tr>
                  <th>操作视频与位置</th>
                  <th style="width:150px;">适用岗位</th>
                  <th style="width:140px;">复核状态</th>
                  <th style="width:150px;">操作</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((n) => {
                  const st = stageInfo(n.workflow_stage);
                  const isUnrev = n.external_review_status === "unreviewed";
                  const dispName = isEmp && plainForViewer ? plainForViewer(n.node_name) : n.node_name;
                  return `
                    <tr data-tut-row="${esc(n.id)}">
                      <td>
                        <div class="tbl-title">${esc(dispName)}</div>
                        <div class="tbl-sub">${esc(n.id)} · ${esc(shortGroup(n.parent_group))} · ${esc(n.duration_label || "01:20")}${isUnrev ? " · ⚠️ 此内容未经过审查" : ""}</div>
                      </td>
                      <td class="cell-sub">${esc(rolesZh(n.applicable_roles))}</td>
                      <td>
                        <span class="tut-stat"><i class="sem-dot ${st.dot}"></i> ${esc(n.human_review_status === "reviewed" ? "已人工复核" : "待初审")}</span>
                      </td>
                      <td>
                        ${renderRowActions(
                          `<button type="button" class="btn btn-primary btn-xs" data-open-tut-node="${esc(n.id)}">▶ 00:00 播放</button>`,
                          [
                            n.sop_wiki_url ? `<a href="${esc(n.sop_wiki_url)}" target="_blank" rel="noopener">📖 图文子页 ↗</a>` : "",
                            n.generic_video_url ? `<a href="${esc(n.generic_video_url)}" target="_blank" rel="noopener">🎬 钉盘成片 ↗</a>` : "",
                          ]
                        )}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;

    return `
      <header class="tl-head">
        <div class="tl-title">
          <h2>${isEmp ? `${esc(state.viewerStaff)} · 操作视频目录` : "视频教程与台账"} ${qTip("tutorial_ledger_cov")}</h2>
          <span class="tl-count">共 ${filtered.length} 节独立短片 · 点封面即 00:00 播放 · ${gapCnt > 0 ? `缺 ${gapCnt} 节点` : "0缺口 · 全已出片"}</span>
        </div>
        <div class="tl-controls">
          <input id="tut-ledger-search" class="input-control tl-search" value="${esc(state.tutLedgerKw || "")}" placeholder="搜步骤名称、操作入口..." />
          <div class="tl-seg" role="group" aria-label="显示方式">
            <button type="button" class="${viewMode === "grid" ? "on" : ""}" data-tut-view="grid">卡片</button>
            <button type="button" class="${viewMode === "table" ? "on" : ""}" data-tut-view="table">简表</button>
          </div>
          ${renderPageNodeTutorialChip("PAGE-TUT-01", "▶ 台账说明")}
          <div class="row-kebab-wrap">
            <button type="button" class="btn btn-outline btn-sm" data-row-kebab="1">⋯ 台账工具</button>
            <div class="row-kebab-menu hidden">${toolsMenuItems.join("")}</div>
          </div>
        </div>
      </header>

      <nav class="tl-tabs" aria-label="按业务分组与阶段筛选">
        <div class="tabs-scroll">
          <button type="button" class="tl-tab ${activeGroup === "all" ? "on" : ""}" data-tut-group="all">
            全部 <span>${nodes.length}</span>
          </button>
          ${byGroup.map((g) => `
            <button type="button" class="tl-tab ${activeGroup === g.group ? "on" : ""}" data-tut-group="${esc(g.group)}">
              ${esc(shortGroup(g.group))} <span>${g.total}</span>
            </button>
          `).join("")}
        </div>
        <div class="tabs-filters">
          <button type="button" class="tl-chip ${activeStage === "all" ? "on" : ""}" data-tut-stage="all">全部 (${Number(sum.total_nodes || 0)})</button>
          ${byStage.map((st) => `
            <button type="button" class="tl-chip ${activeStage === st.key ? "on" : ""}" data-tut-stage="${esc(st.key)}" title="${esc(st.desc || "")}">
              ${esc(SHORT_STAGE_MAP[st.key] || st.label)} (${Number(st.count || 0)})
            </button>
          `).join("")}
        </div>
      </nav>

      ${viewMode === "grid" ? gridHtml : tableHtml}
    `;
  }

  function renderManualView() {
    const { state, esc, qTip, getTipDict, plainForViewer } = B();
    const isEmp = state.viewerRole === "employee";
    const tab = state.manualTab || "guide";
    const kw = (state.manualKw || "").trim().toLowerCase();
    const tl = getPayload();
    const nodes = getNodes();
    const dict = (getTipDict && getTipDict()) || {};

    const chapters = [
      { id: "daily", title: "1. 每天怎么干活", keys: ["PAGE-EMP-01", "PAGE-ANOM-01", "PAGE-REJ-01", "QTIP-24", "QTIP-25"] },
      { id: "entity", title: "2. 执照·税务与资金", keys: ["QTIP-01", "QTIP-02", "QTIP-03", "QTIP-05", "QTIP-06", "QTIP-07"] },
      { id: "alipay", title: "3. 企业支付宝开户", keys: ["STEP-A01", "STEP-A04", "STEP-B05", "STEP-B08", "STEP-C10", "STEP-D14", "STEP-D15"] },
      { id: "xianyu", title: "4. 闲鱼开店全流程", keys: ["STEP-S01", "STEP-S04", "STEP-S08", "STEP-S09", "STEP-S12", "STEP-S15", "STEP-S18"] },
      { id: "infra", title: "5. 专窗·网络·设备·卡", keys: ["QTIP-11", "QTIP-13", "QTIP-14", "QTIP-17", "QTIP-27", "QTIP-28"] },
      { id: "manage", title: "6. 主管审单与编排", keys: ["PAGE-REV-01", "PAGE-TUT-01", "PAGE-CAP-01", "STEP-M01", "STEP-M04", "STEP-W01"] },
    ].filter((ch) => !isEmp || ["daily", "alipay", "xianyu"].includes(ch.id));

    const activeChap = chapters.find((c) => c.id === state.manualChapter)?.id || chapters[0].id;
    const nodeById = {};
    nodes.forEach((n) => { nodeById[n.id] = n; });

    let guideNodes = [];
    if (kw) {
      guideNodes = nodes.filter((n) =>
        `${n.id} ${n.node_name} ${n.ui_location || ""} ${n.input_prompt_hint || ""} ${n.expected_output || ""}`.toLowerCase().includes(kw)
      );
    } else {
      const ch = chapters.find((c) => c.id === activeChap) || chapters[0];
      guideNodes = ch.keys.map((id) => nodeById[id]).filter(Boolean);
    }

    const termsList = Object.entries(dict)
      .map(([k, v]) => ({ k, ...v }))
      .filter((t) => !isEmp || !["vault_2fa", "vault_envelope", "gov_isolation", "corporate_pay", "tax_30w"].includes(t.k))
      .filter((t) => !kw || `${t.title} ${t.cat} ${t.def}`.toLowerCase().includes(kw));

    const wikiRows = [
      { t: "员工操作手册（纸墨流程图解 PDF）", note: "一线开店、异常停手与专窗取码一页纸随身手册", u: tl.employee_pdf_url || "" },
      { t: "80 节点独立操作教程总索引", note: "老板全量台账全部 80 个操作节点的独立短片与图文子页目录", u: tl.wiki_index_url || "" },
      { t: "老板全量台账项目总主页", note: "双轨开店逻辑、四端权限隔离与最新修订汇总", u: "https://alidocs.dingtalk.com/i/nodes/MyQA2dXW7eplaKOETd6deXoKJzlwrZgb" },
      { t: "离线双视角交接 H5 汇总包", note: "断网也能直接打开的电脑端单文件演示包", u: tl.h5_url || "" },
    ].filter((w) => !kw || `${w.t} ${w.note}`.toLowerCase().includes(kw));

    return `
      <header class="m-head">
        <div>
          <h2>📘 操作说明书 ${qTip("role_3portals")}</h2>
          <p class="m-sub">按模块查看操作步骤、防呆规则、大白话业务词典与公司知识库</p>
        </div>
        <div class="m-actions">
          <input id="manual-search" class="input-control m-search" value="${esc(state.manualKw || "")}" placeholder="搜步骤、词条或手册..." />
          <button type="button" class="btn btn-outline btn-sm" data-jump-view="tutorial_ledger">▶ 视频教程 ›</button>
        </div>
      </header>

      <nav class="m-tabs" aria-label="说明书栏目">
        <button type="button" class="${tab === "guide" ? "on" : ""}" data-manual-tab="guide">1. 模块操作指南</button>
        <button type="button" class="${tab === "terms" ? "on" : ""}" data-manual-tab="terms">2. 业务词典 <span>${termsList.length}</span></button>
        <button type="button" class="${tab === "wiki" ? "on" : ""}" data-manual-tab="wiki">3. 制度与 Wiki 目录 <span>${wikiRows.length}</span></button>
      </nav>

      ${tab === "guide" ? `
        <div class="m-body">
          ${!kw ? `
            <aside class="m-rail" aria-label="业务章节">
              ${chapters.map((ch) => `
                <button type="button" class="rail-btn ${ch.id === activeChap ? "on" : ""}" data-manual-chap="${esc(ch.id)}">
                  <span>${esc(ch.title)}</span>
                  <em>${ch.keys.filter((k) => nodeById[k]).length}</em>
                </button>
              `).join("")}
            </aside>
          ` : ""}
          <section class="m-cards">
            ${guideNodes.length === 0 ? `<div class="tl-empty"><p>没有找到相关操作说明。</p></div>` : guideNodes.map((n, idx) => {
              const isOpen = state.manualOpenCards && state.manualOpenCards.has(n.id) ? true : (idx === 0 && (!state.manualTouched || !state.manualTouched.has(n.id)));
              const dispName = isEmp && plainForViewer ? plainForViewer(n.node_name) : n.node_name;
              const promptTxt = isEmp && plainForViewer ? plainForViewer(n.input_prompt_hint || "") : (n.input_prompt_hint || "");
              const outTxt = isEmp && plainForViewer ? plainForViewer(n.expected_output || "") : (n.expected_output || "");
              const stopTxt = isEmp && plainForViewer ? plainForViewer(n.stop_and_fallback_condition || "") : (n.stop_and_fallback_condition || "");
              return `
                <article class="m-card ${isOpen ? "open" : ""}">
                  <div class="mc-head" data-manual-toggle="${esc(n.id)}">
                    <div class="mc-title">
                      <h3>${esc(dispName)}</h3>
                      <span class="mc-who">适用：${esc(rolesZh(n.applicable_roles))}</span>
                    </div>
                    <div class="mc-acts">
                      <button type="button" class="mc-vid" data-open-tut-node="${esc(n.id)}">▶ 看视频</button>
                      <button type="button" class="mc-toggle" data-manual-toggle="${esc(n.id)}">${isOpen ? "收起 ▴" : "展开 ▾"}</button>
                    </div>
                  </div>
                  ${isOpen ? `
                    <div class="mc-body">
                      <div class="mc-col">
                        <p class="mc-when"><b>在哪找：</b>${esc(n.ui_location || "主工作区")}</p>
                        <ol class="mc-steps">
                          <li>${esc(promptTxt || "按界面提示核对主体、材料与步骤状态")}</li>
                          <li>${esc(outTxt || "提交清晰截图或成功回执后等待放行")}</li>
                        </ol>
                      </div>
                      <div class="mc-col">
                        <h4 class="mc-subhead">防呆停手线</h4>
                        <div class="mg-row">
                          <div class="mg-top"><span>遇到异常马上停手</span><span class="mg-owner">负责：${esc(n.owner_staff || "周安")}</span></div>
                          <p class="mg-block">→ ${esc(stopTxt || "页面报错或前置未解锁时立刻停止提交并点「有问题点这报备」。")}</p>
                        </div>
                      </div>
                    </div>
                  ` : ""}
                </article>
              `;
            }).join("")}
          </section>
        </div>
      ` : tab === "terms" ? `
        <div class="terms-grid">
          ${termsList.map((t) => {
            const titleTxt = isEmp && plainForViewer ? plainForViewer(t.title) : t.title;
            const defTxt = isEmp && plainForViewer ? plainForViewer(t.def) : t.def;
            return `
              <div class="t-card">
                <div class="tc-top"><b>${esc(titleTxt)}</b><span>${esc(t.cat)}</span></div>
                <p>${esc(defTxt)}</p>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="wiki-list">
          ${wikiRows.map((w) => `
            <div class="w-row">
              <div>
                <b>${esc(w.t)}</b>
                <p class="cell-sub">${esc(w.note)}</p>
              </div>
              ${w.u ? `<a class="btn btn-outline btn-sm" href="${esc(w.u)}" target="_blank" rel="noopener">打开 Wiki ↗</a>` : `<span class="cell-sub">待补充</span>`}
            </div>
          `).join("")}
        </div>
      `}
    `;
  }

  function locateNodeAndOpen(nodeId) {
    const { state, renderSidebar, renderCurrentView } = B();
    const allowedNav = state.viewerRole === "employee" ? ["emp_tasks", "emp_anomalies", "emp_adspower", "tutorial_ledger", "manual"] : null;
    if (!allowedNav || allowedNav.includes("tutorial_ledger")) {
      state.view = "tutorial_ledger";
      state.tutLedgerGroup = "all";
      state.tutLedgerStage = "all";
      state.tutLedgerKw = nodeId;
      renderSidebar();
      renderCurrentView();
    }
    setTimeout(() => openTutorialNodeDrawer(nodeId), 40);
  }

  async function openTutorialNodeDrawer(nodeId) {
    const { state, esc, apiCall, openDrawer, closeDrawer, reloadData, toast, plainForViewer } = B();
    if (state.viewerRole === "gm_office") {
      toast("⛔ 总经办视角严禁查阅底层教程节点明细", "error");
      return;
    }
    const wizModal = document.getElementById("wizard-modal");
    if (wizModal && !wizModal.classList.contains("hidden")) {
      const wizClose = document.getElementById("wizard-modal-close");
      if (wizClose) wizClose.click();
    }

    try {
      const res = await apiCall(`/api/tutorial-ledger/node?id=${encodeURIComponent(nodeId)}`);
      const n = res.data;
      const isEmp = state.viewerRole === "employee";
      const canEdit = Boolean(getPayload().can_edit);
      const st = stageInfo(n.workflow_stage);
      const hist = n.history || [];
      const tl = getPayload();
      const pdfUrl = n.employee_pdf_url || tl.employee_pdf_url || "";
      const dispName = isEmp && plainForViewer ? plainForViewer(n.node_name) : n.node_name;

      const extWarnHtml = n.external_review_status === "unreviewed" ? `
        <div class="tut-unreviewed-banner">
          <div>
            <strong>⚠️ 此内容未经过审查</strong>（外部参考草案 · 待主管复核）
            <div style="font-size:12px;margin-top:3px;">未经主管人工确认前，仅作参考口径，严禁直接当定稿步骤盲从。</div>
          </div>
          ${n.external_source_url ? `<a class="btn btn-amber btn-xs" href="${esc(n.external_source_url)}" target="_blank" rel="noopener">↗ 外部参考原文</a>` : ""}
        </div>
      ` : "";

      const mediaHtml = `
        <div class="ledger-box" style="margin-bottom:12px;">
          <div class="lb-bar">
            <div class="lb-bar-l">
              <span class="lb-pin">独立教程成片</span>
              <code>${esc(n.id)}</code>
              <span class="lb-dur">${esc(n.duration_label || "01:20")} · ${esc(n.timecode || "00:00")} 起播</span>
            </div>
            <span class="badge ${st.badge}">${esc(st.short)}</span>
          </div>
          ${n.local_stream_url ? `<video id="tut-drawer-video" controls preload="metadata" playsinline poster="${esc(n.local_thumb_url || "")}" style="width:100%;max-height:300px;background:#000;border-radius:8px;" src="${esc(n.local_stream_url)}"></video>` : `<div class="warn-flat-box">暂无本机视频流文件</div>`}
          ${n.local_audio_stream_url ? `
            <div style="margin-top:8px;">
              <div style="font-size:11.5px;font-weight:700;color:var(--ink-secondary);margin-bottom:3px;">🔊 独立配音音轨（千问 Serena 普通话配音）：</div>
              <audio id="tut-drawer-audio" controls preload="metadata" style="width:100%;height:34px;" src="${esc(n.local_audio_stream_url)}"></audio>
            </div>
          ` : ""}
          <div class="op-btns" style="margin-top:10px;flex-wrap:wrap;">
            ${n.generic_video_url ? `<a class="btn btn-primary btn-xs" href="${esc(n.generic_video_url)}" target="_blank" rel="noopener">🎬 钉盘成片</a>` : ""}
            ${pdfUrl ? `<a class="btn btn-outline btn-xs" href="${esc(pdfUrl)}" target="_blank" rel="noopener">📄 员工操作手册 PDF ↗</a>` : ""}
            ${n.sop_wiki_url ? `<a class="btn btn-outline btn-xs" href="${esc(n.sop_wiki_url)}" target="_blank" rel="noopener">📖 专属 Wiki 子页 ↗</a>` : ""}
            ${n.audio_url ? `<a class="btn btn-outline btn-xs" href="${esc(n.audio_url)}" target="_blank" rel="noopener">🔊 钉盘配音</a>` : ""}
            ${n.render_source_url && !isEmp ? `<a class="btn btn-outline btn-xs" href="${esc(n.render_source_url)}" target="_blank" rel="noopener">📦 可编辑源码</a>` : ""}
          </div>
        </div>
      `;

      const editHtml = canEdit ? `
        <div id="tut-edit-err" class="form-error-box hidden"></div>
        <div class="panel-card" style="padding:12px 14px;">
          <div style="font-weight:700;margin-bottom:8px;">✏️ 选品式 5 阶段流转与审校核验（老板 & 主管周安）</div>
          <div class="form-grid">
            <div class="form-field">
              <label>选品流转阶段 *</label>
              <select id="tut-ed-stage" class="select-control">
                ${STAGE_META.map((s) => `<option value="${esc(s.key)}" ${n.workflow_stage === s.key ? "selected" : ""}>${esc(s.short)}</option>`).join("")}
              </select>
            </div>
            <div class="form-field">
              <label>人工复核状态</label>
              <select id="tut-ed-hr" class="select-control">
                <option value="pending" ${n.human_review_status === "pending" ? "selected" : ""}>待人工逐片复核 (pending)</option>
                <option value="reviewed" ${n.human_review_status === "reviewed" ? "selected" : ""}>已复核确认通过 (reviewed)</option>
              </select>
            </div>
            <div class="form-field">
              <label>通用视频覆盖状态</label>
              <select id="tut-ed-cov" class="select-control">
                <option value="pending_review" ${n.generic_coverage_status === "pending_review" ? "selected" : ""}>AI已出片待初审</option>
                <option value="ready" ${n.generic_coverage_status === "ready" ? "selected" : ""}>已终审正式点亮</option>
                <option value="needs_update" ${n.generic_coverage_status === "needs_update" ? "selected" : ""}>按时间码修订重渲</option>
                <option value="missing_generic_video" ${n.generic_coverage_status === "missing_generic_video" ? "selected" : ""}>待排产补齐</option>
              </select>
            </div>
            <div class="form-field">
              <label>视频起始时间码 *</label>
              <input id="tut-ed-tc" class="input-control mono" value="${esc(n.timecode || "00:00")}" placeholder="00:00" />
            </div>
            <div class="form-field">
              <label>修订问题时间码（转阶段 03 时必填）</label>
              <input id="tut-ed-revtc" class="input-control mono" value="${esc(n.revision_timecode || "")}" placeholder="如 00:18-00:32" />
            </div>
            <div class="form-field">
              <label>问题片段局部修订意见（禁填 0）</label>
              <input id="tut-ed-revnote" class="input-control" value="${esc(n.revision_note || "")}" placeholder="写明需重渲哪一幕或口播口径..." />
            </div>
            <div class="form-field span-2">
              <label>人工审片核验记录</label>
              <input id="tut-ed-revrec" class="input-control" value="${esc(n.review_record || "")}" placeholder="记录核对人、角色、版本与可回查确认结论..." />
            </div>
            <div class="form-field">
              <label>Codex Skill 核验状态</label>
              <select id="tut-ed-skill" class="select-control">
                <option value="skill_verified" ${n.skill_status === "skill_verified" ? "selected" : ""}>skill_verified</option>
                <option value="pending_verify" ${n.skill_status === "pending_verify" ? "selected" : ""}>pending_verify</option>
                <option value="manual_only" ${n.skill_status === "manual_only" ? "selected" : ""}>manual_only</option>
              </select>
            </div>
            <div class="form-field">
              <label>人工兜底状态</label>
              <select id="tut-ed-fb" class="select-control">
                <option value="ready" ${n.fallback_status === "ready" ? "selected" : ""}>已配兜底</option>
                <option value="not_needed" ${n.fallback_status === "not_needed" ? "selected" : ""}>无需兜底</option>
                <option value="missing" ${n.fallback_status === "missing" ? "selected" : ""}>待补录</option>
              </select>
            </div>
            <div class="form-field">
              <label>适用版本 / 主责人</label>
              <div class="op-btns">
                <input id="tut-ed-ver" class="input-control mono" style="width:110px;" value="${esc(n.applicable_version || "V3.4")}" />
                <input id="tut-ed-owner" class="input-control" style="flex:1;" value="${esc(n.owner_staff || "周安")}" />
              </div>
            </div>
            <div class="form-field">
              <label>第三方外部链接审查状态</label>
              <select id="tut-ed-extst" class="select-control">
                <option value="" ${!n.external_review_status ? "selected" : ""}>无外链</option>
                <option value="unreviewed" ${n.external_review_status === "unreviewed" ? "selected" : ""}>未经过审查 (unreviewed)</option>
                <option value="reviewed" ${n.external_review_status === "reviewed" ? "selected" : ""}>已内审归档 (reviewed)</option>
              </select>
            </div>
            <div class="form-field span-2">
              <label>通用视频钉盘链接 *</label>
              <input id="tut-ed-vurl" class="input-control mono" value="${esc(n.generic_video_url || "")}" />
            </div>
            <div class="form-field span-2">
              <label>第三方外链审查记录</label>
              <input id="tut-ed-extrec" class="input-control" value="${esc(n.external_review_record || "")}" placeholder="外链来源、适用范围及核验说明..." />
            </div>
            <div class="form-field span-2">
              <label>缺口或修订原因说明</label>
              <input id="tut-ed-gap" class="input-control" value="${esc(n.gap_reason || "")}" />
            </div>
            <div class="form-field span-2">
              <label>本次核验 / 补齐结果（严禁填 0）</label>
              <input id="tut-ed-fix" class="input-control" value="${esc(n.fix_result || "")}" placeholder="请填写核验或补齐情况..." />
            </div>
          </div>
        </div>
      ` : "";

      const html = `
        ${extWarnHtml}
        ${mediaHtml}
        <div class="kv-grid">
          <div class="kv-item"><label>操作节点</label><div><strong>${esc(n.id)}</strong> · ${esc(n.parent_group)}</div></div>
          <div class="kv-item"><label>在哪操作</label><div>${esc(n.ui_location)} · ${esc(n.entry)}</div></div>
          <div class="kv-item"><label>谁来做 / 负责主管</label><div>${esc((n.applicable_roles || []).join("、"))} · <b>${esc(n.owner_staff)}</b></div></div>
          <div class="kv-item"><label>最近核验</label><div>${esc(n.last_verified_by)} (${esc(n.last_verified_at)})</div></div>
        </div>

        <details class="hd-fold" ${isEmp ? "" : "open"}>
          <summary>${isEmp ? "操作要点、防呆边界与停手找谁" : "⚙ Codex Skill 协同、预期结果与审计留痕"}</summary>
          <div class="hd-fold-body">
            ${!isEmp ? `<div><strong>执行入口：</strong><span class="mono">${esc(n.codex_task_entry || "-")}</span>（<code>${esc(n.skill_name || "-")}</code>） ${skillBadge(n.skill_status)}</div>` : ""}
            <div style="margin-top:4px;"><strong>操作提示：</strong>${esc(isEmp && plainForViewer ? plainForViewer(n.input_prompt_hint || "-") : (n.input_prompt_hint || "-"))}</div>
            <div style="margin-top:4px;"><strong>做完标准：</strong>${esc(isEmp && plainForViewer ? plainForViewer(n.expected_output || "-") : (n.expected_output || "-"))}</div>
            <div style="margin-top:6px;" class="warn-flat-box"><strong>🛑 停手找谁：</strong>${esc(isEmp && plainForViewer ? plainForViewer(n.stop_and_fallback_condition || "遇异常立即停手报主管周安。") : (n.stop_and_fallback_condition || "遇异常立即停手报周安。"))}</div>
            ${!isEmp ? `
              <div style="margin-top:10px;font-weight:700;">📜 审校修订留痕 (${hist.length})</div>
              ${hist.length === 0 ? `<div class="cell-sub">暂无历史修改记录。</div>` : hist.map((h) => `
                <div class="alert-row" style="margin-top:6px;">
                  <div><strong>${esc(h.action_label)}</strong> · ${esc(h.actor_staff)}<div class="cell-sub">${esc(h.change_note)}</div></div>
                  <span class="cell-sub">${esc(h.created_at)}</span>
                </div>
              `).join("")}
            ` : ""}
          </div>
        </details>

        ${editHtml}
      `;

      const footer = canEdit
        ? `<button type="button" class="btn btn-outline" id="btn-tut-close">关闭</button><button type="button" class="btn btn-primary" id="btn-tut-save">💾 保存流转与核验留痕</button>`
        : `<button type="button" class="btn btn-primary" id="btn-tut-close">我知道了</button>`;

      openDrawer(`教程与视频台账 · ${n.id}`, dispName, html, footer);

      document.getElementById("btn-tut-close").onclick = closeDrawer;
      const saveBtn = document.getElementById("btn-tut-save");
      if (saveBtn) {
        saveBtn.onclick = async () => {
          const errEl = document.getElementById("tut-edit-err");
          errEl.classList.add("hidden");
          const payload = {
            id: n.id,
            workflow_stage: document.getElementById("tut-ed-stage").value,
            human_review_status: document.getElementById("tut-ed-hr").value,
            generic_coverage_status: document.getElementById("tut-ed-cov").value,
            timecode: document.getElementById("tut-ed-tc").value.trim(),
            revision_timecode: document.getElementById("tut-ed-revtc").value.trim(),
            revision_note: document.getElementById("tut-ed-revnote").value.trim(),
            review_record: document.getElementById("tut-ed-revrec").value.trim(),
            skill_status: document.getElementById("tut-ed-skill").value,
            fallback_status: document.getElementById("tut-ed-fb").value,
            applicable_version: document.getElementById("tut-ed-ver").value.trim(),
            owner_staff: document.getElementById("tut-ed-owner").value.trim(),
            generic_video_url: document.getElementById("tut-ed-vurl").value.trim(),
            external_review_status: document.getElementById("tut-ed-extst").value,
            external_review_record: document.getElementById("tut-ed-extrec").value.trim(),
            gap_reason: document.getElementById("tut-ed-gap").value.trim(),
            fix_result: document.getElementById("tut-ed-fix").value.trim(),
          };
          try {
            await apiCall("/api/tutorial-ledger/save", "POST", payload);
            toast(`✅ 已更新 ${n.id}（阶段：${stageInfo(payload.workflow_stage).short} · 历史已留痕）`, "success");
            closeDrawer();
            await reloadData();
          } catch (err) {
            errEl.textContent = "⛔ " + err.message;
            errEl.classList.remove("hidden");
          }
        };
      }
    } catch (e) {
      toast("加载教程节点详情失败：" + e.message, "error");
    }
  }

  async function openMcpCoverageDrawer() {
    const { apiCall, esc, openDrawer, closeDrawer, toast } = B();
    try {
      const res = await apiCall("/api/tutorial-ledger/mcp-coverage");
      const data = res.data || {};
      const html = `
        <div class="warn-flat-box" style="border-left-color:var(--blue);background:var(--blue-bg);color:var(--blue-dark);">
          全量 <b>${(data.required_nodes || []).length}</b> 个节点覆盖校验结构（人工复核保持诚实待审直到逐片确认）。
        </div>
        <div style="margin-top:10px;">
          <textarea class="textarea-control mono" rows="20" readonly>${esc(JSON.stringify(data, null, 2))}</textarea>
        </div>
      `;
      openDrawer("节点覆盖核对导出预览", "80 节点全量校验结构", html, `<button type="button" class="btn btn-primary" id="btn-mcp-close">关闭</button>`);
      document.getElementById("btn-mcp-close").onclick = closeDrawer;
    } catch (e) {
      toast("⛔ " + e.message, "error");
    }
  }

  function bindEvents() {
    const { state, renderSidebar, renderCurrentView } = B();
    const vc = document.getElementById("view-container");
    if (!vc) return;

    vc.addEventListener("click", (e) => {
      const grpBtn = e.target.closest("[data-tut-group]");
      if (grpBtn) {
        state.tutLedgerGroup = grpBtn.dataset.tutGroup;
        renderCurrentView();
        return;
      }
      const stgBtn = e.target.closest("[data-tut-stage]");
      if (stgBtn) {
        state.tutLedgerStage = stgBtn.dataset.tutStage;
        renderCurrentView();
        return;
      }
      const viewBtn = e.target.closest("[data-tut-view]");
      if (viewBtn) {
        state.tutViewMode = viewBtn.dataset.tutView;
        renderCurrentView();
        return;
      }
      if (e.target.closest("#btn-tut-clear-filter")) {
        state.tutLedgerGroup = "all";
        state.tutLedgerStage = "all";
        state.tutLedgerKw = "";
        renderCurrentView();
        return;
      }
      if (e.target.closest("#btn-export-mcp-cov")) {
        openMcpCoverageDrawer();
        return;
      }
      const mTab = e.target.closest("[data-manual-tab]");
      if (mTab) {
        state.manualTab = mTab.dataset.manualTab;
        renderCurrentView();
        return;
      }
      const mChap = e.target.closest("[data-manual-chap]");
      if (mChap) {
        state.manualChapter = mChap.dataset.manualChap;
        renderCurrentView();
        return;
      }
      const mTog = e.target.closest("[data-manual-toggle]");
      if (mTog && !e.target.closest(".mc-vid")) {
        const nid = mTog.dataset.manualToggle;
        if (!state.manualOpenCards) state.manualOpenCards = new Set();
        if (!state.manualTouched) state.manualTouched = new Set();
        const card = mTog.closest(".m-card");
        const wasOpen = card ? card.classList.contains("open") : state.manualOpenCards.has(nid);
        state.manualTouched.add(nid);
        if (wasOpen) state.manualOpenCards.delete(nid);
        else state.manualOpenCards.add(nid);
        renderCurrentView();
        return;
      }
    });

    vc.addEventListener("input", (e) => {
      if (e.target && e.target.id === "tut-ledger-search") {
        state.tutLedgerKw = e.target.value;
        renderCurrentView();
        setTimeout(() => {
          const el = document.getElementById("tut-ledger-search");
          if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        }, 0);
      } else if (e.target && e.target.id === "manual-search") {
        state.manualKw = e.target.value;
        renderCurrentView();
        setTimeout(() => {
          const el = document.getElementById("manual-search");
          if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        }, 0);
      }
    });

    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-tut-node]");
      if (openBtn) {
        e.stopPropagation();
        if (window.LedgerHelpClose) window.LedgerHelpClose();
        openTutorialNodeDrawer(openBtn.dataset.openTutNode);
        return;
      }
      const locBtn = e.target.closest("[data-qtip-locate-node]");
      if (locBtn) {
        e.stopPropagation();
        if (window.LedgerHelpClose) window.LedgerHelpClose();
        locateNodeAndOpen(locBtn.dataset.qtipLocateNode);
        return;
      }
      const goManBtn = e.target.closest("[data-go-manual], [data-open-manual-tip]");
      if (goManBtn) {
        e.stopPropagation();
        if (window.LedgerHelpClose) window.LedgerHelpClose();
        state.view = "manual";
        state.manualTab = goManBtn.dataset.openManualTip ? "terms" : "guide";
        renderSidebar();
        renderCurrentView();
      }
    });
  }

  window.LedgerTutorials = {
    renderTutorialLedgerView,
    renderManualView,
    openTutorialNodeDrawer,
    locateNodeAndOpen,
    findNodeForQTip,
    renderPageNodeTutorialChip,
    bindTutorialLedgerEvents: bindEvents,
  };
})();
