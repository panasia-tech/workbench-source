/* 老板全量台账 · 开店中心（10大电商平台限额 · 多口径复核 · 微信等前置条件 · 个体户税收策略 · 5步极速任务） */
(function () {
  const B = () => window.LedgerBridge;

  let activeTab = "gallery"; // "gallery" | "matrix" | "prereqs" | "tasks"

  const ENTITY_BADGE = {
    individual: `<span class="badge badge-green">⭐ 我司首选：个体工商户</span>`,
    llc: `<span class="badge badge-amber">🏢 刚需限有限公司</span>`,
  };

  const ENTITY_TYPE_LABELS = {
    personal: "个人身份",
    individual: "个体工商户（首选）",
    llc: "有限公司（企业）",
  };

  function getOC() {
    const oc = (B().state.boot && B().state.boot.opening_center) || {};
    return {
      strategy: oc.entity_tax_strategy || "",
      guides: Array.isArray(oc.guides) ? oc.guides : [],
      tasks: Array.isArray(oc.tasks) ? oc.tasks : [],
      summary: oc.summary || { platform_count: 10, individual_preferred_count: 9, llc_only_count: 1, active_tasks_count: 0 },
    };
  }

  function filteredGuides(guides) {
    const { getViewDim } = B();
    const dim = getViewDim("opening_center");
    return guides.filter((g) => {
      if (dim.status === "individual" && g.preferred_entity !== "individual") return false;
      if (dim.status === "llc" && g.preferred_entity !== "llc") return false;
      if (dim.status === "tightened" && !/收紧|关闭|限|1/.test(g.rule_change_alert || "")) return false;
      const hay = [g.platform_name, g.platform_group, g.personal_quota, g.individual_quota, g.llc_quota, g.rule_change_alert, g.entity_strategy_note].join(" ");
      return !dim.q || hay.toLowerCase().includes(dim.q.trim().toLowerCase());
    });
  }

  function openLaunchTaskDrawer(defaultPlatformKey = "wechat_shop") {
    const { esc, state, apiCall, toast, reloadData, openDrawer, closeDrawer } = B();
    const oc = getOC();
    const lps = state.boot.legal_persons || [];
    const ents = state.boot.business_entities || [];
    const staffRoster = (state.boot.meta && state.boot.meta.staff_roster) || ["陈晓雯", "赵宇", "林婷", "李航"];
    const curGuide = oc.guides.find((x) => x.platform_key === defaultPlatformKey) || oc.guides[0] || {};
    const defEntityType = curGuide.preferred_entity === "llc" ? "llc" : "individual";

    const html = `
      <div id="oc-launch-err" class="form-error-box hidden"></div>
      <div class="panel-card" style="background:rgba(16,185,129,0.06);border-color:rgba(16,185,129,0.28);margin-bottom:14px;">
        <div class="panel-body" style="font-size:12.5px;line-height:1.6;">
          <strong>🏛 主体策略提醒：</strong>我司各平台优先用<strong>个体工商户</strong>（享小规模按季 30 万增值税起征点及个体经营所得优惠）；仅<strong>天猫</strong>强限有限公司（选个体会拦截），<strong>微信小店/抖店</strong>禁止无照个人入驻。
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

  function openPlatformGuideDrawer(platformKey) {
    const { esc, state, apiCall, toast, reloadData, openDrawer } = B();
    const oc = getOC();
    const g = oc.guides.find((x) => x.platform_key === platformKey);
    if (!g) return;
    const canEdit = state.viewerRole === "boss" || (state.viewerRole === "supervisor" && ["", "周安"].includes(state.viewerStaff));

    const html = `
      <div class="oc-drawer-hero">
        <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" class="oc-plat-logo-lg" />
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:17px;">${esc(g.platform_name)}</strong>
            <span class="badge badge-gray">${esc(g.platform_group)}</span>
            ${ENTITY_BADGE[g.preferred_entity] || ""}
          </div>
          <div style="font-size:12px;color:var(--ink-secondary);margin-top:4px;">
            多口径最后复核：${esc(g.last_verified_at)} ·
            ${g.official_portal_url ? `<a href="${esc(g.official_portal_url)}" target="_blank" rel="noopener noreferrer">官方入驻后台 ↗</a>` : ""}
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="oc-drawer-launch-btn">⚡ 发起开店</button>
      </div>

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

      <div class="panel-card" style="border-color:rgba(245,158,11,0.35);background:rgba(245,158,11,0.06);">
        <div class="panel-head"><h3>⚠️ 近年口径变化对比（以前 vs 现在）</h3></div>
        <div class="panel-body" style="font-size:12.5px;line-height:1.65;">
          <div><strong>最新警示：</strong>${esc(g.rule_change_alert)}</div>
          <div style="margin-top:6px;color:var(--ink-secondary);"><strong>以前 → 现在：</strong>${esc(g.rule_before_vs_now)}</div>
          <div style="margin-top:6px;color:var(--ink-secondary);"><strong>我司主体选择理由：</strong>${esc(g.entity_strategy_note)}</div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>🧰 开店前必须做齐的前置准备 (${g.prereqs.length} 项)</h3></div>
        <div class="panel-body">
          <ol class="oc-num-list">
            ${g.prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}
          </ol>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>⚡ 极速开店 5 步闭环（当天挂网开卖）</h3></div>
        <div class="panel-body">
          <ol class="oc-num-list">
            ${g.fast_steps.map((st) => `<li>${esc(st)}</li>`).join("")}
          </ol>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>🔎 多口径交叉复核来源 (${g.sources.length} 渠道)</h3></div>
        <div class="panel-body oc-src-grid">
          ${g.sources.map((src) => `
            <div class="oc-src-item">
              <div class="oc-src-title">${esc(src.source)}</div>
              <div class="oc-src-txt">${esc(src.summary)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      ${canEdit ? `
      <details class="panel-card">
        <summary style="padding:11px 16px;cursor:pointer;font-weight:700;">✏️ 主管/老板更新本平台限额与最新口径复核</summary>
        <div class="panel-body">
          <div class="form-grid">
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
        </div>
      </details>` : ""}
    `;

    openDrawer(`${g.platform_name} · 开店全景手册`, `个人 / 个体工商户 / 有限公司限额与前置条件`, html, "", () => openPlatformGuideDrawer(platformKey));

    const btnLaunch = document.getElementById("oc-drawer-launch-btn");
    if (btnLaunch) btnLaunch.onclick = () => openLaunchTaskDrawer(platformKey);

    const btnSave = document.getElementById("oc-edit-save");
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
          openPlatformGuideDrawer(g.platform_key);
        } catch (e) {
          toast(e.message, "error");
        }
      };
    }
  }

  function renderCardsGrid(guides) {
    const { esc, renderRowActions } = B();
    return `
      <div class="oc-grid">
        ${guides.map((g) => `
          <article class="oc-card ${g.preferred_entity === "llc" ? "is-llc" : ""}">
            <div class="oc-card-head" data-oc-open="${esc(g.platform_key)}">
              <img src="${esc(g.logo_file)}" alt="${esc(g.platform_name)}" class="oc-plat-logo" loading="lazy" />
              <div style="flex:1;min-width:0;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <strong class="oc-card-title">${esc(g.platform_name)}</strong>
                  <span class="badge ${g.preferred_entity === "individual" ? "badge-green" : "badge-amber"}">${g.preferred_entity === "individual" ? "个体首选" : "仅限公司"}</span>
                </div>
                <div class="cell-sub">${esc(g.platform_group)} · 复核 ${esc(g.last_verified_at)}</div>
              </div>
            </div>
            <div class="oc-quota-pills">
              <div class="oc-qp"><span>个人</span><strong>${g.personal_max_num} 家</strong></div>
              <div class="oc-qp is-main"><span>个体户★</span><strong>${g.individual_max_num} 家</strong></div>
              <div class="oc-qp"><span>有限公司</span><strong>${g.llc_max_num} 家</strong></div>
            </div>
            <div class="oc-card-alert" title="${esc(g.rule_change_alert)}">⚠️ ${esc(g.rule_change_alert)}</div>
            <div class="oc-card-prereq">前置要点：${esc((g.prereqs && g.prereqs[0]) || "-")}</div>
            <div class="oc-card-foot">
              <span class="cell-sub">${g.prereqs.length} 项前置 · ${g.fast_steps.length} 步开卖</span>
              ${renderRowActions(
                `<button type="button" class="btn btn-primary btn-xs" data-oc-open="${esc(g.platform_key)}">看规则与开店</button>`,
                [
                  `<button type="button" data-oc-launch="${esc(g.platform_key)}">⚡ 直接发起 5 步开店</button>`,
                  g.official_portal_url ? `<a class="row-menu-link" href="${esc(g.official_portal_url)}" target="_blank" rel="noopener noreferrer">🌐 打开官方招商后台 ↗</a>` : "",
                ]
              )}
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderMatrixTable(guides) {
    const { esc, renderRowActions } = B();
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>平台</th>
              <th>个人身份（无照）</th>
              <th>个体工商户（我司主力）</th>
              <th>有限公司（企业执照）</th>
              <th>近年口径变化（以前 → 现在）</th>
              <th>核心前置（含微信/号卡/家宽）</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${guides.map((g) => `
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
                <td style="max-width:280px;font-size:12px;"><strong>${esc(g.rule_change_alert)}</strong><span class="cell-sub">${esc(g.rule_before_vs_now)}</span></td>
                <td style="max-width:250px;font-size:12px;">${esc((g.prereqs && g.prereqs[0]) || "-")}</td>
                <td>${renderRowActions(
                  `<button type="button" class="btn btn-outline btn-xs" data-oc-open="${esc(g.platform_key)}">详情</button>`,
                  [`<button type="button" data-oc-launch="${esc(g.platform_key)}">⚡ 发起开店</button>`]
                )}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderPrereqsSpotlights(guides) {
    const { esc } = B();
    const wx = guides.find((x) => x.platform_key === "wechat_shop");
    const pdd = guides.find((x) => x.platform_key === "pinduoduo");
    const tb = guides.find((x) => x.platform_key === "taobao");
    const jd = guides.find((x) => x.platform_key === "jd");
    return `
      <div class="oc-prereq-layout">
        ${wx ? `
        <div class="panel-card" style="border-color:rgba(7,193,96,0.35);">
          <div class="panel-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="${esc(wx.logo_file)}" alt="微信小店" style="width:30px;height:30px;border-radius:8px;" />
              <h3>微信小店开店前必须完成的「注册微信前置 5 步」</h3>
            </div>
            <button type="button" class="btn btn-primary btn-xs" data-oc-launch="wechat_shop">⚡ 发起微信小店任务</button>
          </div>
          <div class="panel-body">
            <p class="cell-sub" style="margin-bottom:10px;">${esc(wx.rule_change_alert)}</p>
            <ol class="oc-num-list">
              ${wx.prereqs.map((p) => `<li>${esc(p)}</li>`).join("")}
            </ol>
          </div>
        </div>` : ""}

        <div class="panel-card">
          <div class="panel-head"><h3>🧭 三大最容易踩坑的限额口径对比（多平台实测复核）</h3></div>
          <div class="panel-body oc-src-grid">
            ${pdd ? `<div class="oc-src-item"><div class="oc-src-title">拼多多 · 个体户按身份证合并限 2 家</div><div class="oc-src-txt">${esc(pdd.individual_quota)}。${esc(pdd.rule_before_vs_now)}</div></div>` : ""}
            ${tb ? `<div class="oc-src-item"><div class="oc-src-title">淘宝 · 从昔日5家收紧为「初始2家+L4解锁」</div><div class="oc-src-txt">个体最高 ${esc(tb.individual_max_num)} 家，公司最高 ${esc(tb.llc_max_num)} 家，初始均先批 2 家。</div></div>` : ""}
            ${jd ? `<div class="oc-src-item"><div class="oc-src-title">京东京小店 · 默认1店，满6个月升3店</div><div class="oc-src-txt">${esc(jd.individual_quota)}。不可一入驻就连续批量建店。</div></div>` : ""}
            <div class="oc-src-item"><div class="oc-src-title">全平台共通硬防线（家宽 + 号卡 + 主体）</div><div class="oc-src-txt">1 条静态家宽 IP = 只绑 1 个浏览器窗口（同窗可混开不同平台各1店）；手机卡「一主4副」只充主号；默认优先个体工商户享受税收优惠。</div></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTasksList(tasks) {
    const { esc } = B();
    if (!tasks.length) {
      return `<div class="panel-card"><div class="panel-body">暂无多平台开店任务，点击右上角「+ 发起多平台开店」即可 5 步快速启动。</div></div>`;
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
                  <span class="cell-sub">${esc(t.platform_name)} · ${esc(ENTITY_TYPE_LABELS[t.entity_type] || t.entity_type)} · 主体：${esc(t.entity_name)} · 负责：${esc(t.assigned_staff)}</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="badge ${t.status === "completed" ? "badge-green" : "badge-blue"}">${t.status === "completed" ? "已开店开卖" : `进行中 ${t.steps_done_count}/${t.fast_steps.length} 步`}</span>
                <button type="button" class="btn btn-outline btn-xs" data-oc-open="${esc(t.platform_key)}">看平台规则</button>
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
                  <label class="oc-check-row ${t.steps_done[idx] ? "is-done" : ""}">
                    <input type="checkbox" ${t.steps_done[idx] ? "checked" : ""} data-oc-toggle="${esc(t.id)}" data-oc-kind="step" data-oc-idx="${idx}" />
                    <span>${esc(lbl)}</span>
                  </label>
                `).join("")}
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function renderOpeningCenterView() {
    const { esc, qTip, getViewDim, renderLedgerDimBar, renderGroupedOrPagedRows } = B();
    const oc = getOC();
    const dim = getViewDim("opening_center");
    const guides = filteredGuides(oc.guides);

    let bodyHtml = "";
    if (activeTab === "matrix") {
      bodyHtml = renderMatrixTable(guides);
    } else if (activeTab === "prereqs") {
      bodyHtml = renderPrereqsSpotlights(oc.guides);
    } else if (activeTab === "tasks") {
      bodyHtml = renderTasksList(oc.tasks);
    } else {
      bodyHtml = `
        ${renderLedgerDimBar("opening_center", {
          dim,
          supportsGallery: true,
          searchPlaceholder: "搜平台名 / 前置 / 限额口径...",
          chips: [
            { value: "ALL", label: "全部平台", count: oc.guides.length },
            { value: "individual", label: "⭐ 首选个体户", count: oc.summary.individual_preferred_count, dot: "grn" },
            { value: "llc", label: "🏢 仅限有限公司", count: oc.summary.llc_only_count, dot: "amb" },
            { value: "tightened", label: "⚠️ 口径收紧重点", count: oc.guides.filter((x) => /收紧|关闭|限|1/.test(x.rule_change_alert || "")).length, dot: "red" },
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
          <p class="vi-sub">覆盖淘宝 · 天猫 · 京东 · 拼多多 · 抖店 · 快手 · 小红书 · 转转 · 微信小店 · 闲鱼（多口径 2025–2026 实测复核）</p>
        </div>
        <div class="vi-actions">
          <button type="button" class="btn btn-primary btn-sm" data-oc-launch="wechat_shop">+ 发起多平台开店</button>
        </div>
      </header>

      <details class="oc-strategy-bar" open>
        <summary>🏛 主体首选策略：优先个体工商户（小规模按季30万起征点 + 经营所得优惠），有限公司仅在天猫等刚需启用</summary>
        <div class="oc-strategy-body">${esc(oc.strategy)}</div>
      </details>

      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${activeTab === "gallery" ? "on" : ""}" data-oc-tab="gallery"><span>1. 10大平台画廊</span><em>${oc.guides.length}</em></button>
          <button type="button" class="sn-tab ${activeTab === "matrix" ? "on" : ""}" data-oc-tab="matrix"><span>2. 限额与口径变化总表</span><em>${oc.guides.length}</em></button>
          <button type="button" class="sn-tab ${activeTab === "prereqs" ? "on" : ""}" data-oc-tab="prereqs"><span>3. 微信小店等前置专检</span><em>5项</em></button>
          <button type="button" class="sn-tab ${activeTab === "tasks" ? "on" : ""}" data-oc-tab="tasks"><span>4. 进行中开店任务</span><em>${oc.tasks.length}</em></button>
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
        openPlatformGuideDrawer(openBtn.dataset.ocOpen);
        return;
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
    openPlatformGuideDrawer,
    openLaunchTaskDrawer,
    bindOpeningCenterEvents,
  };
})();
