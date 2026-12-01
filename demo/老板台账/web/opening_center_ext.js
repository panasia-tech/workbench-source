/* 老板全量台账 · 开店中心（10大电商平台官网实景画廊 · 5步手把手看图开店弹窗 · 闲鱼式副业与小红书出闲置/行家 · 三主体限额） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "mobile" | "matrix" | "tasks"
  let modalEl = null;
  let lightboxEl = null;
  let modalState = {
    platformKey: null,
    mode: "steps", // "steps" | "videos" | "side_hustle" | "quotas"
    deviceMode: "mobile", // "mobile" | "pc"
    stepIdx: 0,
    videoIdx: 0,
    videoFilter: "ALL",
  };

  const VIDEO_CHANNEL_META = {
    bilibili: { label: "Bilibili", short: "B站", cls: "ch-bilibili" },
    youtube: { label: "YouTube", short: "YouTube", cls: "ch-youtube" },
    douyin: { label: "抖音", short: "抖音", cls: "ch-douyin" },
    official_video: { label: "官方教程", short: "官方视频", cls: "ch-official" },
  };

  const OFFICIAL_LINK_KIND = {
    portal: "🏢 官方开店直链",
    official_video: "🎥 官方教学视频页",
    official_guide: "📘 官方文档中心",
  };

  const ENTITY_BADGE = {
    individual: `<span class="badge badge-green">⭐ 我司首选：个体工商户</span>`,
    llc: `<span class="badge badge-amber">🏢 刚需限有限公司</span>`,
  };

  const ENTITY_TYPE_LABELS = {
    personal: "个人身份",
    individual: "个体工商户（首选）",
    llc: "有限公司（企业）",
  };

  const SIDE_HUSTLE_TONE = {
    full: { cls: "is-full", label: "可直接个人出闲置/接单（免执照）", icon: "🌱" },
    partial: { cls: "is-partial", label: "部分支持官方验寄卖/自然人轻店", icon: "🧭" },
    affiliate_only: { cls: "is-aff", label: "仅达人分佣带货（无 C2C 出闲置）", icon: "⚡" },
    none: { cls: "is-none", label: "无个人副业入口（仅限有限公司品牌）", icon: "⛔" },
  };

  function getOC() {
    const oc = (B().state.boot && B().state.boot.opening_center) || {};
    return {
      strategy: oc.entity_tax_strategy || "",
      dailyPacingRule: oc.daily_pacing_rule || "",
      todayStr: oc.today_str || "",
      mobileAntiRiskRules: Array.isArray(oc.mobile_anti_risk_rules) ? oc.mobile_anti_risk_rules : [],
      guides: Array.isArray(oc.guides) ? oc.guides : [],
      tasks: Array.isArray(oc.tasks) ? oc.tasks : [],
      summary: oc.summary || {
        platform_count: 10,
        individual_preferred_count: 9,
        llc_only_count: 1,
        side_hustle_xianyu_like_count: 4,
        side_hustle_affiliate_count: 5,
        mobile_first_count: 9,
        active_tasks_count: 0,
      },
    };
  }

  function filteredGuides(guides) {
    const { getViewDim } = B();
    const dim = getViewDim("opening_center");
    return guides.filter((g) => {
      const sh = g.side_hustle || {};
      if (dim.status === "individual" && g.preferred_entity !== "individual") return false;
      if (dim.status === "llc" && g.preferred_entity !== "llc") return false;
      if (dim.status === "side_hustle_full" && !["full", "partial"].includes(sh.has_feature)) return false;
      if (dim.status === "side_hustle_aff" && sh.has_feature !== "affiliate_only") return false;
      const hay = [
        g.platform_name,
        g.platform_group,
        g.personal_quota,
        g.individual_quota,
        g.llc_quota,
        sh.badge,
        sh.feature_name,
        ...(sh.entry_path || []),
      ].join(" ");
      return !dim.q || hay.toLowerCase().includes(dim.q.trim().toLowerCase());
    });
  }

  function closeLightbox() {
    if (lightboxEl) {
      lightboxEl.remove();
      lightboxEl = null;
    }
  }

  function closeWalkthroughModal() {
    closeLightbox();
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
    modalState.platformKey = null;
  }

  function hotspotPinHtml(h, large) {
    const { esc } = B();
    const x = Number(h.x ?? 50);
    const y = Number(h.y ?? 50);
    const alignRight = x > 64;
    const alignTop = y > 76;
    return `
      <div class="oc-hotspot ${alignRight ? "lbl-left" : "lbl-right"} ${alignTop ? "lbl-above" : "lbl-below"} ${large ? "is-lg" : ""}"
           style="left:${x}%;top:${y}%;">
        <span class="oc-hs-ring"></span>
        <span class="oc-hs-dot"></span>
        <span class="oc-hs-lbl">${esc(h.label || "点击此处")}</span>
      </div>
    `;
  }

  function openImageLightbox(imgSrc, caption, hotspots) {
    const { esc } = B();
    closeLightbox();
    lightboxEl = document.createElement("div");
    lightboxEl.id = "oc-zoom-lightbox";
    lightboxEl.className = "oc-lightbox-backdrop";
    lightboxEl.innerHTML = `
      <div class="oc-lightbox-box">
        <div class="oc-lightbox-head">
          <strong>🔍 ${esc(caption || "官网实景大图")}</strong>
          <button type="button" class="btn btn-outline btn-xs" id="oc-lb-close">关闭 ✕</button>
        </div>
        <div class="oc-lightbox-stage">
          <img src="${esc(imgSrc)}" alt="${esc(caption)}" />
          ${(hotspots || []).map((h) => hotspotPinHtml(h, true)).join("")}
        </div>
      </div>
    `;
    document.body.appendChild(lightboxEl);
    lightboxEl.addEventListener("click", (e) => {
      if (e.target === lightboxEl || e.target.closest("#oc-lb-close")) closeLightbox();
    });
  }

  function openLaunchTaskDrawer(defaultPlatformKey = "wechat_shop") {
    const { esc, state, apiCall, toast, reloadData, openDrawer, closeDrawer } = B();
    const oc = getOC();
    const lps = state.boot.legal_persons || [];
    const ents = state.boot.business_entities || [];
    const phones = (state.boot.physical_devices || []).filter((d) => d.device_kind !== "adspower_pc_host");
    const todayVal = oc.todayStr || new Date().toISOString().slice(0, 10);
    const staffRoster = (state.boot.meta && state.boot.meta.staff_roster) || ["陈晓雯", "赵宇", "林婷", "李航"];
    const curGuide = oc.guides.find((x) => x.platform_key === defaultPlatformKey) || oc.guides[0] || {};
    const defEntityType = curGuide.preferred_entity === "llc" ? "llc" : "individual";

    const html = `
      <div id="oc-launch-err" class="form-error-box hidden"></div>
      <div class="panel-card" style="background:rgba(16,185,129,0.06);border-color:rgba(16,185,129,0.28);margin-bottom:14px;">
        <div class="panel-body" style="font-size:12.5px;line-height:1.6;">
          <strong>🛡️ 节奏与主体红线：</strong>单平台每天限注册 <b>1 号</b>（无论个体工商户 / 个人 / 有限公司），1 台手机跨 10 平台每日可稳开 <b>10 店</b>；首选<strong>个体工商户</strong>，仅<strong>天猫</strong>强限有限公司。
        </div>
      </div>
      <form id="oc-launch-form" class="form-grid">
        <div class="form-field span-2">
          <label>选择开店平台 *</label>
          <select name="platform_key" id="oc-f-plat" class="select-control">
            ${oc.guides.map((g) => `<option value="${esc(g.platform_key)}" ${g.platform_key === curGuide.platform_key ? "selected" : ""}>${esc(g.platform_name)} · 个体:${esc(g.individual_max_num)}店 / 公司:${esc(g.llc_max_num)}店</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>入驻主体类型 *</label>
          <select name="entity_type" id="oc-f-etype" class="select-control">
            <option value="individual" ${defEntityType === "individual" ? "selected" : ""}>个体工商户（我司首选 · 享税收优惠）</option>
            <option value="llc" ${defEntityType === "llc" ? "selected" : ""}>有限公司（企业执照 · 天猫等刚需启用）</option>
            <option value="personal">个人身份（仅部分平台可开 · 有限流/亮照限制）</option>
          </select>
        </div>
        <div class="form-field">
          <label>执行注册手机 *</label>
          <select name="phone_device_id" class="select-control">
            ${phones.map((ph) => `<option value="${esc(ph.id)}">${esc(ph.device_code || ph.id)} · ${esc(String(ph.brand_model || "").split("(")[0].trim())}</option>`).join("")}
            <option value="">-- 暂未绑定物理手机 --</option>
          </select>
        </div>
        <div class="form-field">
          <label>计划注册日期 *</label>
          <input name="reg_date" type="date" class="input-control" value="${esc(todayVal)}" required />
        </div>
        <div class="form-field">
          <label>签约委托客户</label>
          <select name="legal_person_id" class="select-control">
            ${lps.map((lp) => `<option value="${esc(lp.id)}">${esc(lp.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>关联营业执照主体</label>
          <select name="business_entity_id" class="select-control">
            <option value="">-- 暂不指定具体执照 --</option>
            ${ents.map((en) => `<option value="${esc(en.id)}">${esc(en.entity_name)} (${esc(en.entity_type)})</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>指派开店员工</label>
          <select name="assigned_staff" class="select-control">
            ${staffRoster.map((st) => `<option value="${esc(st)}">${esc(st)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field span-2">
          <label>拟开店铺名称 *</label>
          <input name="store_name" type="text" class="input-control" placeholder="例：青川优选微信小店2店 / 山屿数码京小店1店" required />
        </div>
        <div class="form-field span-2">
          <label>补充说明（选填）</label>
          <input name="notes" type="text" class="input-control" placeholder="例：先备实名活跃微信号与 1:1 独占家宽窗口" />
        </div>
      </form>
    `;
    const footer = `
      <button type="button" class="btn btn-outline" id="oc-launch-cancel">取消</button>
      <button type="button" class="btn btn-primary" id="oc-launch-submit">⚡ 确认发起 5 步开店</button>
    `;
    openDrawer("发起多平台开店", "选择平台与入驻主体（默认个体工商户）", html, footer);

    const platSel = document.getElementById("oc-f-plat");
    const etypeSel = document.getElementById("oc-f-etype");
    if (platSel && etypeSel) {
      platSel.onchange = () => {
        const g = oc.guides.find((x) => x.platform_key === platSel.value);
        if (g) etypeSel.value = g.preferred_entity === "llc" ? "llc" : "individual";
      };
    }
    document.getElementById("oc-launch-cancel").onclick = closeDrawer;
    document.getElementById("oc-launch-submit").onclick = async () => {
      const formEl = document.getElementById("oc-launch-form");
      const errEl = document.getElementById("oc-launch-err");
      errEl.classList.add("hidden");
      const fd = new FormData(formEl);
      const payload = Object.fromEntries(fd.entries());
      try {
        await apiCall("/api/opening-center/tasks", "POST", payload);
        toast("已发起 5 步开店任务", "success");
        closeDrawer();
        activeTab = "tasks";
        await reloadData();
      } catch (e) {
        errEl.textContent = "⛔ " + e.message;
        errEl.classList.remove("hidden");
      }
    };
  }

  function getActiveStepsList(g, deviceMode) {
    const mg = g && g.mobile_guide;
    if (deviceMode === "mobile" && mg && Array.isArray(mg.steps) && mg.steps.length) {
      return mg.steps;
    }
    return Array.isArray(g && g.visual_steps) ? g.visual_steps : [];
  }

  function renderPhoneMockup(g, cur, safeIdx, totalSteps) {
    const { esc } = B();
    const mg = g.mobile_guide || {};
    const ps = cur.phone_screen || {};
    const items = Array.isArray(ps.items) ? ps.items : [];
    const tabs = Array.isArray(ps.bottom_tabs) && ps.bottom_tabs.length ? ps.bottom_tabs : ["首页", "工具/入驻", "消息", "我的"];
    const activeTabIdx = Number(ps.active_tab || 0);
    const hasNext = safeIdx < totalSteps - 1;

    return `
      <div class="oc-phone-stage-wrap">
        <div class="oc-phone-frame">
          <div class="oc-phone-notch">
            <span class="oc-phone-speaker"></span>
            <span class="oc-phone-cam"></span>
          </div>
          <div class="oc-phone-status">
            <span>09:26</span>
            <span class="oc-phone-signal">5G 独立流量 · 关Wi-Fi</span>
          </div>
          <div class="oc-phone-appbar">
            <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" class="oc-phone-logo" />
            <div class="oc-phone-app-ttl">
              <strong>${esc(ps.app_bar || mg.app_name || g.platform_name)}</strong>
              <span>${esc(ps.status_badge || "真机防风控")}</span>
            </div>
            <span class="oc-phone-step-tag">${safeIdx + 1}/${totalSteps || 4}</span>
          </div>
          <div class="oc-phone-screen">
            <div class="oc-phone-screen-hd">
              <div class="oc-phone-screen-title">${esc(ps.screen_title || cur.short_title || "")}</div>
              ${ps.subtitle ? `<div class="oc-phone-screen-sub">${esc(ps.subtitle)}</div>` : ""}
            </div>
            <div class="oc-phone-items">
              ${items.map((it) => `
                <div class="oc-phone-item ${it.is_target ? "is-target" : ""}" ${it.is_target && hasNext ? `data-wt-phone-next="1" title="点击高亮项进入下一步"` : ""}>
                  <span class="oc-phone-it-ico">${esc(it.icon || "📱")}</span>
                  <div class="oc-phone-it-txt">
                    <strong>${esc(it.title || "")}</strong>
                    ${it.sub ? `<span>${esc(it.sub)}</span>` : ""}
                  </div>
                  ${it.is_target
                    ? `<span class="oc-phone-tap-pill">👆 ${esc(it.tap_label || "点这里")}</span>`
                    : (it.badge ? `<span class="oc-phone-it-badge">${esc(it.badge)}</span>` : `<span class="oc-phone-it-arr">›</span>`)}
                </div>
              `).join("")}
            </div>
          </div>
          <div class="oc-phone-dock">
            ${tabs.map((tb, i) => `
              <span class="oc-phone-dock-item ${i === activeTabIdx ? "is-on" : ""}">${esc(tb)}</span>
            `).join("")}
          </div>
        </div>

        <div class="oc-phone-side-note">
          <div class="oc-phone-note-card">
            <div class="oc-wt-box-lbl">📱 用哪个官方 App</div>
            <div class="oc-phone-note-val"><strong>${esc(mg.app_name || g.platform_name)}</strong></div>
            <div class="cell-sub">${esc(mg.app_store_hint || "")}</div>
          </div>
          <div class="oc-phone-note-card is-signal">
            <div class="oc-wt-box-lbl">📡 防风控网络与设备要求</div>
            <div class="oc-phone-note-val">${esc(mg.network_rule || "全程关 Wi-Fi 用 4G/5G 流量，1 机 1 卡 1 店")}</div>
          </div>
          <div class="oc-phone-note-card is-compare">
            <div class="oc-wt-box-lbl">🆚 为什么别在电脑注册</div>
            <div class="oc-phone-note-val">${esc(mg.risk_comparison || "")}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderWalkthroughStepsBody(g, stepIdx, deviceMode = "mobile") {
    const { esc } = B();
    const oc = getOC();
    const mg = g.mobile_guide || {};
    const hasMobile = Array.isArray(mg.steps) && mg.steps.length > 0;
    const activeDevice = (deviceMode === "mobile" && hasMobile) ? "mobile" : "pc";
    const steps = getActiveStepsList(g, activeDevice);
    const safeIdx = Math.max(0, Math.min(stepIdx, Math.max(0, steps.length - 1)));
    const cur = steps[safeIdx] || {};
    const isPcPlusMobile = mg.recommended_device === "pc_plus_mobile";

    const switchBarHtml = `
      <div class="oc-device-switch-bar">
        <div class="oc-device-switch-btns">
          <button type="button" class="oc-dev-btn ${activeDevice === "mobile" ? "on" : ""}" data-wt-device="mobile" ${hasMobile ? "" : "disabled"}>
            📱 手机真机版（${isPcPlusMobile ? "辅助领牌/扫脸" : "低风控首选"}）
          </button>
          <button type="button" class="oc-dev-btn ${activeDevice === "pc" ? "on" : ""}" data-wt-device="pc">
            💻 电脑网页版（${isPcPlusMobile ? "主入口传长资料" : "过审后再上电脑"}）
          </button>
        </div>
        <span class="oc-device-risk-hint">
          ${activeDevice === "mobile"
            ? "🛡️ 手机 5G 真机开店：关 Wi-Fi · 禁模拟器 · 现拍执照"
            : "🖥️ 电脑网页对照：适合核对后台类目或过审后在 1 家宽窗口运营"}
        </span>
      </div>
    `;

    if (activeDevice === "mobile") {
      return `
        ${switchBarHtml}

        <div class="oc-wt-stepper">
          ${steps.map((st, idx) => `
            <button type="button" class="oc-wt-step-pill ${idx === safeIdx ? "is-active" : idx < safeIdx ? "is-done" : ""}" data-wt-step="${idx}">
              <span class="oc-wt-snum">${idx + 1}</span>
              <span class="oc-wt-sttl">${esc(st.short_title || `步骤${idx + 1}`)}</span>
            </button>
          `).join("")}
        </div>

        <div class="oc-wt-stage is-mobile-stage">
          <div class="oc-wt-canvas-col">
            ${renderPhoneMockup(g, cur, safeIdx, steps.length)}
            <div class="oc-uipath-strip">
              <span class="oc-uipath-lbl">手机点击路径</span>
              ${(cur.ui_path || []).map((seg, i) => `
                ${i > 0 ? `<span class="oc-uipath-arr">→</span>` : ""}
                <span class="oc-uipath-chip">${esc(seg)}</span>
              `).join("")}
            </div>
          </div>

          <aside class="oc-wt-action-col">
            <div class="oc-wt-action-head">
              <span class="badge badge-green">📱 手机第 ${safeIdx + 1} / ${steps.length || 4} 步</span>
              <h3>${esc(cur.short_title || "")}</h3>
            </div>

            <div class="oc-wt-click-box">
              <div class="oc-wt-box-lbl">👆 手机点哪里</div>
              <div class="oc-wt-click-txt">${esc(cur.tap_target || "")}</div>
            </div>

            <div class="oc-wt-do-box">
              <div class="oc-wt-box-lbl">✅ 顺手做这几件</div>
              <ul class="oc-wt-do-list">
                ${(cur.do_now || []).map((d) => `<li>${esc(d)}</li>`).join("")}
              </ul>
            </div>

            <div class="oc-wt-pitfall-box">
              <strong>⚠️ 防风控避坑：</strong>${esc(cur.pitfall || "")}
            </div>

            <div class="oc-wt-nav-foot">
              <button type="button" class="btn btn-outline btn-sm" id="oc-wt-prev" ${safeIdx === 0 ? "disabled" : ""}>← 上一步</button>
              <button type="button" class="btn btn-outline btn-sm" data-wt-mode="videos">🎬 看视频与官方直链</button>
              ${safeIdx < steps.length - 1
                ? `<button type="button" class="btn btn-primary btn-sm" id="oc-wt-next">下一步（${safeIdx + 2}/${steps.length}）→</button>`
                : `<button type="button" class="btn btn-primary btn-sm" id="oc-wt-done-launch">⚡ 手机过审后发起台账</button>`}
            </div>
          </aside>
        </div>

        <details class="oc-prereq-fold">
          <summary>🛡️ 手机真机防风控 5 条铁律（全程关 Wi-Fi · 一机一卡 · 禁模拟器）· 展开看明细 ▸</summary>
          <ol class="oc-num-list" style="margin-top:10px;">
            ${oc.mobileAntiRiskRules.map((r) => `<li><strong>${esc(r.title)}：</strong>${esc(r.detail)}</li>`).join("")}
          </ol>
        </details>

        <details class="oc-prereq-fold">
          <summary>🧰 开店前顺手查一下前置准备（共 ${g.prereqs.length} 项）· 展开看明细 ▸</summary>
          <ol class="oc-num-list" style="margin-top:10px;">
            ${g.prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}
          </ol>
        </details>
      `;
    }

    const imgSrc = cur.screenshot || g.hero_image || "/assets/opening_portals/wechat_shop_1.webp";
    const isDirectWeb = cur.screenshot_kind !== "official_plus_path";
    const displayUrl = (cur.portal_url || g.official_portal_url || "").replace(/^https?:\/\//, "").replace(/\/$/, "");

    return `
      ${switchBarHtml}

      <div class="oc-wt-stepper">
        ${steps.map((st, idx) => `
          <button type="button" class="oc-wt-step-pill ${idx === safeIdx ? "is-active" : idx < safeIdx ? "is-done" : ""}" data-wt-step="${idx}">
            <span class="oc-wt-snum">${idx + 1}</span>
            <span class="oc-wt-sttl">${esc(st.short_title || `步骤${idx + 1}`)}</span>
          </button>
        `).join("")}
      </div>

      <div class="oc-wt-stage">
        <div class="oc-wt-canvas-col">
          <div class="oc-browser-frame">
            <div class="oc-browser-bar">
              <span class="oc-browser-dots"><i></i><i></i><i></i></span>
              <span class="oc-browser-url mono">${esc(displayUrl)}</span>
              <span class="badge ${isDirectWeb ? "badge-green" : "badge-blue"}">${isDirectWeb ? "官网实景截图" : "官网 + 后台路径"}</span>
              <button type="button" class="btn btn-outline btn-xs" id="oc-wt-zoom-btn">🔍 放大看图</button>
            </div>
            <div class="oc-shot-wrap" id="oc-wt-shot-trigger" title="点击放大看全图">
              <img src="${esc(imgSrc)}" alt="${esc(g.platform_name)} 第${safeIdx + 1}步" class="oc-shot-img" />
              ${(cur.hotspots || []).map((h) => hotspotPinHtml(h, false)).join("")}
            </div>
          </div>

          <div class="oc-uipath-strip">
            <span class="oc-uipath-lbl">点击路径</span>
            ${(cur.ui_path || []).map((seg, i) => `
              ${i > 0 ? `<span class="oc-uipath-arr">→</span>` : ""}
              <span class="oc-uipath-chip">${esc(seg)}</span>
            `).join("")}
          </div>
        </div>

        <aside class="oc-wt-action-col">
          <div class="oc-wt-action-head">
            <span class="badge badge-blue">💻 电脑第 ${safeIdx + 1} / ${steps.length || 5} 步</span>
            <h3>${esc(cur.short_title || "")}</h3>
          </div>

          <div class="oc-wt-click-box">
            <div class="oc-wt-box-lbl">👉 点哪里</div>
            <div class="oc-wt-click-txt">${esc(cur.click_target || "")}</div>
          </div>

          <div class="oc-wt-do-box">
            <div class="oc-wt-box-lbl">✅ 顺手做这几件</div>
            <ul class="oc-wt-do-list">
              ${(cur.do_now || []).map((d) => `<li>${esc(d)}</li>`).join("")}
            </ul>
          </div>

          <div class="oc-wt-pitfall-box">
            <strong>⚠️ 避坑：</strong>${esc(cur.pitfall || "")}
          </div>

          <div class="oc-wt-nav-foot">
            <button type="button" class="btn btn-outline btn-sm" id="oc-wt-prev" ${safeIdx === 0 ? "disabled" : ""}>← 上一步</button>
            <button type="button" class="btn btn-outline btn-sm" data-wt-mode="videos">🎬 看视频与官方直链</button>
            ${safeIdx < steps.length - 1
              ? `<button type="button" class="btn btn-primary btn-sm" id="oc-wt-next">下一步（${safeIdx + 2}/${steps.length}）→</button>`
              : `<button type="button" class="btn btn-primary btn-sm" id="oc-wt-done-launch">⚡ 照图发起开店</button>`}
          </div>
        </aside>
      </div>

      <details class="oc-prereq-fold">
        <summary>🧰 开店前顺手查一下前置准备（共 ${g.prereqs.length} 项）· 展开看明细 ▸</summary>
        <ol class="oc-num-list" style="margin-top:10px;">
          ${g.prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}
        </ol>
      </details>
    `;
  }

  function renderWalkthroughSideHustleBody(g) {
    const { esc } = B();
    const sh = g.side_hustle || {};
    const tone = SIDE_HUSTLE_TONE[sh.has_feature] || SIDE_HUSTLE_TONE.none;
    const tracks = Array.isArray(sh.tracks) ? sh.tracks : [];
    const fallbackSteps = Array.isArray(sh.entry_path) ? sh.entry_path : [];

    return `
      <div class="oc-sh-verdict ${tone.cls}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;font-weight:700;opacity:0.85;">像闲鱼那样的个人副业 / 轻售卖口径</div>
            <strong style="font-size:17px;">${tone.icon} ${esc(sh.feature_name || g.platform_name)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="badge ${sh.license_needed ? "badge-red" : "badge-green"}">${sh.license_needed ? "须营业执照" : "免营业执照可做"}</span>
            <span class="badge badge-gray">${esc(tone.label)}</span>
          </div>
        </div>
      </div>

      <div class="oc-sh-tracks ${tracks.length >= 2 ? "cols-2" : "cols-1"}">
        ${(tracks.length ? tracks : [{ title: sh.feature_name || "入口路径", tag: sh.badge || "", fee_note: sh.threshold || "", steps: fallbackSteps }]).map((tr) => `
          <article class="oc-sh-track-card">
            <div class="oc-sh-track-head">
              <strong>${esc(tr.title)}</strong>
              ${tr.tag ? `<span class="badge badge-blue">${esc(tr.tag)}</span>` : ""}
            </div>
            ${tr.fee_note ? `<div class="oc-sh-fee">${esc(tr.fee_note)}</div>` : ""}
            <div class="oc-sh-steps">
              ${(tr.steps || []).map((st, idx) => `
                <div class="oc-sh-step-row">
                  <span class="oc-sh-num">${idx + 1}</span>
                  <span>${esc(st)}</span>
                </div>
              `).join("")}
            </div>
          </article>
        `).join("")}
      </div>

      <div class="oc-sh-bottom-grid">
        <div class="oc-sh-info-box">
          <div class="oc-wt-box-lbl">📌 门槛与注意边界</div>
          <p>${esc(sh.threshold || "-")}</p>
        </div>
        <div class="oc-sh-info-box is-pref">
          <div class="oc-wt-box-lbl">🏛 何时切回「个体工商户正式店」</div>
          <p>${esc(sh.vs_formal_shop || g.entity_strategy_note || "-")}</p>
        </div>
      </div>
    `;
  }

  function renderWalkthroughQuotasBody(g, canEdit) {
    const { esc } = B();
    return `
      <div class="oc-quota-3grid">
        <div class="oc-q-box">
          <div class="oc-q-lbl">个人身份（无执照）</div>
          <div class="oc-q-num">${g.personal_max_num} 家</div>
          <div class="oc-q-desc">${esc(g.personal_quota)}</div>
        </div>
        <div class="oc-q-box is-pref">
          <div class="oc-q-lbl">个体工商户 ★ 我司主力</div>
          <div class="oc-q-num">${g.individual_max_num} 家</div>
          <div class="oc-q-desc">${esc(g.individual_quota)}</div>
        </div>
        <div class="oc-q-box">
          <div class="oc-q-lbl">有限公司（企业执照）</div>
          <div class="oc-q-num">${g.llc_max_num} 家</div>
          <div class="oc-q-desc">${esc(g.llc_quota)}</div>
        </div>
      </div>

      <details class="oc-prereq-fold" open>
        <summary>⚠️ 近年口径变化（以前 vs 现在）与税优原因</summary>
        <div style="margin-top:10px;font-size:13px;line-height:1.65;">
          <div><strong>最新警示：</strong>${esc(g.rule_change_alert)}</div>
          <div style="margin-top:6px;color:var(--ink-secondary);"><strong>以前 → 现在：</strong>${esc(g.rule_before_vs_now)}</div>
          <div style="margin-top:6px;color:var(--ink-secondary);"><strong>我司主体理由：</strong>${esc(g.entity_strategy_note)}</div>
        </div>
      </details>

      <details class="oc-prereq-fold">
        <summary>🔎 多口径交叉复核来源（${g.sources.length} 渠道）· 点击展开 ▸</summary>
        <div class="oc-src-grid" style="margin-top:10px;">
          ${g.sources.map((src) => `
            <div class="oc-src-item">
              <div class="oc-src-title">${esc(src.source)}</div>
              <div class="oc-src-txt">${esc(src.summary)}</div>
            </div>
          `).join("")}
        </div>
      </details>

      ${canEdit ? `
      <details class="oc-prereq-fold">
        <summary>✏️ 主管/老板更新本平台限额与最新口径复核 ▸</summary>
        <div class="form-grid" style="margin-top:12px;">
          <div class="form-field span-2">
            <label>个体工商户可开数量说明</label>
            <input id="oc-edit-ind" type="text" class="input-control" value="${esc(g.individual_quota)}" />
          </div>
          <div class="form-field span-2">
            <label>有限公司可开数量说明</label>
            <input id="oc-edit-llc" type="text" class="input-control" value="${esc(g.llc_quota)}" />
          </div>
          <div class="form-field span-2">
            <label>最新口径变化警示</label>
            <input id="oc-edit-alert" type="text" class="input-control" value="${esc(g.rule_change_alert)}" />
          </div>
          <div class="form-field">
            <label>复核日期</label>
            <input id="oc-edit-date" type="date" class="input-control" value="${esc(g.last_verified_at)}" />
          </div>
          <div class="form-field" style="display:flex;align-items:flex-end;">
            <button type="button" class="btn btn-primary btn-sm" id="oc-edit-save">保存最新口径</button>
          </div>
        </div>
      </details>` : ""}
    `;
  }

  function renderWalkthroughVideosBody(g, videoIdx, canEdit) {
    const { esc } = B();
    const links = Array.isArray(g.official_links) ? g.official_links : [];
    const allVideos = Array.isArray(g.tutorial_videos) ? g.tutorial_videos : [];
    const filterKey = modalState.videoFilter || "ALL";
    const filtered = filterKey === "ALL" ? allVideos : allVideos.filter((v) => v.channel === filterKey);
    const list = filtered.length ? filtered : allVideos;
    const safeIdx = Math.max(0, Math.min(videoIdx, Math.max(0, list.length - 1)));
    const cur = list[safeIdx] || null;
    const chMeta = cur ? (VIDEO_CHANNEL_META[cur.channel] || { label: cur.channel, short: cur.channel, cls: "ch-official" }) : null;
    const isUnreviewed = cur && cur.review_status !== "official";
    const statusText = !cur ? "-" : cur.review_status === "official" ? "官方直链" : cur.review_status === "reviewed" ? "已人工复核" : "此内容未经过审查";

    return `
      <div class="oc-official-strip">
        <span class="oc-official-hdr">🏢 官方开店 & 学习中心直链</span>
        <div class="oc-official-pills">
          ${links.map((lk) => `
            <a class="oc-official-pill" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer" title="${esc(lk.scope || lk.url)}">
              <span>${esc(OFFICIAL_LINK_KIND[lk.kind] || "🌐 官方直链")}：${esc(lk.label)}</span>
              <em>↗</em>
            </a>
          `).join("")}
        </div>
      </div>

      ${cur ? `
      <div class="oc-vid-stage-grid">
        <div class="oc-vid-player-col">
          ${isUnreviewed ? `
            <div class="oc-unreviewed-banner">
              ⚠️ <strong>此内容未经过审查</strong> · 第三方公开教程仅作界面参考，开店主体与限额请严格按我司「个体工商户首选」与台账口径执行
            </div>
          ` : ""}

          ${cur.embed_url ? `
            <div class="oc-video-player-box">
              <iframe class="oc-video-iframe"
                      src="${esc(cur.embed_url)}"
                      title="${esc(cur.title)}"
                      referrerpolicy="no-referrer"
                      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                      allow="fullscreen; picture-in-picture"
                      allowfullscreen></iframe>
              ${isUnreviewed ? `<span class="oc-video-watermark">此内容未经过审查</span>` : ""}
            </div>
          ` : `
            <div class="oc-video-ext-card">
              <img src="${esc(g.hero_image || g.logo_file)}" alt="${esc(cur.title)}" class="oc-video-ext-bg" />
              <div class="oc-video-ext-mask">
                ${isUnreviewed ? `<span class="badge badge-red">⚠️ 此内容未经过审查</span>` : ""}
                <strong style="font-size:17px;color:#ffffff;text-align:center;max-width:520px;">${esc(cur.title)}</strong>
                <div style="font-size:12.5px;color:#e2e8f0;text-align:center;">
                  即将跳出至第三方播放器（${esc(chMeta.label)}）观看，跳出后页面不受本台账控制，<strong>此内容未经过审查</strong>
                </div>
                <a class="btn btn-primary btn-sm" href="${esc(cur.raw_url)}" target="_blank" rel="noopener noreferrer">
                  ▶ 前往${esc(chMeta.label)}观看教学视频 ↗
                </a>
              </div>
            </div>
          `}

          <div class="oc-vid-meta-strip">
            <div><span class="oc-vid-mk">原始链接：</span>
              <a href="${esc(cur.raw_url)}" target="_blank" rel="noopener noreferrer">
                ${esc(cur.raw_url)} ${isUnreviewed ? "（⚠️ 跳出第三方 · 此内容未经过审查）" : "↗"}
              </a>
            </div>
            <div class="oc-vid-meta-tags">
              <span><strong>适用范围：</strong>${esc(cur.scope || "-")}</span>
              <span><strong>审查状态：</strong><em class="${isUnreviewed ? "oc-warn-txt" : ""}">${esc(statusText)}</em></span>
              <span><strong>核验记录：</strong>${esc(cur.verify_record || "-")}</span>
            </div>
          </div>
        </div>

        <aside class="oc-vid-playlist-col">
          <div class="oc-vid-filter-row">
            ${[
              ["ALL", "全部", allVideos.length],
              ["bilibili", "B站", allVideos.filter((v) => v.channel === "bilibili").length],
              ["youtube", "YouTube", allVideos.filter((v) => v.channel === "youtube").length],
              ["douyin", "抖音", allVideos.filter((v) => v.channel === "douyin").length],
            ].map(([k, lbl, cnt]) => `
              <button type="button" class="oc-vf-chip ${filterKey === k ? "on" : ""}" data-vid-filter="${esc(k)}">
                ${esc(lbl)} (${cnt})
              </button>
            `).join("")}
          </div>

          <div class="oc-vid-playlist">
            ${list.map((v, idx) => {
              const vm = VIDEO_CHANNEL_META[v.channel] || { short: v.channel, cls: "ch-official" };
              const unrev = v.review_status !== "official";
              return `
                <button type="button" class="oc-vid-item ${idx === safeIdx ? "is-active" : ""}" data-vid-idx="${idx}">
                  <div class="oc-vid-item-top">
                    <span class="oc-ch-tag ${vm.cls}">${esc(vm.short)}</span>
                    <span class="cell-sub">${esc(v.duration || "-")}</span>
                    ${unrev ? `<span class="badge badge-amber">此内容未经过审查</span>` : `<span class="badge badge-green">官方</span>`}
                  </div>
                  <div class="oc-vid-item-title">${esc(v.title)}</div>
                  <div class="cell-sub">${esc(v.author || "")} · ${esc(v.scope || "")}</div>
                </button>
              `;
            }).join("")}
          </div>
        </aside>
      </div>` : `<div class="panel-card"><div class="panel-body">暂未收录第三方视频，请先点击上方官方直链。</div></div>`}

      ${canEdit ? `
      <details class="oc-prereq-fold">
        <summary>➕ 主管/老板收录新的 B站 / YouTube / 抖音 视频或官方直链 ▸</summary>
        <div class="form-grid" style="margin-top:12px;">
          <div class="form-field">
            <label>收录类型</label>
            <select id="oc-res-kind" class="select-control">
              <option value="video">教学视频（自动识别B站/YouTube内嵌）</option>
              <option value="official_link">官方直链（官网/成长中心/学堂）</option>
            </select>
          </div>
          <div class="form-field">
            <label>来源平台</label>
            <select id="oc-res-ch" class="select-control">
              <option value="bilibili">Bilibili（B站）</option>
              <option value="youtube">YouTube</option>
              <option value="douyin">抖音</option>
              <option value="official_video">平台官方教程页</option>
              <option value="portal">官网入驻直链</option>
            </select>
          </div>
          <div class="form-field span-2">
            <label>标题名称 *</label>
            <input id="oc-res-title" type="text" class="input-control" placeholder="例：2026微信小店个体户实操视频" />
          </div>
          <div class="form-field span-2">
            <label>视频或官方页面 URL（必须以 https:// 开头）*</label>
            <input id="oc-res-url" type="url" class="input-control" placeholder="https://www.bilibili.com/video/BV..." />
          </div>
          <div class="form-field">
            <label>适用范围说明</label>
            <input id="oc-res-scope" type="text" class="input-control" placeholder="个体工商户入驻与上架实操" />
          </div>
          <div class="form-field" style="display:flex;align-items:flex-end;">
            <button type="button" class="btn btn-primary btn-sm" id="oc-res-add-btn">保存并收录（自动标未审查）</button>
          </div>
        </div>
      </details>` : ""}
    `;
  }

  function renderWalkthroughModalContent() {
    if (!modalEl) return;
    const { esc, state, apiCall, toast, reloadData } = B();
    const oc = getOC();
    const g = oc.guides.find((x) => x.platform_key === modalState.platformKey);
    if (!g) {
      closeWalkthroughModal();
      return;
    }
    const canEdit = state.viewerRole === "boss" || (state.viewerRole === "supervisor" && ["", "周安"].includes(state.viewerStaff));

    let bodyHtml = "";
    if (modalState.mode === "videos") {
      bodyHtml = renderWalkthroughVideosBody(g, modalState.videoIdx, canEdit);
    } else if (modalState.mode === "side_hustle") {
      bodyHtml = renderWalkthroughSideHustleBody(g);
    } else if (modalState.mode === "quotas") {
      bodyHtml = renderWalkthroughQuotasBody(g, canEdit);
    } else {
      bodyHtml = renderWalkthroughStepsBody(g, modalState.stepIdx, modalState.deviceMode);
    }

    modalEl.innerHTML = `
      <div class="oc-wt-dialog" role="dialog" aria-modal="true" aria-label="${esc(g.platform_name)} 看图开店指导">
        <header class="oc-wt-head">
          <div class="oc-wt-head-left">
            <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" class="oc-plat-logo" />
            <div>
              <div style="display:flex;align-items:center;gap:8px;">
                <strong style="font-size:17px;">${esc(g.platform_name)}</strong>
                ${ENTITY_BADGE[g.preferred_entity] || ""}
              </div>
              <div class="cell-sub">${esc(g.platform_group)} · 多口径复核 ${esc(g.last_verified_at)}</div>
            </div>
          </div>

          <div class="oc-wt-tabs">
            <button type="button" class="oc-wt-tab ${modalState.mode === "steps" ? "on" : ""}" data-wt-mode="steps">📸 看图开店</button>
            <button type="button" class="oc-wt-tab ${modalState.mode === "videos" ? "on" : ""}" data-wt-mode="videos">🎬 视频与官方直链 (${(g.tutorial_videos || []).length})</button>
            <button type="button" class="oc-wt-tab ${modalState.mode === "side_hustle" ? "on" : ""}" data-wt-mode="side_hustle">🌱 副业与轻交易</button>
            <button type="button" class="oc-wt-tab ${modalState.mode === "quotas" ? "on" : ""}" data-wt-mode="quotas">📊 限额与口径</button>
          </div>

          <div class="oc-wt-head-right">
            ${g.official_portal_url ? `<a class="btn btn-outline btn-xs" href="${esc(g.official_portal_url)}" target="_blank" rel="noopener noreferrer">🌐 官网 ↗</a>` : ""}
            <button type="button" class="btn btn-primary btn-xs" id="oc-wt-launch-btn">⚡ 发起开店</button>
            <button type="button" class="oc-wt-close" id="oc-wt-close-btn" title="关闭 (Esc)">✕</button>
          </div>
        </header>

        <div class="oc-wt-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    modalEl.querySelector("#oc-wt-close-btn").onclick = closeWalkthroughModal;
    modalEl.querySelector("#oc-wt-launch-btn").onclick = () => {
      const pk = g.platform_key;
      closeWalkthroughModal();
      openLaunchTaskDrawer(pk);
    };

    modalEl.querySelectorAll("[data-wt-mode]").forEach((btn) => {
      btn.onclick = () => {
        modalState.mode = btn.dataset.wtMode || "steps";
        renderWalkthroughModalContent();
      };
    });

    modalEl.querySelectorAll("[data-vid-filter]").forEach((btn) => {
      btn.onclick = () => {
        modalState.videoFilter = btn.dataset.vidFilter || "ALL";
        modalState.videoIdx = 0;
        renderWalkthroughModalContent();
      };
    });

    modalEl.querySelectorAll("[data-vid-idx]").forEach((btn) => {
      btn.onclick = () => {
        modalState.videoIdx = Number(btn.dataset.vidIdx || 0);
        renderWalkthroughModalContent();
      };
    });

    const addResBtn = modalEl.querySelector("#oc-res-add-btn");
    if (addResBtn) {
      addResBtn.onclick = async () => {
        try {
          await apiCall("/api/opening-center/resources/add", "POST", {
            platform_key: g.platform_key,
            resource_kind: document.getElementById("oc-res-kind").value,
            channel: document.getElementById("oc-res-ch").value,
            title: document.getElementById("oc-res-title").value,
            raw_url: document.getElementById("oc-res-url").value,
            scope: document.getElementById("oc-res-scope").value,
          });
          toast("已收录至开店中心资源库", "success");
          await reloadData();
          renderWalkthroughModalContent();
        } catch (e) {
          toast(e.message, "error");
        }
      };
    }

    modalEl.querySelectorAll("[data-wt-device]").forEach((btn) => {
      btn.onclick = () => {
        if (btn.disabled) return;
        modalState.deviceMode = btn.dataset.wtDevice || "mobile";
        modalState.stepIdx = 0;
        renderWalkthroughModalContent();
      };
    });

    modalEl.querySelectorAll("[data-wt-phone-next]").forEach((el) => {
      el.onclick = () => {
        const steps = getActiveStepsList(g, modalState.deviceMode);
        if (modalState.stepIdx < steps.length - 1) {
          modalState.stepIdx += 1;
          renderWalkthroughModalContent();
        }
      };
    });

    modalEl.querySelectorAll("[data-wt-step]").forEach((btn) => {
      btn.onclick = () => {
        modalState.stepIdx = Number(btn.dataset.wtStep || 0);
        renderWalkthroughModalContent();
      };
    });

    const prevBtn = modalEl.querySelector("#oc-wt-prev");
    if (prevBtn) {
      prevBtn.onclick = () => {
        if (modalState.stepIdx > 0) {
          modalState.stepIdx -= 1;
          renderWalkthroughModalContent();
        }
      };
    }
    const nextBtn = modalEl.querySelector("#oc-wt-next");
    if (nextBtn) {
      nextBtn.onclick = () => {
        const steps = getActiveStepsList(g, modalState.deviceMode);
        if (modalState.stepIdx < steps.length - 1) {
          modalState.stepIdx += 1;
          renderWalkthroughModalContent();
        }
      };
    }
    const doneBtn = modalEl.querySelector("#oc-wt-done-launch");
    if (doneBtn) {
      doneBtn.onclick = () => {
        const pk = g.platform_key;
        closeWalkthroughModal();
        openLaunchTaskDrawer(pk);
      };
    }

    const triggerZoom = () => {
      const steps = Array.isArray(g.visual_steps) ? g.visual_steps : [];
      const cur = steps[modalState.stepIdx] || {};
      openImageLightbox(cur.screenshot || g.hero_image, `${g.platform_name} · ${cur.short_title || "官网截图"}`, cur.hotspots || []);
    };
    const shotTrigger = modalEl.querySelector("#oc-wt-shot-trigger");
    const zoomBtn = modalEl.querySelector("#oc-wt-zoom-btn");
    if (shotTrigger) shotTrigger.onclick = triggerZoom;
    if (zoomBtn) zoomBtn.onclick = (ev) => { ev.stopPropagation(); triggerZoom(); };

    const btnSave = modalEl.querySelector("#oc-edit-save");
    if (btnSave) {
      btnSave.onclick = async () => {
        try {
          await apiCall("/api/opening-center/guides/save", "POST", {
            platform_key: g.platform_key,
            individual_quota: document.getElementById("oc-edit-ind").value,
            llc_quota: document.getElementById("oc-edit-llc").value,
            rule_change_alert: document.getElementById("oc-edit-alert").value,
            last_verified_at: document.getElementById("oc-edit-date").value,
          });
          toast(`${g.platform_name} 最新口径已更新`, "success");
          await reloadData();
          renderWalkthroughModalContent();
        } catch (e) {
          toast(e.message, "error");
        }
      };
    }
  }

  function openPlatformWalkthroughModal(platformKey, mode = "steps", stepIdx = 0, forcedDevice = "") {
    const idxNum = Number(stepIdx || 0);
    const guide = getOC().guides.find((x) => x.platform_key === platformKey);
    const defaultDevice = (guide && guide.mobile_guide && guide.mobile_guide.recommended_device === "pc_plus_mobile")
      ? "pc"
      : "mobile";
    modalState = {
      platformKey,
      mode: mode || "steps",
      deviceMode: forcedDevice || defaultDevice,
      stepIdx: mode === "videos" ? 0 : idxNum,
      videoIdx: mode === "videos" ? idxNum : 0,
      videoFilter: "ALL",
    };
    if (!modalEl) {
      modalEl = document.createElement("div");
      modalEl.id = "oc-walkthrough-modal";
      modalEl.className = "oc-wt-backdrop";
      modalEl.addEventListener("click", (e) => {
        if (e.target === modalEl) closeWalkthroughModal();
      });
      document.body.appendChild(modalEl);
    }
    renderWalkthroughModalContent();
  }

  function renderCardsGrid(guides) {
    const { esc, renderRowActions } = B();
    return `
      <div class="oc-grid">
        ${guides.map((g) => {
          const sh = g.side_hustle || {};
          const mg = g.mobile_guide || {};
          const isPcMain = mg.recommended_device === "pc_plus_mobile";
          const shTone = SIDE_HUSTLE_TONE[sh.has_feature] || SIDE_HUSTLE_TONE.none;
          return `
            <article class="oc-card ${g.preferred_entity === "llc" ? "is-llc" : ""}">
              <div class="oc-card-cover" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps">
                <img src="${esc(g.hero_image || g.logo_file)}" alt="${esc(g.platform_name)} 官网实景" class="oc-cover-img" loading="lazy" />
                <div class="oc-cover-scrim"></div>
                <div class="oc-cover-top">
                  <span class="oc-plat-badge">
                    <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" />
                    <strong>${esc(g.platform_name)}</strong>
                  </span>
                  <span class="badge ${g.preferred_entity === "individual" ? "badge-green" : "badge-amber"}">
                    ${g.preferred_entity === "individual" ? "个体首选" : "仅限公司"}
                  </span>
                </div>
                <div class="oc-cover-bottom">
                  <span class="oc-sh-chip ${shTone.cls}" title="${esc(sh.feature_name || "")}">
                    ${shTone.icon} ${esc(sh.badge || "看开店指南")}
                  </span>
                </div>
              </div>

              <div class="oc-card-body">
                <div class="oc-quota-pills">
                  <div class="oc-qp"><span>个人</span><strong>${g.personal_max_num} 家</strong></div>
                  <div class="oc-qp is-main"><span>个体户★</span><strong>${g.individual_max_num} 家</strong></div>
                  <div class="oc-qp"><span>有限公司</span><strong>${g.llc_max_num} 家</strong></div>
                </div>

                <div class="oc-card-foot">
                  <span class="cell-sub">${isPcMain ? "💻 网页传证 + 📱 手机领牌" : "📱 手机优先防风控"} · 🎬 ${(g.tutorial_videos || []).length} 视频</span>
                  ${renderRowActions(
                    `<button type="button" class="btn btn-primary btn-xs" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps">看图开店</button>`,
                    [
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps" data-oc-device="mobile">📱 看手机真机版（低风控首选）</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps" data-oc-device="pc">💻 看电脑网页版开店</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="videos">🎬 看B站/YT/抖音视频与官方直链</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="side_hustle">🌱 看闲鱼式副业与入口</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="quotas">📊 看三主体限额与口径</button>`,
                      `<button type="button" data-oc-launch="${esc(g.platform_key)}">⚡ 直接发起 5 步开店</button>`,
                      g.official_portal_url ? `<a class="row-menu-link" href="${esc(g.official_portal_url)}" target="_blank" rel="noopener noreferrer">🌐 直达官网 ↗</a>` : "",
                    ]
                  )}
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderMatrixTable(guides) {
    const { esc, renderRowActions } = B();
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table oc-matrix-table">
          <thead>
            <tr>
              <th>平台</th>
              <th>个人（无执照）</th>
              <th>个体工商户★（我司主力）</th>
              <th>有限公司（企业照）</th>
              <th>闲鱼式副业 / 轻售卖入口</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${guides.map((g) => {
              const sh = g.side_hustle || {};
              const tone = SIDE_HUSTLE_TONE[sh.has_feature] || SIDE_HUSTLE_TONE.none;
              return `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" style="width:28px;height:28px;border-radius:7px;" />
                      <div><strong>${esc(g.platform_name)}</strong><span class="cell-sub">${esc(g.platform_group)}</span></div>
                    </div>
                  </td>
                  <td><span class="badge ${g.personal_max_num === 0 ? "badge-red" : "badge-gray"}">${g.personal_max_num} 家</span><span class="cell-sub">${esc(g.personal_quota)}</span></td>
                  <td><span class="badge ${g.individual_max_num === 0 ? "badge-red" : "badge-green"}">${g.individual_max_num} 家</span><span class="cell-sub">${esc(g.individual_quota)}</span></td>
                  <td><span class="badge badge-blue">${g.llc_max_num} 家</span><span class="cell-sub">${esc(g.llc_quota)}</span></td>
                  <td style="max-width:260px;">
                    <span class="oc-sh-chip ${tone.cls}" style="cursor:pointer;" data-oc-open="${esc(g.platform_key)}" data-oc-mode="side_hustle">${tone.icon} ${esc(sh.badge || "-")}</span>
                    <span class="cell-sub">${esc(sh.feature_name || "")}</span>
                  </td>
                  <td>${renderRowActions(
                    `<button type="button" class="btn btn-primary btn-xs" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps">看图开店</button>`,
                    [
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="videos">🎬 视频与官方直链</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="side_hustle">🌱 看副业详情</button>`,
                      `<button type="button" data-oc-launch="${esc(g.platform_key)}">⚡ 发起开店</button>`,
                    ]
                  )}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderTasksList(tasks) {
    const { esc } = B();
    if (!tasks.length) {
      return `<div class="panel-card"><div class="panel-body">暂无多平台开店任务，点击右上角「+ 发起多平台开店」即可 5 步看图开卖。</div></div>`;
    }
    return `
      <div class="oc-task-list">
        ${tasks.map((t) => `
          <article class="panel-card">
            <div class="panel-head">
              <div style="display:flex;align-items:center;gap:10px;">
                <img src="${esc(t.logo_file || "/assets/brands/plat_wechat_shop.svg")}" alt="${esc(t.platform_name)}" style="width:28px;height:28px;border-radius:7px;" />
                <div>
                  <strong>${esc(t.store_name)}</strong>
                  <span class="cell-sub">${esc(t.platform_name)} · ${esc(ENTITY_TYPE_LABELS[t.entity_type] || t.entity_type)} · 主体：${esc(t.entity_name)} · 📱 ${esc(t.phone_device_label || "-")} · 📅 ${esc(t.reg_date || "-")} · 负责：${esc(t.assigned_staff)}</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="badge ${t.status === "completed" ? "badge-green" : "badge-blue"}">${t.status === "completed" ? "已开店开卖" : `进行中 ${t.steps_done_count}/${t.fast_steps.length} 步`}</span>
                <button type="button" class="btn btn-primary btn-xs" data-oc-open="${esc(t.platform_key)}" data-oc-mode="steps">📸 看图手把手</button>
              </div>
            </div>
            <div class="panel-body oc-task-cols">
              <div>
                <div class="oc-col-ttl">前置核对 (${t.prereq_done_count}/${t.prereqs.length})</div>
                ${t.prereqs.map((lbl, idx) => `
                  <label class="oc-check-row ${t.prereq_done[idx] ? "is-done" : ""}">
                    <input type="checkbox" ${t.prereq_done[idx] ? "checked" : ""} data-oc-toggle="${esc(t.id)}" data-oc-kind="prereq" data-oc-idx="${idx}" />
                    <span>${esc(lbl)}</span>
                  </label>
                `).join("")}
              </div>
              <div>
                <div class="oc-col-ttl">5 步极速开店 (${t.steps_done_count}/${t.fast_steps.length})</div>
                ${t.fast_steps.map((lbl, idx) => `
                  <div class="oc-task-step-wrap">
                    <label class="oc-check-row ${t.steps_done[idx] ? "is-done" : ""}" style="flex:1;">
                      <input type="checkbox" ${t.steps_done[idx] ? "checked" : ""} data-oc-toggle="${esc(t.id)}" data-oc-kind="step" data-oc-idx="${idx}" />
                      <span>${idx + 1}. ${esc(lbl)}</span>
                    </label>
                    <button type="button" class="btn btn-outline btn-xs" data-oc-open="${esc(t.platform_key)}" data-oc-mode="steps" data-oc-step="${idx}">📸 看图</button>
                  </div>
                `).join("")}
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderMobileGuideTab(oc, guides) {
    const { esc, renderRowActions } = B();
    const rules = Array.isArray(oc.mobileAntiRiskRules) ? oc.mobileAntiRiskRules : [];
    const ordered = [...guides].sort((a, b) => {
      const am = (a.mobile_guide || {}).recommended_device === "pc_plus_mobile" ? 1 : 0;
      const bm = (b.mobile_guide || {}).recommended_device === "pc_plus_mobile" ? 1 : 0;
      return am - bm;
    });

    return `
      <div class="oc-mobile-wrap">
        <details class="oc-mobile-rules-box" open>
          <summary>🛡️ 手机真机防风控 5 条铁律（1 机 1 卡 1 店 · 关 Wi-Fi 用 5G · 禁模拟器，点击收起/展开 ▾）</summary>
          <div class="oc-mobile-rules-grid">
            ${rules.map((r) => `
              <div class="oc-mobile-rule-card">
                <strong>${esc(r.no || "")}. ${esc(r.title || "")}</strong>
                <p>${esc(r.detail || "")}</p>
              </div>
            `).join("")}
          </div>
        </details>

        <div class="oc-mobile-grid">
          ${ordered.map((g) => {
            const mg = g.mobile_guide || {};
            const steps = Array.isArray(mg.steps) ? mg.steps : [];
            const isPcMain = mg.recommended_device === "pc_plus_mobile";
            return `
              <article class="oc-mobile-plat-card">
                <div class="oc-mobile-plat-head">
                  <div class="oc-mobile-plat-id">
                    <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" class="oc-plat-logo" />
                    <div>
                      <strong style="font-size:15px;">${esc(g.platform_name)}</strong>
                      <div class="cell-sub">${esc(mg.app_name || g.platform_name)}</div>
                    </div>
                  </div>
                  <span class="badge ${isPcMain ? "badge-amber" : "badge-green"}">
                    ${isPcMain ? "💻 网页传证 + 📱 手机领牌" : "📱 手机优先 · 低风控"}
                  </span>
                </div>

                <div class="cell-sub" style="line-height:1.55;">
                  <strong>网络要求：</strong>${esc(mg.network_rule || "全程关 Wi-Fi 用 4G/5G 流量")}
                </div>

                <div class="oc-mobile-step-pills">
                  ${steps.map((st, idx) => `
                    <div class="oc-mobile-step-mini" title="${esc(st.tap_target || "")}">
                      <strong>${idx + 1}.</strong> ${esc(st.short_title || "")}
                    </div>
                  `).join("")}
                </div>

                <div class="oc-mobile-plat-foot">
                  <span class="cell-sub">手机 ${steps.length} 步防关联流程</span>
                  ${renderRowActions(
                    `<button type="button" class="btn btn-primary btn-xs" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps" data-oc-device="mobile">📱 手机真机演示</button>`,
                    [
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="steps" data-oc-device="pc">💻 对照电脑网页版</button>`,
                      `<button type="button" data-oc-open="${esc(g.platform_key)}" data-oc-mode="videos">🎬 看视频与官方直链</button>`,
                      `<button type="button" data-oc-launch="${esc(g.platform_key)}">⚡ 发起开店台账</button>`,
                    ]
                  )}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderOpeningCenterView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const oc = getOC();
    const dim = getViewDim("opening_center");
    const guides = filteredGuides(oc.guides);

    let bodyHtml = "";
    const L = window.LedgerOpeningLifecycle;
    if (activeTab === "device_inventory" && L && L.renderDeviceInventoryTab) {
      bodyHtml = L.renderDeviceInventoryTab(oc);
    } else if (activeTab === "apk_adb" && L) {
      bodyHtml = L.renderApkAdbTab(oc);
    } else if (activeTab === "rpa_register" && L) {
      bodyHtml = L.renderRpaRegisterTab(oc);
    } else if (activeTab === "mobile") {
      bodyHtml = renderMobileGuideTab(oc, guides);
    } else if (activeTab === "matrix") {
      bodyHtml = renderMatrixTable(guides);
    } else if (activeTab === "tasks") {
      bodyHtml = renderTasksList(oc.tasks);
    } else {
      bodyHtml = `
        ${renderLedgerDimBar("opening_center", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜平台 / 出闲置 / 行家 / 限额...",
          chips: [
            { value: "ALL", label: "全部平台", count: oc.guides.length },
            { value: "individual", label: "⭐ 首选个体户", count: oc.summary.individual_preferred_count, dot: "grn" },
            { value: "side_hustle_full", label: "🌱 有出闲置/行家副业", count: oc.summary.side_hustle_xianyu_like_count, dot: "grn" },
            { value: "side_hustle_aff", label: "⚡ 仅达人带货副业", count: oc.summary.side_hustle_affiliate_count, dot: "amb" },
            { value: "llc", label: "🏢 仅限有限公司", count: oc.summary.llc_only_count, dot: "amb" },
          ],
        })}
        ${renderGroupedOrPagedRows("opening_center", guides, {
          dim,
          renderGalleryFn: (subRows) => renderCardsGrid(subRows),
          renderTableFn: (subRows) => renderMatrixTable(subRows),
        })}
      `;
    }

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>开店中心 ${qTip("opening_center_rules")}</h2>
        </div>
        <div class="vi-actions">
          <button type="button" class="btn btn-primary btn-sm" data-oc-launch="wechat_shop">+ 发起多平台开店</button>
        </div>
      </header>

      <details class="oc-strategy-pill">
        <summary>🏛 主体与开店节奏：9/10 平台首选个体户 · 单手机同平台每天限注册 1 号（跨 10 平台日开 10 店已足够）· 点开看依据 ▸</summary>
        <div class="oc-strategy-body">
          <div>${esc(oc.strategy)}</div>
          ${oc.dailyPacingRule ? `<div style="margin-top:6px;"><strong>🛡️ 节奏防风控：</strong>${esc(oc.dailyPacingRule)}</div>` : ""}
        </div>
      </details>

      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-oc-tab="gallery"><span>1. 平台画廊</span><em>${oc.guides.length}</em></button>
          <button type="button" class="sn-tab ${activeTab === "device_inventory" ? "on" : ""}" data-oc-tab="device_inventory"><span>2. 装机台账</span><em>${((oc.lifecycle || {}).summary || {}).total_phones || 15}</em></button>
          <button type="button" class="sn-tab ${activeTab === "apk_adb" ? "on" : ""}" data-oc-tab="apk_adb"><span>3. APK与ADB</span><em>${((oc.lifecycle || {}).summary || {}).apk_count || 20}</em></button>
          <button type="button" class="sn-tab ${activeTab === "rpa_register" ? "on" : ""}" data-oc-tab="rpa_register"><span>4. RPA注册</span><em>${((oc.lifecycle || {}).summary || {}).rpa_run_count || 2}</em></button>
          <button type="button" class="sn-tab ${activeTab === "mobile" ? "on" : ""}" data-oc-tab="mobile"><span>5. 手机防风控</span><em>${oc.guides.length}</em></button>
          <button type="button" class="sn-tab ${activeTab === "matrix" ? "on" : ""}" data-oc-tab="matrix"><span>6. 限额与副业</span><em>${oc.guides.length}</em></button>
          <button type="button" class="sn-tab ${activeTab === "tasks" ? "on" : ""}" data-oc-tab="tasks"><span>7. 开店任务</span><em>${oc.tasks.length}</em></button>
        </div>
      </nav>

      ${bodyHtml}
    `;
  }

  function bindOpeningCenterEvents() {
    document.body.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-oc-tab]");
      if (tabBtn) {
        activeTab = tabBtn.dataset.ocTab || "gallery";
        B().renderCurrentView();
        return;
      }
      const launchBtn = e.target.closest("[data-oc-launch]");
      if (launchBtn) {
        openLaunchTaskDrawer(launchBtn.dataset.ocLaunch || "wechat_shop");
        return;
      }
      const openBtn = e.target.closest("[data-oc-open]");
      if (openBtn) {
        openPlatformWalkthroughModal(
          openBtn.dataset.ocOpen,
          openBtn.dataset.ocMode || "steps",
          Number(openBtn.dataset.ocStep || 0),
          openBtn.dataset.ocDevice || ""
        );
        return;
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (lightboxEl) closeLightbox();
        else if (modalEl) closeWalkthroughModal();
      }
    });

    document.body.addEventListener("change", async (e) => {
      const chk = e.target.closest("[data-oc-toggle]");
      if (!chk) return;
      try {
        await B().apiCall("/api/opening-center/tasks/toggle", "POST", {
          task_id: chk.dataset.ocToggle,
          kind: chk.dataset.ocKind,
          index: Number(chk.dataset.ocIdx),
          done: chk.checked,
        });
        await B().reloadData();
      } catch (err) {
        B().toast(err.message, "error");
      }
    });
  }

  window.LedgerOpeningCenter = {
    renderOpeningCenterView,
    openPlatformGuideDrawer: openPlatformWalkthroughModal,
    openPlatformWalkthroughModal,
    openLaunchTaskDrawer,
    bindOpeningCenterEvents,
  };
})();
