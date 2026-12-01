/* 老板全量台账 · 开店全生命周期扩展（双端本地APK仓库 · 华为/小米USB开发者与ADB授权 · USB批量装机 · 真机RPA自动注册） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let usbBrand = "xiaomi"; // "xiaomi" | "huawei"
  let usbStepIdx = 0;
  let adbModalEl = null;
  let rpaModalEl = null;

  const BATCH_STATUS_META = {
    queued: { cls: "badge-amber", label: "待插线装包" },
    installing: { cls: "badge-blue", label: "⚡ USB 批量推送中" },
    completed: { cls: "badge-green", label: "🟢 20 包已装齐" },
  };

  const RPA_STATUS_META = {
    running_autofill: { cls: "badge-blue", label: "🤖 RPA 自动填表中" },
    waiting_human_face: { cls: "badge-amber", label: "👤 暂停 · 等真人扫脸" },
    completed: { cls: "badge-green", label: "🟢 本批已全部跑完" },
    paused: { cls: "badge-gray", label: "已暂停" },
  };

  function getLC(oc) {
    const raw = (oc && oc.lifecycle) || ((B().state.boot && B().state.boot.opening_center && B().state.boot.opening_center.lifecycle) || {});
    return {
      apks: Array.isArray(raw.apks) ? raw.apks : [],
      paired: Array.isArray(raw.paired_apks) ? raw.paired_apks : [],
      usbGuides: raw.usb_guides || {},
      adbBatches: Array.isArray(raw.adb_batches) ? raw.adb_batches : [],
      rpaTemplates: Array.isArray(raw.rpa_templates) ? raw.rpa_templates : [],
      rpaRuns: Array.isArray(raw.rpa_runs) ? raw.rpa_runs : [],
      summary: raw.summary || {
        apk_count: 20,
        platform_pair_count: 10,
        single_suite_mb: 3800,
        saved_wifi_100_gb: 371.1,
        adb_batch_count: 2,
        rpa_template_count: 10,
        rpa_run_count: 2,
        rpa_waiting_human_count: 1,
      },
    };
  }

  function canEdit() {
    const st = B().state || {};
    return st.viewerRole === "boss" || (st.viewerRole === "supervisor" && (!st.viewerStaff || st.viewerStaff === "周安"));
  }

  function closeModals() {
    if (adbModalEl) { adbModalEl.remove(); adbModalEl = null; }
    if (rpaModalEl) { rpaModalEl.remove(); rpaModalEl = null; }
  }

  function renderUsbPhoneMockup(guide, step, safeIdx, totalSteps) {
    const { esc } = B();
    const ps = (step && step.phone_screen) || {};
    const items = Array.isArray(ps.items) ? ps.items : [];
    const tabs = Array.isArray(ps.bottom_tabs) && ps.bottom_tabs.length ? ps.bottom_tabs : ["连线", "开发者", "ADB开关", "授权"];
    const activeTabIdx = Number(ps.active_tab || 0);
    const hasNext = safeIdx < totalSteps - 1;

    return `
      <div class="oc-phone-frame">
        <div class="oc-phone-notch">
          <span class="oc-phone-speaker"></span>
          <span class="oc-phone-cam"></span>
        </div>
        <div class="oc-phone-status">
          <span>09:26</span>
          <span class="oc-phone-signal">USB 离线装机 · 关Wi-Fi</span>
        </div>
        <div class="oc-phone-appbar">
          <div class="oc-phone-app-ttl">
            <strong>${esc(ps.app_bar || guide.brand_name)}</strong>
            <span>${esc(ps.status_badge || "开发者授权")}</span>
          </div>
          <span class="oc-phone-step-tag">${safeIdx + 1}/${totalSteps || 4}</span>
        </div>
        <div class="oc-phone-screen">
          <div class="oc-phone-screen-hd">
            <div class="oc-phone-screen-title">${esc(ps.screen_title || step.short_title || "")}</div>
            ${ps.subtitle ? `<div class="oc-phone-screen-sub">${esc(ps.subtitle)}</div>` : ""}
          </div>
          <div class="oc-phone-items">
            ${items.map((it) => `
              <div class="oc-phone-item ${it.is_target ? "is-target" : ""}" ${it.is_target && hasNext ? `data-lc-usb-next="1" title="点高亮项进入下一步"` : ""}>
                <span class="oc-phone-it-ico">${esc(it.icon || "⚙️")}</span>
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
    `;
  }

  function renderApkAdbTab(oc) {
    const { esc } = B();
    const lc = getLC(oc);
    const editable = canEdit();
    const guide = lc.usbGuides[usbBrand] || lc.usbGuides.xiaomi || {};
    const steps = Array.isArray(guide.steps) ? guide.steps : [];
    const safeIdx = Math.max(0, Math.min(usbStepIdx, Math.max(0, steps.length - 1)));
    const cur = steps[safeIdx] || {};

    const pairedRows = lc.paired.map((row) => {
      const cli = row.client || {};
      const mer = row.merchant || {};
      return `
        <tr>
          <td><strong>${esc(row.platform_name)}</strong></td>
          <td>
            <div><strong>${esc(cli.app_name || "-")}</strong></div>
            <span class="cell-sub mono">${esc(cli.package_name || "")} · v${esc(cli.version_name || "")} (${cli.size_mb || 0}MB)</span>
          </td>
          <td>
            <div><strong>${esc(mer.app_name || "-")}</strong></div>
            <span class="cell-sub mono">${esc(mer.package_name || "")} · v${esc(mer.version_name || "")} (${mer.size_mb || 0}MB)</span>
          </td>
          <td>
            <span class="badge badge-green">✔ 已验 SHA256</span>
            <span class="cell-sub">双包共 ${row.pair_size_mb} MB</span>
          </td>
        </tr>
      `;
    }).join("");

    const batchesHtml = lc.adbBatches.map((b) => {
      const st = BATCH_STATUS_META[b.status] || BATCH_STATUS_META.queued;
      return `
        <div class="vc-route-card">
          <div class="vc-route-head">
            <div>
              <div class="vc-route-title">${esc(b.batch_name)}</div>
              <div class="vc-route-sub">设备：${esc((b.device_ids || []).join(" · "))} · 推包 ${b.apk_count} 个 · 省 Wi-Fi ${(b.saved_wifi_mb / 1024).toFixed(1)} GB · 省约 ${b.saved_minutes} 分钟 · 负责：${esc(b.assigned_staff)}</div>
            </div>
            <span class="badge ${st.cls}">${st.label}</span>
          </div>
          <div class="vc-route-foot">
            <div class="vc-route-budget">${esc(b.notes || "USB 数据线直连本地 APK 仓")}</div>
            <div class="vc-route-actions">
              ${editable && b.status !== "completed" ? `<button type="button" class="btn btn-primary btn-xs" data-lc-adb-step="${esc(b.id)}">${b.status === "queued" ? "⚡ 开始插线推包" : "✓ 标记20包已装齐"}</button>` : ""}
            </div>
          </div>
          <details class="vc-mini-fold">
            <summary>⌨️ 展开复制离线 ADB 装机命令脚本 ▸</summary>
            <pre class="vc-mini-fold-body mono" style="white-space:pre-wrap;margin:8px 0 0;">${esc(b.adb_script || "")}</pre>
          </details>
        </div>
      `;
    }).join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>💡 为什么要本地存 ${lc.summary.apk_count} 款双端 APK 再用 USB 批量安装？（100 台省约 ${lc.summary.saved_wifi_100_gb} GB Wi-Fi 流量 · 零同出口污染）▸</summary>
          <div class="vc-mini-fold-body" style="padding-top:8px;">
            10 大平台客户+商家双端全套约 ${(lc.summary.single_suite_mb / 1024).toFixed(2)} GB；若 100 台手机走公司 Wi-Fi 逐一去应用商店点击下载，会消耗近 ${lc.summary.saved_wifi_100_gb} GB 流量并留下相同网络与商店账号轨迹。提前把最新官方包缓存在工位客户端，插上 USB 线一条 ADB 脚本全量静默推送完毕。
          </div>
        </details>

        <div class="panel-card" style="margin-bottom:18px;">
          <div class="panel-head">
            <div>
              <strong>🔌 小米 / 华为开启开发者模式与 USB 授权指引（4 步对照真机点）</strong>
              <span class="cell-sub">${esc(guide.usb_driver_hint || "")}</span>
            </div>
            <div class="oc-device-switch-btns">
              <button type="button" class="oc-dev-btn ${usbBrand === "xiaomi" ? "on" : ""}" data-lc-usb-brand="xiaomi">📱 小米 / 红米 (HyperOS)</button>
              <button type="button" class="oc-dev-btn ${usbBrand === "huawei" ? "on" : ""}" data-lc-usb-brand="huawei">📱 华为 (HarmonyOS)</button>
            </div>
          </div>
          <div class="panel-body">
            <div class="oc-wt-stepper" style="margin-bottom:14px;">
              ${steps.map((s, idx) => `
                <button type="button" class="oc-wt-step-pill ${idx === safeIdx ? "is-active" : idx < safeIdx ? "is-done" : ""}" data-lc-usb-step="${idx}">
                  <span class="oc-wt-snum">${idx + 1}</span>
                  <span class="oc-wt-sttl">${esc(s.short_title || "")}</span>
                </button>
              `).join("")}
            </div>
            <div class="oc-wt-stage" style="grid-template-columns:312px minmax(0,1fr);gap:20px;">
              <div>${renderUsbPhoneMockup(guide, cur, safeIdx, steps.length)}</div>
              <div class="oc-wt-action-col">
                <div class="oc-wt-action-head">
                  <span class="badge badge-green">${esc(guide.brand_name || "")} · 第 ${safeIdx + 1}/${steps.length || 4} 步</span>
                  <h3>${esc(cur.short_title || "")}</h3>
                </div>
                <div class="oc-wt-click-box">
                  <div class="oc-wt-box-lbl">👆 手机点哪里</div>
                  <div class="oc-wt-click-txt">${esc(cur.tap_target || "")}</div>
                </div>
                <div class="oc-wt-do-box">
                  <div class="oc-wt-box-lbl">✅ 顺手做这几件</div>
                  <ul class="oc-wt-do-list">${(cur.do_now || []).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
                </div>
                <div class="oc-wt-pitfall-box">
                  <strong>⚠️ 避坑：</strong>${esc(cur.pitfall || "")}
                </div>
                <div class="oc-wt-nav-foot">
                  <button type="button" class="btn btn-outline btn-sm" id="lc-usb-prev" ${safeIdx === 0 ? "disabled" : ""}>← 上一步</button>
                  ${safeIdx < steps.length - 1
                    ? `<button type="button" class="btn btn-primary btn-sm" id="lc-usb-next">下一步（${safeIdx + 2}/${steps.length}）→</button>`
                    : (editable ? `<button type="button" class="btn btn-primary btn-sm" data-lc-open-adb="1">⚡ 立即发起 USB 批量装机</button>` : `<span class="badge badge-green">已就绪</span>`)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="vc-group-bar" style="margin-bottom:10px;">
          <strong>📦 USB 批量装机批次（100% 离线推包 · 禁用公司 Wi-Fi 下包）</strong>
          ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-lc-open-adb="1">⚡ 发起 USB 批量装机</button>` : ""}
        </div>
        <div class="vc-routes-list" style="margin-bottom:20px;">${batchesHtml}</div>

        <details class="oc-prereq-fold" open>
          <summary>📁 展开/收起：10 大平台本地客户端 + 商家端 20 款离线 APK 校验仓（共 ${(lc.summary.single_suite_mb / 1024).toFixed(2)} GB）▾</summary>
          <div class="table-wrap" style="margin-top:12px;">
            <table class="data-table">
              <thead><tr><th>电商平台</th><th>客户端 APK（逛店/养号）</th><th>商家端 APK（开店/经营）</th><th>本地缓存校验</th></tr></thead>
              <tbody>${pairedRows}</tbody>
            </table>
          </div>
        </details>
      </div>
    `;
  }

  function renderRpaRegisterTab(oc) {
    const { esc } = B();
    const lc = getLC(oc);
    const editable = canEdit();

    const runsHtml = lc.rpaRuns.map((r) => {
      const st = RPA_STATUS_META[r.status] || RPA_STATUS_META.running_autofill;
      const btnText = r.status === "waiting_human_face"
        ? "👤 扫脸完成 · 继续跑下一家"
        : (r.status === "running_autofill" ? "⏸ 模拟跑完填表 → 停在扫脸节点" : "");
      return `
        <div class="vc-route-card ${r.status === "waiting_human_face" ? "is-switched" : ""}">
          <div class="vc-route-head">
            <div>
              <div class="vc-route-title">${esc(r.run_title)}</div>
              <div class="vc-route-sub">设备：${esc(r.phone_device_label)} · 计划日期：${esc(r.reg_date)} · 进度 ${r.current_idx}/${(r.platform_keys || []).length} · 预计省 ${r.saved_minutes} 分钟 · 负责：${esc(r.assigned_staff)}</div>
            </div>
            <span class="badge ${st.cls}">${st.label}</span>
          </div>
          <div class="vc-route-chain">
            ${(r.platform_keys || []).map((pk, idx) => {
              const name = (r.platform_names || [])[idx] || pk;
              const cls = idx < r.current_idx ? "is-active" : (idx === r.current_idx && r.status !== "completed" ? "is-engine" : "is-muted");
              return `${idx > 0 ? "<span>➔</span>" : ""}<span class="vc-node-pill ${cls}">${idx + 1}. ${esc(name)}</span>`;
            }).join("")}
          </div>
          <div class="vc-route-foot">
            <div class="vc-route-budget"><strong>当前动作：</strong>${esc(r.human_prompt || "-")}</div>
            <div class="vc-route-actions">
              ${editable && btnText ? `<button type="button" class="btn btn-primary btn-xs" data-lc-rpa-adv="${esc(r.id)}">${btnText}</button>` : ""}
            </div>
          </div>
        </div>
      `;
    }).join("");

    const tplRows = lc.rpaTemplates.map((t) => `
      <tr>
        <td><strong>${esc(t.platform_name)}</strong><span class="cell-sub">${esc(t.entry_app)}</span></td>
        <td>
          <div style="font-size:12.5px;line-height:1.5;">${(t.auto_steps || []).map((s, i) => `${i + 1}. ${esc(s)}`).join("<br/>")}</div>
        </td>
        <td style="max-width:280px;"><span class="badge badge-amber" style="white-space:normal;text-align:left;line-height:1.4;">${esc(t.human_checkpoint)}</span></td>
        <td><strong>${t.rpa_minutes} 分钟</strong><span class="cell-sub">原人工 ${t.manual_minutes} 分</span></td>
        <td>${editable ? `<button type="button" class="btn btn-outline btn-xs" data-lc-open-rpa="${esc(t.platform_key)}">🚀 启动</button>` : "-"}</td>
      </tr>
    `).join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:16px;">
          <summary>🤖 真机 RPA 自动注册 4 步接力原则（自动填表接码 → 遇扫脸暂停叫真人 → 严守单平台每天 1 号）▸</summary>
          <div class="vc-mini-fold-body" style="padding-top:8px;">
            手机端通过「华为无障碍 / 小米 USB 调试安全设置」执行纯本地模拟点击：自动切号、关 Wi-Fi 查 5G、刷前序浏览养号、自动填手机号和回填个体执照。凡遇到滑块验证或法人活体眨眼扫脸时<b>立即暂停提示真人接管</b>，绝不搞违规破解或黑盒 API；且队列自动检查同一台手机当天同平台绝不重复开第 2 家。
          </div>
        </details>

        <div class="vc-group-bar" style="margin-bottom:10px;">
          <strong>🔄 当前真机 RPA 注册队列（支持小米 &amp; 华为 · 扫脸处自动暂停叫人）</strong>
          ${editable ? `<button type="button" class="btn btn-primary btn-xs" data-lc-open-rpa="">+ 发起真机 RPA 注册</button>` : ""}
        </div>
        <div class="vc-routes-list" style="margin-bottom:20px;">${runsHtml}</div>

        <div class="vc-group-bar" style="margin-bottom:10px;">
          <strong>📋 10 大平台 RPA 自动脚本与人工接管点总表</strong>
          <span class="badge badge-green">单店从 30 分钟压到 4 分钟</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>平台 / 入口 App</th><th>RPA 自动跑的步骤（免人工重复点按）</th><th>人工接管点（真人扫脸/验证）</th><th>耗时对比</th><th>操作</th></tr></thead>
            <tbody>${tplRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openAdbBatchModal() {
    closeModals();
    const { esc, state, toast, apiCall, reloadData } = B();
    const phones = (state.boot.physical_devices || []).filter((d) => d.device_kind !== "adspower_pc_host");
    const defaultIds = phones.slice(0, 4).map((p) => p.id);

    adbModalEl = document.createElement("div");
    adbModalEl.className = "vc-modal-backdrop";
    adbModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>⚡ 发起 USB 离线 ADB 批量装机</h2>
            <div class="cell-sub">直推本地仓 20 款客户端 + 商家端官方 APK；严禁勾选办公室 Wi-Fi 下包。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-lc-close-modal="1">✕</button>
          </div>
        </div>
        <form id="lc-adb-form" class="vc-route-form">
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>装机批次名称 *</span>
              <input name="batch_name" required value="新批小米/华为全量 20 包离线装机" />
            </label>
            <label class="vc-form-block">
              <span>手机品牌批组</span>
              <select name="brand_scope">
                <option value="xiaomi">小米 / 红米 (HyperOS · 须开3开关)</option>
                <option value="huawei">华为 (HarmonyOS · 须关监控ADB)</option>
                <option value="mixed" selected>混合接入 USB Hub</option>
              </select>
            </label>
          </div>
          <div class="vc-form-block" style="margin-bottom:10px;">
            <span>勾选已插好 USB 数据线并授权的物理手机（可多选）*</span>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-height:150px;overflow:auto;padding:8px;border:1px solid var(--border-light);border-radius:8px;">
              ${phones.map((ph) => `
                <label style="display:flex;align-items:center;gap:6px;font-size:12px;">
                  <input type="checkbox" name="dev_chk" value="${esc(ph.id)}" ${defaultIds.includes(ph.id) ? "checked" : ""} style="width:auto;" />
                  <span>${esc(ph.device_code)} · ${esc(String(ph.brand_model || "").slice(0, 8))}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <label class="vc-form-block">
            <span>备注</span>
            <input name="notes" value="USB 离线全量推送 20 个官方 APK（省流量防污染）" />
          </label>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-lc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">下发离线 ADB 批量任务</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(adbModalEl);

    adbModalEl.addEventListener("click", (e) => {
      if (e.target === adbModalEl || e.target.closest("[data-lc-close-modal]")) closeModals();
    });
    adbModalEl.querySelector("#lc-adb-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const devIds = fd.getAll("dev_chk");
      try {
        const res = await apiCall("/api/opening-center/adb/batch-install", "POST", {
          batch_name: fd.get("batch_name"),
          brand_scope: fd.get("brand_scope"),
          device_ids: devIds,
          notes: fd.get("notes"),
        });
        toast(`已下发 ${res.device_count} 台 × ${res.apk_count} 包，省约 ${(res.saved_wifi_mb / 1024).toFixed(1)} GB 流量`, "success");
        closeModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        toast(err.message || "下发被拦截", "error");
      }
    });
  }

  function openRpaLaunchModal(defaultPlatKey = "") {
    closeModals();
    const { esc, state, toast, apiCall, reloadData } = B();
    const oc = (state.boot && state.boot.opening_center) || {};
    const lc = getLC(oc);
    const phones = (state.boot.physical_devices || []).filter((d) => d.device_kind !== "adspower_pc_host");
    const lps = state.boot.legal_persons || [];
    const todayVal = oc.today_str || new Date().toISOString().slice(0, 10);
    const defPlats = defaultPlatKey ? [defaultPlatKey] : ["pinduoduo", "zhuanzhuan", "jd"];

    rpaModalEl = document.createElement("div");
    rpaModalEl.className = "vc-modal-backdrop";
    rpaModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal">
        <div class="vc-modal-head">
          <div>
            <h2>+ 发起真机 RPA 自动注册队列</h2>
            <div class="cell-sub">遇扫脸/验证码自动停下叫真人接管；同手机/同法人每平台每天限开 1 号。</div>
          </div>
          <div class="vc-modal-head-right">
            <button type="button" class="btn btn-outline btn-xs" data-lc-close-modal="1">✕</button>
          </div>
        </div>
        <form id="lc-rpa-form" class="vc-route-form">
          <div id="lc-rpa-err" class="form-error-box hidden" style="margin-bottom:10px;"></div>
          <div class="vc-form-grid">
            <label class="vc-form-block">
              <span>选择执行真机（小米/华为）*</span>
              <select name="phone_device_id">
                ${phones.map((ph) => `<option value="${esc(ph.id)}">${esc(ph.device_code)} · ${esc(String(ph.brand_model || "").split("(")[0].trim())}</option>`).join("")}
              </select>
            </label>
            <label class="vc-form-block">
              <span>手机系统</span>
              <select name="brand">
                <option value="xiaomi">小米 HyperOS / MIUI</option>
                <option value="huawei">华为 HarmonyOS</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>签约法人</span>
              <select name="legal_person_id">
                ${lps.map((lp) => `<option value="${esc(lp.id)}">${esc(lp.name)}</option>`).join("")}
              </select>
            </label>
            <label class="vc-form-block">
              <span>入驻主体 *</span>
              <select name="entity_type">
                <option value="individual" selected>个体工商户（首选）</option>
                <option value="llc">有限公司（天猫选此项）</option>
                <option value="personal">个人身份</option>
              </select>
            </label>
            <label class="vc-form-block">
              <span>计划执行日期 *</span>
              <input type="date" name="reg_date" value="${esc(todayVal)}" required />
            </label>
            <label class="vc-form-block">
              <span>执行模式（禁API / 禁绕验证码）</span>
              <select name="execution_mode">
                <option value="local_adb_rpa">本地 USB ADB + 无障碍模拟</option>
                <option value="accessibility_rpa">手机本地无障碍脚本</option>
              </select>
            </label>
          </div>
          <div class="vc-form-block" style="margin-bottom:10px;">
            <span>勾选今日排队平台（同一平台当天限 1 号，最多日跑 10 平台）*</span>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px;border:1px solid var(--border-light);border-radius:8px;">
              ${lc.rpaTemplates.map((t) => `
                <label style="display:flex;align-items:center;gap:6px;font-size:12px;">
                  <input type="checkbox" name="plat_chk" value="${esc(t.platform_key)}" ${defPlats.includes(t.platform_key) ? "checked" : ""} style="width:auto;" />
                  <span>${esc(t.platform_name)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <div class="vc-modal-actions">
            <button type="button" class="btn btn-outline" data-lc-close-modal="1">取消</button>
            <button type="submit" class="btn btn-primary">⚡ 启动真机 RPA 排队</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(rpaModalEl);

    rpaModalEl.addEventListener("click", (e) => {
      if (e.target === rpaModalEl || e.target.closest("[data-lc-close-modal]")) closeModals();
    });
    rpaModalEl.querySelector("#lc-rpa-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = rpaModalEl.querySelector("#lc-rpa-err");
      errEl.classList.add("hidden");
      const fd = new FormData(e.target);
      const pkeys = fd.getAll("plat_chk");
      try {
        await apiCall("/api/opening-center/rpa/launch", "POST", {
          phone_device_id: fd.get("phone_device_id"),
          brand: fd.get("brand"),
          legal_person_id: fd.get("legal_person_id"),
          entity_type: fd.get("entity_type"),
          reg_date: fd.get("reg_date"),
          execution_mode: fd.get("execution_mode"),
          platform_keys: pkeys,
        });
        toast("已启动真机 RPA 自动注册队列", "success");
        closeModals();
        await reloadData();
        B().renderCurrentView();
      } catch (err) {
        errEl.textContent = "⛔ " + (err.message || "校验被拦截");
        errEl.classList.remove("hidden");
      }
    });
  }

  let eventsBound = false;
  function bindOpeningLifecycleEvents() {
    if (eventsBound) return;
    eventsBound = true;
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModals();
    });
    document.addEventListener("click", async (e) => {
      const br = e.target.closest("[data-lc-usb-brand]");
      if (br) {
        usbBrand = br.getAttribute("data-lc-usb-brand") || "xiaomi";
        usbStepIdx = 0;
        B().renderCurrentView();
        return;
      }
      const stp = e.target.closest("[data-lc-usb-step]");
      if (stp) {
        usbStepIdx = Number(stp.getAttribute("data-lc-usb-step") || 0);
        B().renderCurrentView();
        return;
      }
      if (e.target.closest("#lc-usb-prev")) {
        if (usbStepIdx > 0) {
          usbStepIdx -= 1;
          B().renderCurrentView();
        }
        return;
      }
      if (e.target.closest("#lc-usb-next") || e.target.closest("[data-lc-usb-next]")) {
        if (usbStepIdx < 3) {
          usbStepIdx += 1;
          B().renderCurrentView();
        }
        return;
      }
      if (e.target.closest("[data-lc-open-adb]")) {
        openAdbBatchModal();
        return;
      }
      const adbStepBtn = e.target.closest("[data-lc-adb-step]");
      if (adbStepBtn) {
        try {
          await B().apiCall("/api/opening-center/adb/batch-status", "POST", {
            batch_id: adbStepBtn.getAttribute("data-lc-adb-step"),
          });
          B().toast("已推进 ADB 装机状态", "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "推进失败", "error");
        }
        return;
      }
      const openRpaBtn = e.target.closest("[data-lc-open-rpa]");
      if (openRpaBtn) {
        openRpaLaunchModal(openRpaBtn.getAttribute("data-lc-open-rpa") || "");
        return;
      }
      const advBtn = e.target.closest("[data-lc-rpa-adv]");
      if (advBtn) {
        try {
          const res = await B().apiCall("/api/opening-center/rpa/advance", "POST", {
            run_id: advBtn.getAttribute("data-lc-rpa-adv"),
          });
          B().toast(res.human_prompt || "已推进 RPA 状态", "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "推进失败", "error");
        }
      }
    });
  }

  window.LedgerOpeningLifecycle = {
    renderApkAdbTab,
    renderRpaRegisterTab,
    bindOpeningLifecycleEvents,
    openAdbBatchModal,
    openRpaLaunchModal,
  };
})();
