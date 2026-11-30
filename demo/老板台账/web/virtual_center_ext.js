/* 老板全量台账 · 虚拟产品中心（国内虚拟生态统筹 · 无自然曝光须外部引流 · 阿奇索×91卡券×卡盟×自建站） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "pipeline" | "matrix"
  let modalEl = null;
  let routeModalEl = null;
  let modalState = {
    platformKey: null,
    tab: "overview", // "overview" | "videos"
    videoIdx: 0,
  };
  let openMenuKey = null;

  const ROLE_ASSET_META = {
    fulfillment_hub: { cls: "badge-green", label: "🟢 自动发货总控" },
    kameng_pool: { cls: "badge-amber", label: "🟡 卡盟供货池" },
    checkout_site: { cls: "badge-blue", label: "🔵 私域发卡收银台" },
  };

  const RISK_BADGE = {
    safe: `<span class="badge badge-green">🟢 合规稳健</span>`,
    caution: `<span class="badge badge-amber">🟡 限额防跑路</span>`,
  };

  const CHANNEL_TAG = {
    bilibili: { cls: "ch-bilibili", label: "B站" },
    douyin: { cls: "ch-douyin", label: "抖音" },
    official: { cls: "ch-official", label: "官网文档" },
  };

  function getVC() {
    const vc = (B().state.boot && B().state.boot.virtual_center) || {};
    return {
      categories: Array.isArray(vc.categories) ? vc.categories : [],
      platforms: Array.isArray(vc.platforms) ? vc.platforms : [],
      routes: Array.isArray(vc.routes) ? vc.routes : [],
      flowStages: Array.isArray(vc.flow_stages) ? vc.flow_stages : [],
      ecomVsVirtualDiff: Array.isArray(vc.ecom_vs_virtual_diff) ? vc.ecom_vs_virtual_diff : [],
      orchestrationRules: Array.isArray(vc.orchestration_rules) ? vc.orchestration_rules : [],
      smallKamengMax: vc.small_kameng_max_yuan || 500,
      summary: vc.summary || {
        platform_count: 12,
        official_shot_count: 7,
        route_count: 5,
        small_kameng_route_count: 1,
      },
    };
  }

  function canEditMeta() {
    const st = B().state || {};
    return st.viewerRole === "boss" || (st.viewerRole === "supervisor" && (!st.viewerStaff || st.viewerStaff === "周安"));
  }

  function filterPlatforms(list) {
    const { getViewDim } = B();
    const dim = getViewDim("virtual_center");
    return list.filter((p) => {
      if (dim.status && dim.status !== "ALL") {
        if (dim.status === "tier_primary") {
          if (p.tier !== "primary") return false;
        } else if (dim.status === "tier_aux") {
          if (p.tier !== "auxiliary") return false;
        } else if (p.category_key !== dim.status) {
          return false;
        }
      }
      if (!dim.q) return true;
      const needle = dim.q.trim().toLowerCase();
      const hay = [
        p.platform_name,
        p.category_name,
        p.traffic_reality,
        p.account_count_rule,
        p.traffic_source_guide,
        p.fee_summary,
        p.settlement_cycle,
        p.ops_note,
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
    const isCaution = p.risk_grade === "caution";
    const topLeft = `<span class="vc-shot-pill">${esc(p.category_name)}</span>`;
    const topRight = `<span class="vc-reality-pill ${isCaution ? "is-amber" : ""}">${esc(p.traffic_reality || "无自然曝光")}</span>`;

    if (p.cover_mode === "official_web" && p.cover_image) {
      return `
        <div class="vc-card-cover is-photo" data-vc-open-plat="${esc(p.platform_key)}">
          <img src="${esc(p.cover_image)}" alt="${esc(p.platform_name)}" loading="lazy" />
          <div class="vc-cover-top">${topLeft}${topRight}</div>
          <div class="vc-cover-bottom-tag">📸 官网实景快照</div>
        </div>
      `;
    }

    const badgesHtml = (p.arch_badges || [])
      .slice(0, 3)
      .map((b) => `<span class="vc-arch-chip">${esc(b)}</span>`)
      .join("");
    const safeBg = p.theme_color || "#2563EB";
    return `
      <div class="vc-card-cover is-arch" style="--vc-accent:${esc(safeBg)}" data-vc-open-plat="${esc(p.platform_key)}">
        <div class="vc-cover-top">${topLeft}${topRight}</div>
        <div class="vc-arch-body">
          <div class="vc-arch-kicker"><span class="vc-dot ${isCaution ? "vc-dot-amb" : "vc-dot-grn"}"></span>${esc(isCaution ? "小额控额货源" : "国内虚拟交付通道")}</div>
          <div class="vc-arch-title">${esc(p.platform_name)}</div>
          <div class="vc-arch-chips">${badgesHtml}</div>
        </div>
      </div>
    `;
  }

  function renderCardItem(p) {
    const { esc } = B();
    const isPrimary = p.tier === "primary";
    const isCaution = p.risk_grade === "caution";
    const isMenuOpen = openMenuKey === p.platform_key;
    const tierPill = isPrimary
      ? `<span class="badge badge-blue">⭐ 核心主用</span>`
      : `<span class="badge badge-gray">${isCaution ? "辅助·限额 ≤¥500" : "辅助补充"}</span>`;
    return `
      <article class="vc-card ${isPrimary ? "is-primary-tier" : ""}">
        ${renderCoverSlot(p)}
        <div class="vc-card-body">
          <div class="vc-card-title-row">
            <h3 class="vc-card-title" title="${esc(p.platform_name)}">${esc(p.platform_name)}</h3>
            ${tierPill}
          </div>
          <div class="vc-count-rule"><strong>建议开几个：</strong>${esc(p.account_count_rule)}</div>
          <p class="vc-card-desc">${esc(p.traffic_source_guide || p.ops_note || "")}</p>
          <div class="vc-meta-pair">
            <div class="vc-meta-cell"><span>费用模式</span><strong>${esc(p.fee_summary || "-")}</strong></div>
            <div class="vc-meta-cell"><span>资金结算</span><strong>${esc(p.settlement_cycle || "-")}</strong></div>
          </div>
        </div>
        <div class="vc-card-foot">
          <button type="button" class="btn btn-primary vc-foot-cta" data-vc-open-plat="${esc(p.platform_key)}">点开看开通步骤</button>
          <div class="vc-more-wrap">
            <button type="button" class="btn vc-more-btn" title="更多操作" data-vc-menu-toggle="${esc(p.platform_key)}">⋯</button>
            ${
              isMenuOpen
                ? `<div class="vc-more-pop">
                    ${p.official_url ? `<a href="${esc(p.official_url)}" target="_blank" rel="noopener">↗ 打开平台官网</a>` : ""}
                    ${p.open_doc_url ? `<a href="${esc(p.open_doc_url)}" target="_blank" rel="noopener">📘 官方图文教程</a>` : ""}
                    <button type="button" data-vc-open-plat="${esc(p.platform_key)}" data-vc-open-tab="videos">🎬 看实操视频 (${(p.tutorial_videos || []).length})</button>
                  </div>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderGalleryGrid(platforms) {
    if (!platforms.length) {
      return `<div class="empty-state">没有匹配的国内虚拟平台或工具，试试清空筛选或搜索关键词。</div>`;
    }
    const pri = platforms.filter((p) => p.tier === "primary");
    const aux = platforms.filter((p) => p.tier !== "primary");
    const blocks = [];
    if (pri.length) {
      blocks.push(`
        <section class="vc-tier-block is-primary">
          <div class="vc-tier-hdr">
            <div>
              <strong>⭐ 主用核心 · 阿奇索自动发货体系（全公司虚拟交付主干）</strong>
              <span class="vc-muted">全司公域店铺成交主力全部汇入此体系</span>
            </div>
            <span class="badge badge-blue">全司 90%+ 公域单走这里</span>
          </div>
          <div class="vc-cards-grid">${pri.map(renderCardItem).join("")}</div>
        </section>
      `);
    }
    if (aux.length) {
      blocks.push(`
        <section class="vc-tier-block is-aux">
          <div class="vc-tier-hdr">
            <div>
              <strong>🔧 辅助与补充站点（上游卡盟 / 商业发卡 / 自建独立站 / 创作收银 · 按需为辅）</strong>
              <span class="vc-muted">无自然曝光，仅承接上游补货与私域补充</span>
            </div>
            <span class="badge badge-gray">按需补充 · 禁止多开</span>
          </div>
          <div class="vc-cards-grid">${aux.map(renderCardItem).join("")}</div>
        </section>
      `);
    }
    return blocks.join("");
  }

  function renderPipelineTab(vc) {
    const { esc } = B();
    const stagesHtml = (vc.flowStages || [])
      .map(
        (s, idx) => `
          <div class="vc-stage-card">
            <div class="vc-stage-no">第 ${s.step_no} 步 · ${esc(s.actor)}</div>
            <div class="vc-stage-title">${esc(s.title)}</div>
            <div class="vc-stage-desc">${esc(s.summary)}</div>
            <div class="vc-stage-rule">统筹铁律：${esc(s.rule)}</div>
          </div>
          ${idx < vc.flowStages.length - 1 ? `<div class="vc-stage-arrow">➜</div>` : ""}
        `
      )
      .join("");

    const renderRouteCard = (r) => {
        const isBackup = r.active_source === "backup";
        const roleMeta = ROLE_ASSET_META[r.asset_role] || ROLE_ASSET_META.fulfillment_hub;
        const pct = r.prepaid_cap_yuan > 0 ? Math.min(100, Math.round((r.prepaid_balance_yuan / r.prepaid_cap_yuan) * 100)) : 0;
        return `
          <div class="vc-route-card ${isBackup ? "is-switched" : ""}">
            <div class="vc-route-head">
              <div>
                <div class="vc-route-title">
                  <span class="badge ${roleMeta.cls}" style="margin-right:6px;">${roleMeta.label}</span>
                  ${esc(r.route_name)}
                </div>
                <div class="vc-route-sub">承接类目：${esc(r.sku_category)} · 流量入口：${esc(r.sales_channels)} · 负责人：${esc(r.assigned_staff)}</div>
              </div>
              <span class="badge ${isBackup ? "badge-amber" : "badge-green"}">
                ${isBackup ? "🟡 已切换至备选源" : "🟢 主链路在线"}
              </span>
            </div>
            <div class="vc-route-chain">
              <span class="vc-node-pill is-engine" data-vc-open-plat="${esc(r.delivery_engine_key)}">交付引擎：${esc(r.delivery_engine_name)}</span>
              <span>➔</span>
              <span class="vc-node-pill is-mid">${esc(r.warehouse_middleware)}</span>
              <span>➔</span>
              <span class="vc-node-pill ${!isBackup ? "is-active" : "is-muted"}" data-vc-open-plat="${esc(r.upstream_source_key)}">主源：${esc(r.upstream_source_name)}</span>
              ${
                r.backup_source_key
                  ? `<span>⇄</span><span class="vc-node-pill ${isBackup ? "is-active" : "is-muted"}" data-vc-open-plat="${esc(r.backup_source_key)}">备选：${esc(r.backup_source_name)}</span>`
                  : ""
              }
            </div>
            <div class="vc-route-foot">
              <div class="vc-route-budget">
                ${
                  r.prepaid_cap_yuan > 0
                    ? `<span>卡盟预存余额：<b>¥${r.prepaid_balance_yuan}</b> / 上限 ¥${r.prepaid_cap_yuan}（${pct}%）${r.is_small_kameng ? " · <em class='vc-red-txt'>中小卡盟硬锁 ≤ ¥500</em>" : ""}</span>`
                    : `<span>平台/直签商户原路收款（0 上游预存压钱）</span>`
                }
                <div class="vc-route-note">${esc(r.notes || "")}</div>
              </div>
              <div class="vc-route-actions">
                ${
                  r.backup_source_key
                    ? `<button type="button" class="btn btn-primary" data-vc-failover="${esc(r.id)}">${isBackup ? "切回主供货源" : "一键切备选源"}</button>`
                    : `<span class="vc-muted">无备选源</span>`
                }
              </div>
            </div>
          </div>
        `;
      };

    const routes = vc.routes || [];
    const mainHubs = routes.filter((r) => r.asset_role === "fulfillment_hub");
    const auxAssets = routes.filter((r) => r.asset_role !== "fulfillment_hub");

    return `
      <div class="vc-pipeline-wrap">
        <div class="vc-panel-hdr">
          <div>
            <h3>国内虚拟生态统筹流：阿奇索为主干 · 其余辅站按需承接</h3>
            <p class="vc-muted">发卡网和卡盟自己没有曝光，不靠多开拼流量；把所有公域成交汇聚至阿奇索+91卡券主仓，私域与补货走辅助渠道。</p>
          </div>
        </div>
        <div class="vc-stages-row">${stagesHtml}</div>
        <div class="vc-tier-subhdr" style="margin-top:20px;">
          <span>⭐ 主线：阿奇索 + 91卡券主力总控（${mainHubs.length} 项）</span>
        </div>
        <div class="vc-routes-list">${mainHubs.map(renderRouteCard).join("")}</div>
        <div class="vc-tier-subhdr" style="margin-top:18px;">
          <span>🔧 辅线：卡盟补货池 & 私域辅助收银站（${auxAssets.length} 项）</span>
        </div>
        <div class="vc-routes-list">${auxAssets.map(renderRouteCard).join("")}</div>
      </div>
    `;
  }

  function renderMatrixTab(vc, filteredList) {
    const { esc } = B();
    const diffRows = (vc.ecomVsVirtualDiff || [])
      .map(
        (d) => `
          <tr>
            <td><strong>${esc(d.dimension)}</strong></td>
            <td>${esc(d.ecom_center)}</td>
            <td>${esc(d.virtual_center)}</td>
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
            <td><span class="badge ${p.tier === "primary" ? "badge-blue" : "badge-gray"}">${p.tier === "primary" ? "⭐ 核心主用" : "辅助补充"}</span></td>
            <td>${esc(p.category_name)}</td>
            <td><span class="badge ${p.risk_grade === "caution" ? "badge-amber" : "badge-green"}">${esc(p.traffic_reality)}</span></td>
            <td>${esc(p.account_count_rule)}</td>
            <td class="vc-muted">${esc(p.traffic_source_guide)}</td>
            <td>${esc(p.settlement_cycle)}</td>
          </tr>
        `
      )
      .join("");

    return `
      <div class="vc-matrix-wrap">
        <div class="vc-section-box">
          <h3>开店中心（公域电商） vs 虚拟中心（阿奇索为主 · 其余站为辅）口径核心差异</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>对比维度</th><th>开店中心（淘宝/闲鱼/小红书等 10 大电商）</th><th>虚拟中心（阿奇索为主 · 其余 9 站为辅）</th></tr>
              </thead>
              <tbody>${diffRows}</tbody>
            </table>
          </div>
        </div>
        <div class="vc-section-box" style="margin-top:18px;">
          <h3>国内 12 大平台主辅定位、数量策略与引流要求总表</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>平台 / 工具</th><th>主/辅定位</th><th>角色分类</th><th>曝光真相</th><th>公司建议开几个</th><th>流量靠哪里来</th><th>资金结算口径</th></tr>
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
    const isCaution = p.risk_grade === "caution";
    const editable = canEditMeta();

    let tabBody = "";
    if (modalState.tab === "videos") {
      const playerHtml = curVid
        ? (() => {
            const ch = CHANNEL_TAG[curVid.channel] || CHANNEL_TAG.official;
            const isUnreviewed = curVid.review_status !== "official";
            const frame = curVid.embed_url
              ? `<iframe class="vc-video-frame" src="${esc(curVid.embed_url)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
              : `<div class="vc-video-fallback">
                   <p>本条为官方图文实操文档：<strong>${esc(curVid.title)}</strong></p>
                   <a class="btn btn-primary" href="${esc(curVid.raw_url)}" target="_blank" rel="noopener">↗ 打开官方实操指南</a>
                 </div>`;
            return `
              ${
                isUnreviewed
                  ? `<div class="oc-unreviewed-banner">⚠️ <strong>此内容未经过审查</strong>（B站第三方 UP 主搭建或实操演示，仅作步骤参考，严禁下载来历不明源码或泄露我司商户秘钥）</div>`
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
              ${frame}
              <div class="vc-video-meta">
                <span><span class="oc-ch-tag ${ch.cls}">${ch.label}</span> 作者：${esc(curVid.author || "-")} · 适用范围：${esc(curVid.scope || "-")} · 核验记录：${esc(curVid.verify_record || "-")}</span>
                ${curVid.raw_url ? `<a href="${esc(curVid.raw_url)}" target="_blank" rel="noopener">↗ 原站打开</a>` : ""}
              </div>
            `;
          })()
        : `<div class="empty-state">本平台目前以官方后台图文指引为主，暂无收录视频；可直接点击右上角「官方图文教程」或在下方补充 B 站/官方链接。</div>`;

      const addVideoBox = editable
        ? `
          <details class="vc-add-vid-box">
            <summary>+ 补录本平台 B 站 / 抖音 / 官方教程链接</summary>
            <form id="vc-add-vid-form" class="vc-form-grid" style="margin-top:10px;">
              <label class="vc-form-block">
                <span>渠道类型</span>
                <select name="channel">
                  <option value="bilibili">Bilibili 视频</option>
                  <option value="douyin">抖音外链</option>
                  <option value="official">官网文档</option>
                </select>
              </label>
              <label class="vc-form-block">
                <span>教程标题 *</span>
                <input name="title" required placeholder="例如：阿奇索拼多多自动发货实操" />
              </label>
              <label class="vc-form-block">
                <span>完整 https:// 链接 *</span>
                <input name="raw_url" required placeholder="https://www.bilibili.com/video/BV..." />
              </label>
              <label class="vc-form-block">
                <span>适用说明</span>
                <input name="scope" value="国内开户与自动发货实操" />
              </label>
              <div style="grid-column:span 2;display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">收录教程到本平台</button>
              </div>
            </form>
          </details>
        `
        : "";

      tabBody = `${playerHtml}${addVideoBox}`;
    } else {
      const prereqs = (p.prereqs || []).map((x) => `<li>📌 ${esc(x)}</li>`).join("");
      const steps = (p.setup_steps || [])
        .map((st, idx) => `<div class="vc-step-row"><span class="vc-step-no">${idx + 1}</span><span>${esc(st)}</span></div>`)
        .join("");
      const pitfalls = (p.pitfalls || []).map((x) => `<li>⚠️ ${esc(x)}</li>`).join("");

      const noteSection = editable
        ? `
          <form id="vc-note-form" class="vc-note-form">
            <label class="vc-form-block">
              <span><strong>老板 / 主管统筹批注</strong>（保存后全员只读同步）</span>
              <textarea name="ops_note" rows="2">${esc(p.ops_note || "")}</textarea>
            </label>
            <div class="vc-modal-actions">
              <button type="submit" class="btn btn-primary btn-sm">保存统筹批注</button>
            </div>
          </form>
        `
        : `<div class="vc-boss-note ${isCaution ? "is-amber" : ""}"><strong>统筹批注：</strong>${esc(p.ops_note || "")}</div>`;

      tabBody = `
        <div class="vc-traffic-callout">
          <div><strong>为什么不需要像电商一样开很多店：</strong>${esc(p.account_count_rule)}</div>
          <div style="margin-top:4px;"><strong>真实流量靠什么进来：</strong>${esc(p.traffic_source_guide)}</div>
          <div style="margin-top:4px;"><strong>资质与结算要求：</strong>${esc(p.entity_requirement)} ｜ ${esc(p.settlement_cycle)}</div>
        </div>
        <div class="vc-detail-cols">
          <div class="vc-detail-block">
            <h4>开通前置条件</h4>
            <ul class="vc-list">${prereqs}</ul>
            <h4 style="margin-top:14px;">避坑与防呆边界</h4>
            <ul class="vc-list">${pitfalls}</ul>
          </div>
          <div class="vc-detail-block">
            <h4>手把手开通与接入步骤（按顺序做）</h4>
            <div class="vc-steps-list">${steps}</div>
            ${noteSection}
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
              <span class="badge badge-blue">${esc(p.traffic_reality)}</span>
            </div>
            <h2>${esc(p.platform_name)}</h2>
            <div class="vc-muted">${esc(p.fee_summary)} · ${esc(p.settlement_cycle)}</div>
          </div>
          <div class="vc-modal-head-right">
            ${p.official_url ? `<a class="btn" href="${esc(p.official_url)}" target="_blank" rel="noopener">↗ 平台官网</a>` : ""}
            ${p.open_doc_url ? `<a class="btn" href="${esc(p.open_doc_url)}" target="_blank" rel="noopener">📘 官方教程</a>` : ""}
            <button type="button" class="btn" data-vc-close-modal="1">✕ 关闭</button>
          </div>
        </div>
        <div class="vc-modal-tabs">
          <button type="button" class="btn ${modalState.tab === "overview" ? "btn-primary" : ""}" data-vc-modal-tab="overview">📋 开通步骤与引流避坑</button>
          <button type="button" class="btn ${modalState.tab === "videos" ? "btn-primary" : ""}" data-vc-modal-tab="videos">🎬 官方直链与视频教程（${videos.length}）</button>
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

    const noteForm = modalEl.querySelector("#vc-note-form");
    if (noteForm) {
      noteForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(noteForm);
        try {
          await apiCall("/api/virtual-center/platforms/note", {
            platform_key: p.platform_key,
            ops_note: fd.get("ops_note") || "",
          });
          toast("已更新平台统筹批注", "success");
          await reloadData();
          renderPlatformModal();
        } catch (err) {
          toast(err.message || "保存批注失败", "error");
        }
      });
    }

    const vidForm = modalEl.querySelector("#vc-add-vid-form");
    if (vidForm) {
      vidForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(vidForm);
        try {
          await apiCall("/api/virtual-center/platforms/note", {
            platform_key: p.platform_key,
            video: {
              channel: fd.get("channel"),
              title: fd.get("title"),
              raw_url: fd.get("raw_url"),
              scope: fd.get("scope"),
            },
          });
          toast("已收录视频教程", "success");
          await reloadData();
          modalState.videoIdx = Math.max(0, (getVC().platforms.find((x) => x.platform_key === p.platform_key)?.tutorial_videos?.length || 1) - 1);
          renderPlatformModal();
        } catch (err) {
          toast(err.message || "收录失败", "error");
        }
      });
    }
  }

  function openNewRouteModal() {
    closeRouteModal();
    const { esc, toast, apiCall, reloadData } = B();
    const vc = getVC();
    const platOptions = vc.platforms
      .map((p) => `<option value="${esc(p.platform_key)}">${esc(p.platform_name)}</option>`)
      .join("");
    const backupOptions = `<option value="">-- 暂不配备选 --</option>` + platOptions;

    routeModalEl = document.createElement("div");
    routeModalEl.className = "vc-modal-backdrop";
    routeModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 登记公司虚拟账号 / 自建发卡站 / 卡盟统筹项</h2>
            <div class="vc-muted">硬规则防呆：中小卡盟（亿乐/彩虹协议）单仓预存余额或上限超过 ¥500 时，提交自动拦截。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn" data-vc-close-route="1">✕ 关闭</button>
          </div>
        </div>
        <form id="vc-new-route-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>资产角色定位 *</span>
              <select name="asset_role">
                <option value="fulfillment_hub">🟢 自动发货总控（阿奇索 / 91卡券）</option>
                <option value="kameng_pool">🟡 上游卡盟供货池（单仓硬锁 ≤ ¥500）</option>
                <option value="checkout_site">🔵 私域发卡独立站 / 创作收银台</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>登记名称 *</span>
              <input name="route_name" required placeholder="例如：瑞幸咖啡券 · 91卡券备用源" />
            </label>
            <label class="vc-form-block">
              <span>承接虚拟类目 *</span>
              <input name="sku_category" required placeholder="例如：餐饮代金券 / 游戏点卡 / 工具激活码" />
            </label>
            <label class="vc-form-block">
              <span>外部流量入口（谁导流给它）*</span>
              <input name="sales_channels" value="淘宝 · 拼多多 · 闲鱼 · 小红书导流" />
            </label>
            <label class="vc-form-block">
              <span>发卡/建站底座</span>
              <select name="delivery_engine_key">${platOptions}</select>
            </label>
            <label class="vc-form-block">
              <span>统一中间件 / 收款方式</span>
              <input name="warehouse_middleware" value="91卡券仓库" />
            </label>
            <label class="vc-form-block">
              <span>主供货 / 主承接平台</span>
              <select name="upstream_source_key">${platOptions}</select>
            </label>
            <label class="vc-form-block">
              <span>备选热切源（Backup）</span>
              <select name="backup_source_key">${backupOptions}</select>
            </label>
            <label class="vc-form-block">
              <span>当前预存余额（元 · 非卡盟填 0）</span>
              <input type="number" name="prepaid_balance_yuan" value="0" min="0" />
            </label>
            <label class="vc-form-block">
              <span>预存上限红线（元 · 小卡盟 ≤ 500）</span>
              <input type="number" name="prepaid_cap_yuan" value="0" min="0" />
            </label>
          </div>
          <label class="vc-form-block">
            <span>统筹负责人与防跑路/导流备注</span>
            <textarea name="notes" rows="2" placeholder="说明日常清账频率或哪几个前端账号负责给本站点引流..."></textarea>
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn" data-vc-close-route="1">取消</button>
            <button type="submit" class="btn btn-primary">登记并校验统筹项</button>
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
          asset_role: fd.get("asset_role"),
          route_name: fd.get("route_name"),
          sku_category: fd.get("sku_category"),
          sales_channels: fd.get("sales_channels"),
          delivery_engine_key: fd.get("delivery_engine_key"),
          warehouse_middleware: fd.get("warehouse_middleware"),
          upstream_source_key: fd.get("upstream_source_key"),
          backup_source_key: fd.get("backup_source_key"),
          prepaid_balance_yuan: Number(fd.get("prepaid_balance_yuan") || 0),
          prepaid_cap_yuan: Number(fd.get("prepaid_cap_yuan") || 0),
          assigned_staff: "陈晓雯",
          notes: fd.get("notes"),
        });
        toast("已登记并校验虚拟统筹项", "success");
        closeRouteModal();
        await reloadData();
        activeTab = "pipeline";
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "规则校验被拦截", "error");
      }
    });
  }

  function renderVirtualCenterView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const vc = getVC();
    const dim = getViewDim("virtual_center");
    const filtered = filterPlatforms(vc.platforms);

    const ruleRows = (vc.orchestrationRules || [])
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
          searchPlaceholder: "搜国内平台 / 阿奇索 / 91卡券 / 亿乐卡盟 / 异次元 / 爱发电...",
          chips: [
            { value: "ALL", label: "全部平台", count: vc.platforms.length },
            { value: "tier_primary", label: "⭐ 主用：阿奇索体系", count: vc.summary.primary_count || 3, dot: "grn" },
            { value: "tier_aux", label: "🔧 辅助站点", count: vc.summary.auxiliary_count || 9 },
            { value: "kameng_supply", label: "上游卡盟", count: countsByCat.kameng_supply || 0, dot: "amb" },
            { value: "domestic_saas", label: "商业发卡", count: countsByCat.domestic_saas || 0 },
            { value: "open_source", label: "开源自建", count: countsByCat.open_source || 0 },
            { value: "creator_checkout", label: "创作收银", count: countsByCat.creator_checkout || 0 },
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
            <h2>虚拟中心 ${qTip("virtual_center_rules")}</h2>
            <span class="sub">以阿奇索 + 91卡券为主干 · 卡盟/发卡网/自建站/创作平台为辅 · 平台零自然曝光须自带引流</span>
          </div>
          <div class="vi-actions">
            <button type="button" class="btn btn-primary btn-sm" data-vc-new-route="1">+ 登记账号/站点/供货链</button>
          </div>
        </header>

        <details class="oc-strategy-pill">
          <summary>💡 核心架构：<b>阿奇索 + 91卡券为主</b>（承接全司公域店铺自动发货），其余卡盟/商业发卡/自建站/爱发电/面包多均为辅（按需补货或私域承接）；平台 <b>0 自然曝光</b>，中小卡盟单仓死锁 <b>≤ ¥500</b> · 点开看 4 条完整规则 ▸</summary>
          <div class="vc-risk-grid">${ruleRows}</div>
        </details>

        <nav class="vi-subnav">
          <div class="subnav-tabs">
            <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-vc-tab="gallery"><span>1. 阿奇索主控与辅助站</span><em>${vc.summary.platform_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "pipeline" ? "on" : ""}" data-vc-tab="pipeline"><span>2. 账号与链路统筹</span><em>${vc.summary.route_count}</em></button>
            <button type="button" class="sn-tab ${activeTab === "matrix" ? "on" : ""}" data-vc-tab="matrix"><span>3. 实体 vs 虚拟口径对照</span><em>${vc.summary.platform_count}</em></button>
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
            res.active_source === "backup" ? "已切换至备选源（Ready → Switched）" : "已切回主供货源",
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
