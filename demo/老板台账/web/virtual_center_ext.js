/* 老板全量台账 · 虚拟产品中心（自动发卡平台评分 · 阿奇索 × 91卡券 × 卡盟供货链路 · 5维评分与风控清单） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "pipeline" | "matrix"
  let modalEl = null;
  let routeModalEl = null;
  let modalState = {
    platformKey: null,
    tab: "overview", // "overview" | "rate" | "videos"
    videoIdx: 0,
  };
  let openMenuKey = null;

  const RISK_BADGE = {
    safe: `<span class="badge badge-green">🟢 合规稳健</span>`,
    caution: `<span class="badge badge-amber">🟡 审慎控额</span>`,
    blocked: `<span class="badge badge-red">🔴 查封/高危禁区</span>`,
  };

  const HEAT_LABEL = {
    core: { cls: "vc-dot-grn", text: "核心枢纽" },
    high: { cls: "vc-dot-grn", text: "推荐主力" },
    medium: { cls: "vc-dot-amb", text: "备选/控额" },
    low: { cls: "vc-dot-amb", text: "仅兜底试水" },
    banned: { cls: "vc-dot-red", text: "⛔ 禁止启用" },
  };

  const SCORE_AXES = [
    { key: "settlement_stability", label: "资金结算与跑路风险" },
    { key: "fee_cost", label: "抽佣费率与成本" },
    { key: "compliance_risk", label: "合规度与防冻卡" },
    { key: "traffic_convert", label: "获客与转化体验" },
    { key: "automation_api", label: "接口对接与自动化" },
  ];

  const CHANNEL_TAG = {
    bilibili: { cls: "ch-bilibili", label: "B站" },
    youtube: { cls: "ch-youtube", label: "YouTube" },
    douyin: { cls: "ch-douyin", label: "抖音" },
    official: { cls: "ch-official", label: "官网文档" },
  };

  function getVC() {
    const vc = (B().state.boot && B().state.boot.virtual_center) || {};
    return {
      categories: Array.isArray(vc.categories) ? vc.categories : [],
      platforms: Array.isArray(vc.platforms) ? vc.platforms : [],
      routes: Array.isArray(vc.routes) ? vc.routes : [],
      pipelineStages: Array.isArray(vc.pipeline_stages) ? vc.pipeline_stages : [],
      personaMatrix: Array.isArray(vc.persona_matrix) ? vc.persona_matrix : [],
      riskChecklist: Array.isArray(vc.risk_checklist) ? vc.risk_checklist : [],
      smallKamengMax: vc.small_kameng_max_yuan || 500,
      summary: vc.summary || {
        platform_count: 23,
        core_count: 3,
        blocked_count: 2,
        official_shot_count: 10,
        route_count: 4,
        small_kameng_route_count: 1,
      },
    };
  }

  function filterPlatforms(list) {
    const { getViewDim } = B();
    const dim = getViewDim("virtual_center");
    return list.filter((p) => {
      if (dim.status && dim.status !== "ALL") {
        if (dim.status === "blocked") {
          if (p.risk_grade !== "blocked") return false;
        } else if (p.category_key !== dim.status) {
          return false;
        }
      }
      if (!dim.q) return true;
      const needle = dim.q.trim().toLowerCase();
      const hay = [
        p.platform_name,
        p.category_name,
        p.fee_summary,
        p.settlement_cycle,
        p.best_for,
        p.boss_note,
        ...(p.arch_badges || []),
      ].join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }

  function closeModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function closeRouteModal() {
    if (routeModalEl) {
      routeModalEl.remove();
      routeModalEl = null;
    }
  }

  function renderCoverSlot(p) {
    const { esc } = B();
    const isBlocked = p.risk_grade === "blocked";
    const heat = HEAT_LABEL[p.heat_level] || HEAT_LABEL.medium;
    const scoreStr = `★ ${Number(p.score_total || 0).toFixed(1)}`;
    const topLeft = `<span class="vc-shot-pill">${esc(p.category_name)}</span>`;
    const topRight = `<span class="vc-score-pill ${isBlocked ? "is-red" : ""}">${esc(scoreStr)}</span>`;
    const blockedBanner = isBlocked
      ? `<div class="vc-blocked-ribbon">⛔ 查封 / 高危禁区 · 严禁使用与充值</div>`
      : "";

    if (p.cover_mode === "official_web" && p.cover_image) {
      return `
        <div class="vc-card-cover is-photo" data-vc-open-plat="${esc(p.platform_key)}">
          <img src="${esc(p.cover_image)}" alt="${esc(p.platform_name)}" loading="lazy" />
          <div class="vc-cover-top">${topLeft}${topRight}</div>
          <div class="vc-cover-bottom-tag">📸 官网实景快照</div>
          ${blockedBanner}
        </div>
      `;
    }

    const badgesHtml = (p.arch_badges || [])
      .slice(0, 3)
      .map((b) => `<span class="vc-arch-chip">${esc(b)}</span>`)
      .join("");
    const safeBg = p.theme_color || "#2563EB";
    return `
      <div class="vc-card-cover is-arch ${isBlocked ? "is-blocked" : ""}" style="--vc-accent:${esc(safeBg)}" data-vc-open-plat="${esc(p.platform_key)}">
        <div class="vc-cover-top">${topLeft}${topRight}</div>
        <div class="vc-arch-body">
          <div class="vc-arch-kicker"><span class="vc-dot ${heat.cls}"></span>${esc(heat.text)}</div>
          <div class="vc-arch-title">${esc(p.platform_name)}</div>
          <div class="vc-arch-chips">${badgesHtml}</div>
        </div>
        ${blockedBanner}
      </div>
    `;
  }

  function renderGalleryGrid(platforms) {
    const { esc } = B();
    if (!platforms.length) {
      return `<div class="empty-state">没有匹配的虚拟发卡或供货平台，试试清空筛选或搜索关键词。</div>`;
    }
    return `
      <div class="vc-cards-grid">
        ${platforms
          .map((p) => {
            const heat = HEAT_LABEL[p.heat_level] || HEAT_LABEL.medium;
            const isBlocked = p.risk_grade === "blocked";
            const isMenuOpen = openMenuKey === p.platform_key;
            const primaryLabel = isBlocked ? "⛔ 看封禁警示" : "点开看怎么接";
            return `
              <article class="vc-card ${isBlocked ? "is-blocked" : ""}">
                ${renderCoverSlot(p)}
                <div class="vc-card-body">
                  <div class="vc-card-title-row">
                    <h3 class="vc-card-title" title="${esc(p.platform_name)}">${esc(p.platform_name)}</h3>
                    <span class="vc-heat-pill"><i class="vc-dot ${heat.cls}"></i>${esc(heat.text)}</span>
                  </div>
                  <p class="vc-card-desc">${esc(p.best_for || p.boss_note || "")}</p>
                  <div class="vc-meta-pair">
                    <div class="vc-meta-cell"><span>费率成本</span><strong>${esc(p.fee_summary || "-")}</strong></div>
                    <div class="vc-meta-cell"><span>结算/定位</span><strong>${esc(p.settlement_cycle || "-")}</strong></div>
                  </div>
                </div>
                <div class="vc-card-foot">
                  <button class="btn ${isBlocked ? "btn-danger-soft" : "btn-primary"} vc-foot-cta" data-vc-open-plat="${esc(p.platform_key)}">${primaryLabel}</button>
                  <div class="vc-more-wrap">
                    <button class="btn vc-more-btn" title="更多操作" data-vc-menu-toggle="${esc(p.platform_key)}">⋯</button>
                    ${
                      isMenuOpen
                        ? `<div class="vc-more-pop">
                            ${p.official_url ? `<a href="${esc(p.official_url)}" target="_blank" rel="noopener">↗ 打开官网</a>` : ""}
                            ${p.open_doc_url ? `<a href="${esc(p.open_doc_url)}" target="_blank" rel="noopener">📘 看开发/官方教程</a>` : ""}
                            <button type="button" data-vc-open-plat="${esc(p.platform_key)}" data-vc-open-tab="rate">⭐ 调整 5 维评分</button>
                            ${(p.tutorial_videos || []).length ? `<button type="button" data-vc-open-plat="${esc(p.platform_key)}" data-vc-open-tab="videos">🎬 实操视频教程</button>` : ""}
                          </div>`
                        : ""
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderPipelineTab(vc) {
    const { esc } = B();
    const stagesHtml = (vc.pipelineStages || [])
      .map(
        (s, idx) => `
          <div class="vc-stage-card">
            <div class="vc-stage-no">第 ${s.step_no} 步 · ${esc(s.actor)}</div>
            <div class="vc-stage-title">${esc(s.title)}</div>
            <div class="vc-stage-desc">${esc(s.summary)}</div>
            <div class="vc-stage-rule">护栏：${esc(s.rule)}</div>
          </div>
          ${idx < vc.pipelineStages.length - 1 ? `<div class="vc-stage-arrow">➜</div>` : ""}
        `
      )
      .join("");

    const routesHtml = (vc.routes || [])
      .map((r) => {
        const isBackup = r.active_source === "backup";
        const pct = r.prepaid_cap_yuan > 0 ? Math.min(100, Math.round((r.prepaid_balance_yuan / r.prepaid_cap_yuan) * 100)) : 0;
        return `
          <div class="vc-route-card ${isBackup ? "is-switched" : ""}">
            <div class="vc-route-head">
              <div>
                <div class="vc-route-title">${esc(r.route_name)}</div>
                <div class="vc-route-sub">类目：${esc(r.sku_category)} · 销售店：${esc(r.sales_channels)} · 负责人：${esc(r.assigned_staff)}</div>
              </div>
              <span class="badge ${isBackup ? "badge-amber" : "badge-green"}">
                ${isBackup ? "🟡 已切换至备选源" : "🟢 主链路在线"}
              </span>
            </div>
            <div class="vc-route-chain">
              <span class="vc-node-pill is-engine" data-vc-open-plat="${esc(r.delivery_engine_key)}">发卡总控：${esc(r.delivery_engine_name)}</span>
              <span>➔</span>
              <span class="vc-node-pill is-mid">${esc(r.warehouse_middleware)}</span>
              <span>➔</span>
              <span class="vc-node-pill ${!isBackup ? "is-active" : "is-muted"}" data-vc-open-plat="${esc(r.upstream_source_key)}">主源：${esc(r.upstream_source_name)}</span>
              <span>⇄</span>
              <span class="vc-node-pill ${isBackup ? "is-active" : "is-muted"}" ${r.backup_source_key ? `data-vc-open-plat="${esc(r.backup_source_key)}"` : ""}>备选：${esc(r.backup_source_name)}</span>
            </div>
            <div class="vc-route-foot">
              <div class="vc-route-budget">
                ${
                  r.prepaid_cap_yuan > 0
                    ? `<span>预存余额：<b>¥${r.prepaid_balance_yuan}</b> / 上限 ¥${r.prepaid_cap_yuan}（${pct}%）${r.is_small_kameng ? " · <em class='vc-red-txt'>中小卡盟硬锁 ≤ ¥500</em>" : ""}</span>`
                    : `<span>平台原路收款（0 预存货款沉淀）</span>`
                }
                <div class="vc-route-note">${esc(r.notes || "")}</div>
              </div>
              <div class="vc-route-actions">
                <button class="btn btn-primary" data-vc-failover="${esc(r.id)}">
                  ${isBackup ? "切回主供货源" : "一键切备选源"}
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="vc-pipeline-wrap">
        <div class="vc-panel-hdr">
          <div>
            <h3>阿奇索 × 91卡券 × 卡盟双轨供货架构</h3>
            <p class="vc-muted">电商前台全用阿奇索收单秒发，中间 91 卡券统一管理多店卡密防超卖，上游对接一级直连或限额卡盟。</p>
          </div>
        </div>
        <div class="vc-stages-row">${stagesHtml}</div>
        <div class="vc-panel-hdr" style="margin-top:20px;">
          <div>
            <h3>在跑泛亚虚拟供货线路（${(vc.routes || []).length} 条）</h3>
          </div>
        </div>
        <div class="vc-routes-list">${routesHtml}</div>
      </div>
    `;
  }

  function renderMatrixTab(vc, filteredList) {
    const { esc } = B();
    const personaRows = (vc.personaMatrix || [])
      .map(
        (m) => `
          <tr>
            <td><strong>${esc(m.persona)}</strong></td>
            <td><span class="badge ${m.tone === "core" ? "badge-green" : m.tone === "caution" ? "badge-amber" : "badge-gray"}">${esc(m.recommended)}</span></td>
            <td>${esc(m.why)}</td>
          </tr>
        `
      )
      .join("");

    const platRows = (filteredList || [])
      .map(
        (p) => `
          <tr>
            <td>
              <button type="button" class="vc-plat-link" data-vc-open-plat="${esc(p.platform_key)}"><strong>${esc(p.platform_name)}</strong></button>
            </td>
            <td>${esc(p.category_name)}</td>
            <td><strong>★ ${Number(p.score_total || 0).toFixed(1)}</strong></td>
            <td>${esc(p.fee_summary)}</td>
            <td>${esc(p.settlement_cycle)}</td>
            <td>${RISK_BADGE[p.risk_grade] || RISK_BADGE.safe}</td>
            <td class="vc-muted">${esc(p.best_for)}</td>
          </tr>
        `
      )
      .join("");

    return `
      <div class="vc-matrix-wrap">
        <div class="vc-section-box">
          <h3>泛亚 7 类业务选型速查矩阵</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>业务场景 / 人群</th><th>推荐渠道组合</th><th>核心决策依据</th></tr>
              </thead>
              <tbody>${personaRows}</tbody>
            </table>
          </div>
        </div>
        <div class="vc-section-box" style="margin-top:18px;">
          <h3>23 家发卡与供货渠道 5 维对比总表</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>平台名称</th><th>分类</th><th>综合评分</th><th>费率模式</th><th>结算周期</th><th>风险分级</th><th>最适合用来卖什么</th></tr>
              </thead>
              <tbody>${platRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderPlatformModal() {
    closeModal();
    const { esc, toast, apiCall, reloadData } = B();
    const vc = getVC();
    const p = vc.platforms.find((x) => x.platform_key === modalState.platformKey);
    if (!p) return;

    const videos = p.tutorial_videos || [];
    const curVid = videos[modalState.videoIdx] || videos[0] || null;
    const isBlocked = p.risk_grade === "blocked";

    let tabBody = "";
    if (modalState.tab === "rate") {
      const s = p.scores || {};
      tabBody = `
        <form id="vc-rate-form" class="vc-rate-form">
          <div class="vc-rate-grid">
            ${SCORE_AXES.map((ax) => {
              const val = Number(s[ax.key] || 4);
              return `
                <label class="vc-rate-item">
                  <div class="vc-rate-lbl"><span>${esc(ax.label)}</span><strong id="vc-val-${esc(ax.key)}">${val} 分</strong></div>
                  <input type="range" min="1" max="5" step="1" name="${esc(ax.key)}" value="${val}" data-vc-range="${esc(ax.key)}" />
                </label>
              `;
            }).join("")}
          </div>
          <label class="vc-form-block">
            <span>老板批注 / 实测最新动向</span>
            <textarea name="boss_note" rows="3" placeholder="填实测费率、关停公告或防呆提醒...">${esc(p.boss_note || "")}</textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="submit" class="btn btn-primary">保存评分并刷新均分</button>
          </div>
        </form>
      `;
    } else if (modalState.tab === "videos") {
      if (!videos.length) {
        tabBody = `<div class="empty-state">本渠道当前主要靠官网接入指南实操，暂未收录第三方视频。可直接打开官网文档查看。</div>`;
      } else {
        const ch = CHANNEL_TAG[curVid.channel] || CHANNEL_TAG.official;
        const isUnreviewed = curVid.review_status !== "official";
        const player = curVid.embed_url
          ? `<iframe class="vc-video-frame" src="${esc(curVid.embed_url)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
          : `<div class="vc-video-fallback">
               <p>本条为官方图文文档入口：<strong>${esc(curVid.title)}</strong></p>
               <a class="btn btn-primary" href="${esc(curVid.raw_url)}" target="_blank" rel="noopener">↗ 打开官方实操指南</a>
             </div>`;
        tabBody = `
          ${
            isUnreviewed
              ? `<div class="oc-unreviewed-banner">⚠️ <strong>此内容未经过审查</strong>（涉外或第三方投稿视频仅作操作参考，严禁泄露我司商户密钥）</div>`
              : ""
          }
          <div class="vc-video-switch">
            ${videos
              .map((v, i) => {
                const tag = CHANNEL_TAG[v.channel] || CHANNEL_TAG.official;
                return `<button type="button" class="btn ${i === modalState.videoIdx ? "btn-primary" : ""}" data-vc-vid-idx="${i}"><span class="oc-ch-tag ${tag.cls}">${tag.label}</span> ${esc(v.title)}</button>`;
              })
              .join("")}
          </div>
          ${player}
          <div class="vc-video-meta">
            <span><span class="oc-ch-tag ${ch.cls}">${ch.label}</span> 作者：${esc(curVid.author || "-")} · 适用范围：${esc(curVid.scope || "-")} · 核验记录：${esc(curVid.verify_record || "-")}</span>
            ${curVid.raw_url ? `<a href="${esc(curVid.raw_url)}" target="_blank" rel="noopener">↗ 原站打开视频</a>` : ""}
          </div>
        `;
      }
    } else {
      const pros = (p.pros || []).map((x) => `<li>✅ ${esc(x)}</li>`).join("") || "<li class='vc-muted'>暂无建议优点（禁区渠道）</li>";
      const cons = (p.cons || []).map((x) => `<li>⚠️ ${esc(x)}</li>`).join("");
      const steps = (p.setup_steps || [])
        .map((st, idx) => `<div class="vc-step-row"><span class="vc-step-no">${idx + 1}</span><span>${esc(st)}</span></div>`)
        .join("");
      tabBody = `
        <div class="vc-detail-cols">
          <div class="vc-detail-block">
            <h4>核心优势</h4>
            <ul class="vc-list">${pros}</ul>
            <h4 style="margin-top:14px;">风控坑点与限制</h4>
            <ul class="vc-list">${cons}</ul>
          </div>
          <div class="vc-detail-block">
            <h4>极速接入步骤（按顺序操作）</h4>
            <div class="vc-steps-list">${steps}</div>
            ${
              p.boss_note
                ? `<div class="vc-boss-note ${isBlocked ? "is-red" : ""}"><strong>老板台账批注：</strong>${esc(p.boss_note)}</div>`
                : ""
            }
          </div>
        </div>
      `;
    }

    modalEl = document.createElement("div");
    modalEl.className = "vc-modal-backdrop";
    modalEl.innerHTML = `
      <div class="vc-modal-shell">
        <div class="vc-modal-head">
          <div>
            <div class="vc-modal-badges">
              <span class="badge badge-gray">${esc(p.category_name)}</span>
              ${RISK_BADGE[p.risk_grade] || RISK_BADGE.safe}
              <span class="badge ${isBlocked ? "badge-red" : "badge-green"}">★ ${Number(p.score_total || 0).toFixed(1)} 分</span>
            </div>
            <h2>${esc(p.platform_name)}</h2>
            <div class="vc-muted">${esc(p.fee_summary)} · ${esc(p.settlement_cycle)}</div>
          </div>
          <div class="vc-modal-head-right">
            ${p.official_url ? `<a class="btn" href="${esc(p.official_url)}" target="_blank" rel="noopener">↗ 官方平台</a>` : ""}
            ${p.open_doc_url ? `<a class="btn" href="${esc(p.open_doc_url)}" target="_blank" rel="noopener">📘 开发/接入文档</a>` : ""}
            <button type="button" class="btn" data-vc-close-modal="1">✕ 关闭</button>
          </div>
        </div>
        <div class="vc-modal-tabs">
          <button type="button" class="btn ${modalState.tab === "overview" ? "btn-primary" : ""}" data-vc-modal-tab="overview">📋 接入流程与风控坑点</button>
          <button type="button" class="btn ${modalState.tab === "rate" ? "btn-primary" : ""}" data-vc-modal-tab="rate">⭐ 5维评分打分</button>
          <button type="button" class="btn ${modalState.tab === "videos" ? "btn-primary" : ""}" data-vc-modal-tab="videos">🎬 实操视频与教程（${videos.length}）</button>
        </div>
        <div class="vc-modal-body">${tabBody}</div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl || e.target.closest("[data-vc-close-modal]")) {
        closeModal();
        return;
      }
      const tb = e.target.closest("[data-vc-modal-tab]");
      if (tb) {
        modalState.tab = tb.getAttribute("data-vc-modal-tab");
        renderPlatformModal();
        return;
      }
      const vb = e.target.closest("[data-vc-vid-idx]");
      if (vb) {
        modalState.videoIdx = Number(vb.getAttribute("data-vc-vid-idx") || 0);
        renderPlatformModal();
      }
    });

    modalEl.querySelectorAll("[data-vc-range]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.getAttribute("data-vc-range");
        const el = modalEl.querySelector(`#vc-val-${k}`);
        if (el) el.textContent = `${inp.value} 分`;
      });
    });

    const form = modalEl.querySelector("#vc-rate-form");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const scores = {};
        SCORE_AXES.forEach((ax) => {
          scores[ax.key] = Number(fd.get(ax.key) || 4);
        });
        try {
          await apiCall("/api/virtual-center/platforms/rate", {
            platform_key: p.platform_key,
            scores,
            boss_note: fd.get("boss_note") || "",
          });
          toast("已更新 5 维评分与老板批注", "success");
          await reloadData();
          modalState.tab = "overview";
          renderPlatformModal();
        } catch (err) {
          toast(err.message || "评分更新失败", "error");
        }
      });
    }
  }

  function openNewRouteModal() {
    closeRouteModal();
    const { esc, toast, apiCall, reloadData } = B();
    const vc = getVC();
    const activePlats = vc.platforms.filter((p) => p.risk_grade !== "blocked");
    const platOptions = vc.platforms
      .map((p) => `<option value="${esc(p.platform_key)}">${esc(p.platform_name)}${p.risk_grade === "blocked" ? " (⛔ 禁止)" : ""}</option>`)
      .join("");
    const safeBackupOptions = `<option value="">-- 暂不配备选 --</option>` + activePlats
      .map((p) => `<option value="${esc(p.platform_key)}" ${p.platform_key === "masuda_alt" ? "selected" : ""}>${esc(p.platform_name)}</option>`)
      .join("");

    routeModalEl = document.createElement("div");
    routeModalEl.className = "vc-modal-backdrop";
    routeModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 新增阿奇索/卡盟供货线路</h2>
            <div class="vc-muted">硬规则防呆：中小卡盟单仓预存余额/上限超过 ¥500 或选取 Sellix/Shoppy 禁区，保存时自动拦截。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn" data-vc-close-route="1">✕ 关闭</button>
          </div>
        </div>
        <form id="vc-new-route-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>线路名称 *</span>
              <input name="route_name" required placeholder="例如：瑞幸咖啡券 · 拼多多主线" />
            </label>
            <label class="vc-form-block">
              <span>经营虚拟 SKU 类目 *</span>
              <input name="sku_category" required placeholder="例如：咖啡代金券 / 游戏点卡" />
            </label>
            <label class="vc-form-block">
              <span>承接销售平台</span>
              <input name="sales_channels" value="淘宝 · 拼多多 · 闲鱼 · 小红书" />
            </label>
            <label class="vc-form-block">
              <span>发卡总控引擎</span>
              <select name="delivery_engine_key">
                <option value="agiso" selected>阿奇索 · 自动发货总控</option>
                <option value="agiso_open">阿奇索开放平台 · Open API</option>
                <option value="dujiaoka">独角数卡 / Dujiao-Next</option>
                <option value="acg_faka">异次元发卡 ACG-Faka</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>统一库存中间件</span>
              <input name="warehouse_middleware" value="91卡券仓库" />
            </label>
            <label class="vc-form-block">
              <span>上游主供货源</span>
              <select name="upstream_source_key">${platOptions}</select>
            </label>
            <label class="vc-form-block">
              <span>备选热切源（Backup）</span>
              <select name="backup_source_key">${safeBackupOptions}</select>
            </label>
            <label class="vc-form-block">
              <span>当前预存余额（元）</span>
              <input type="number" name="prepaid_balance_yuan" value="300" min="0" />
            </label>
            <label class="vc-form-block">
              <span>预存上限红线（元 · 小卡盟 ≤ 500）</span>
              <input type="number" name="prepaid_cap_yuan" value="500" min="0" />
            </label>
            <label class="vc-form-block">
              <span>对接负责人</span>
              <input name="assigned_staff" value="陈晓雯" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>风控备注与接单规则</span>
            <textarea name="notes" rows="2" placeholder="说明日常清账频率或备选源切换条件..."></textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn" data-vc-close-route="1">取消</button>
            <button type="submit" class="btn btn-primary">创建并校验供货线路</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(routeModalEl);

    routeModalEl.addEventListener("click", (e) => {
      if (e.target === routeModalEl || e.target.closest("[data-vc-close-route]")) {
        closeRouteModal();
      }
    });

    const form = routeModalEl.querySelector("#vc-new-route-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      try {
        await apiCall("/api/virtual-center/routes", {
          route_name: fd.get("route_name"),
          sku_category: fd.get("sku_category"),
          sales_channels: fd.get("sales_channels"),
          delivery_engine_key: fd.get("delivery_engine_key"),
          warehouse_middleware: fd.get("warehouse_middleware"),
          upstream_source_key: fd.get("upstream_source_key"),
          backup_source_key: fd.get("backup_source_key"),
          prepaid_balance_yuan: Number(fd.get("prepaid_balance_yuan") || 0),
          prepaid_cap_yuan: Number(fd.get("prepaid_cap_yuan") || 500),
          assigned_staff: fd.get("assigned_staff"),
          notes: fd.get("notes"),
        });
        toast("已新增并验证虚拟供货线路", "success");
        closeRouteModal();
        await reloadData();
        activeTab = "pipeline";
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "校验被拦截", "error");
      }
    });
  }

  function renderVirtualCenterView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const vc = getVC();
    const dim = getViewDim("virtual_center");
    const filtered = filterPlatforms(vc.platforms);

    const riskRows = (vc.riskChecklist || [])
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
    if (activeTab === "pipeline") {
      bodyHtml = renderPipelineTab(vc);
    } else if (activeTab === "matrix") {
      bodyHtml = renderMatrixTab(vc, filtered);
    } else {
      const countsByCat = {};
      vc.platforms.forEach((p) => {
        countsByCat[p.category_key] = (countsByCat[p.category_key] || 0) + 1;
      });
      bodyHtml = `
        ${renderLedgerDimBar("virtual_center", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜平台 / 阿奇索 / 91卡券 / 卡盟 / 独角数卡 / Whop...",
          chips: [
            { value: "ALL", label: "全部平台", count: vc.platforms.length },
            { value: "agiso_kameng", label: "阿奇索 / 91卡券 / 卡盟", count: countsByCat.agiso_kameng || 0, dot: "grn" },
            { value: "domestic_saas", label: "国内商业 SaaS", count: countsByCat.domestic_saas || 0 },
            { value: "open_source", label: "开源自建系统", count: countsByCat.open_source || 0 },
            { value: "compliant_tools", label: "合规 / 创作变现", count: countsByCat.compliant_tools || 0 },
            { value: "overseas_and_risk", label: "海外变现 & 高危", count: countsByCat.overseas_and_risk || 0, dot: "amb" },
            { value: "blocked", label: "查封禁区", count: vc.summary.blocked_count || 2, dot: "red" },
          ],
        })}
        ${renderGroupedOrPagedRows("virtual_center", filtered, {
          dim,
          renderGalleryFn: (rows) => renderGalleryGrid(rows),
          renderTableFn: (rows) => renderMatrixTab(vc, rows),
        })}
      `;
    }

    return `
      <div class="vc-root">
        <header class="vi-head">
          <div class="vi-title-row">
            <h2>虚拟产品中心 ${qTip("virtual_center_rules")}</h2>
            <span class="sub">阿奇索 × 91卡券总控 · 23 大平台评分 · 中小卡盟 ≤ ¥500 熔断</span>
          </div>
          <div class="vi-actions">
            <button type="button" class="btn btn-primary btn-sm" data-vc-new-route="1">+ 新增供货线路</button>
          </div>
        </header>

        <details class="oc-strategy-pill">
          <summary>💡 发卡与供货铁律：电商全渠道统一走「阿奇索 → 91卡券」0流水抽成；中小卡盟单仓硬锁 ≤ ¥500 · ⛔ 永久拉黑 Sellix / Shoppy · 点开看 4 条完整红线 ▸</summary>
          <div class="vc-risk-grid">${riskRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-vc-tab="gallery"><span>1. 23大平台画廊</span><em>${vc.summary.platform_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "pipeline" ? "on" : ""}" data-vc-tab="pipeline"><span>2. 阿奇索×卡盟链路</span><em>${vc.summary.route_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "matrix" ? "on" : ""}" data-vc-tab="matrix"><span>3. 选型与对比矩阵</span><em>${vc.summary.platform_count}</em></button>
          </div>
        </nav>

        ${bodyHtml}
      </div>
    `;
  }

  let eventsBound = false;
  function bindVirtualCenterEvents() {
    if (eventsBound) return;
    eventsBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (routeModalEl) closeRouteModal();
        else if (modalEl) closeModal();
      }
    });
    document.addEventListener("click", async (e) => {
      if (!e.target.closest(".vc-more-wrap") && openMenuKey) {
        openMenuKey = null;
        if (B().state.view === "virtual_center") B().renderCurrentView();
      }
      const tabBtn = e.target.closest("[data-vc-tab]");
      if (tabBtn) {
        activeTab = tabBtn.getAttribute("data-vc-tab") || "gallery";
        openMenuKey = null;
        B().renderCurrentView();
        return;
      }
      const menuBtn = e.target.closest("[data-vc-menu-toggle]");
      if (menuBtn) {
        e.stopPropagation();
        const k = menuBtn.getAttribute("data-vc-menu-toggle");
        openMenuKey = openMenuKey === k ? null : k;
        B().renderCurrentView();
        return;
      }
      const openBtn = e.target.closest("[data-vc-open-plat]");
      if (openBtn) {
        modalState.platformKey = openBtn.getAttribute("data-vc-open-plat");
        modalState.tab = openBtn.getAttribute("data-vc-open-tab") || "overview";
        modalState.videoIdx = 0;
        openMenuKey = null;
        renderPlatformModal();
        return;
      }
      const newRouteBtn = e.target.closest("[data-vc-new-route]");
      if (newRouteBtn) {
        openNewRouteModal();
        return;
      }
      const failoverBtn = e.target.closest("[data-vc-failover]");
      if (failoverBtn) {
        const rid = failoverBtn.getAttribute("data-vc-failover");
        try {
          const res = await B().apiCall("/api/virtual-center/routes/failover", { route_id: rid });
          B().toast(
            res.active_source === "backup" ? "已一键切换至备选供货源（Ready → Switched）" : "已切回主供货源",
            "success"
          );
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "切换失败", "error");
        }
      }
    });
  }

  window.LedgerVirtualCenter = {
    renderVirtualCenterView,
    bindVirtualCenterEvents,
    openPlatformModal: (platformKey, tab = "overview") => {
      modalState.platformKey = platformKey;
      modalState.tab = tab;
      modalState.videoIdx = 0;
      renderPlatformModal();
    },
    openNewRouteModal,
  };
})();
