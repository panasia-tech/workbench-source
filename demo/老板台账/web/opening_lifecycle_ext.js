/* 老板全量台账 · 开店全生命周期扩展（双端本地APK仓库 · 华为/小米USB开发者与ADB授权 · USB批量装机 · 真机RPA自动注册） */
(function () {
  "use strict";
  const B = () => window.LedgerBridge;

  let usbBrand = "xiaomi"; // "xiaomi" | "huawei"
  let usbStepIdx = 0;
  let invFilter = "ALL"; // "ALL" | "gap" | "ready" | "xiaomi" | "huawei" | "procurement"
  let invSearch = "";
  let adbModalEl = null;
  let rpaModalEl = null;
  let devApkModalEl = null;
  let devApkModalDevId = "";

  const BATCH_STATUS_META = {
    queued: { cls: "badge-amber", label: "待插线装包" },
    installing: { cls: "badge-blue", label: "⚡ USB 批量推送中" },
    completed: { cls: "badge-green", label: "🟢 本批已装齐" },
  };

  const RPA_STATUS_META = {
    running_autofill: { cls: "badge-blue", label: "🤖 RPA 自动填表中" },
    waiting_human_face: { cls: "badge-amber", label: "👤 暂停 · 等真人扫脸" },
    completed: { cls: "badge-green", label: "🟢 本批已全部跑完" },
    paused: { cls: "badge-gray", label: "已暂停" },
  };

  const APK_SLOT_STATUS_META = {
    installed: { cls: "badge-green", label: "🟢 已装" },
    missing: { cls: "badge-red", label: "🔴 缺失" },
    outdated: { cls: "badge-amber", label: "🟡 旧版" },
    not_required: { cls: "badge-gray", label: "⚪ 免装" },
  };

  const PLAT_SHORT_MAP = {
    douyin: "抖音",
    kuaishou: "快手",
    xiaohongshu: "小红",
    taobao: "淘宝",
    tmall: "天猫",
    jd: "京东",
    pinduoduo: "拼多",
    wechat_shop: "微信",
    zhuanzhuan: "转转",
    xianyu: "闲鱼",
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
      deviceInventory: Array.isArray(raw.device_inventory) ? raw.device_inventory : [],
      platformInventoryStats: Array.isArray(raw.platform_inventory_stats) ? raw.platform_inventory_stats : [],
      summary: raw.summary || {
        apk_count: 20,
        platform_pair_count: 10,
        single_suite_mb: 3800,
        saved_wifi_100_gb: 371.1,
        adb_batch_count: 2,
        rpa_template_count: 10,
        rpa_run_count: 2,
        rpa_waiting_human_count: 1,
        total_phones: 15,
        ready_phones_count: 3,
        gap_phones_count: 12,
        total_missing_slots: 0,
        total_outdated_slots: 0,
        total_installed_slots: 0,
        total_required_slots: 0,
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
    if (devApkModalEl) { devApkModalEl.remove(); devApkModalEl = null; devApkModalDevId = ""; }
  }

  function _filterInventory(rows) {
    const q = (invSearch || "").trim().toLowerCase();
    return rows.filter((d) => {
      if (invFilter === "gap" && !(d.gap_count > 0)) return false;
      if (invFilter === "ready" && d.gap_count !== 0) return false;
      if (invFilter === "xiaomi" && d.brand !== "xiaomi") return false;
      if (invFilter === "huawei" && d.brand !== "huawei") return false;
      if (invFilter === "procurement" && d.device_kind !== "procurement_phone") return false;
      if (!q) return true;
      const hay = [
        d.device_code,
        d.brand_model,
        d.custodian_staff,
        ...(d.missing_summary_names || []),
      ].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }

  function _invRowHtml(d, editable) {
    const { esc } = B();
    const progCls = d.gap_count === 0 ? "" : (d.installed_count === 0 ? "is-red" : "is-amber");
    const statusBadge = d.gap_count === 0
      ? `<span class="badge badge-green">🟢 已齐 (${d.installed_count}/${d.required_count})</span>`
      : (d.installed_count === 0
        ? `<span class="badge badge-red">🔴 空机待装 (缺 ${d.gap_count})</span>`
        : `<span class="badge badge-amber">🟡 缺 ${d.gap_count} 款</span>`);

    const tilesHtml = (d.platform_matrix || []).map((pm) => {
      const cli = pm.client || {};
      const mer = pm.merchant || {};
      const cs = cli.install_status || "missing";
      const ms = mer.install_status || "missing";
      const lbl = PLAT_SHORT_MAP[pm.platform_key] || pm.platform_name.slice(0, 2);
      const tip = `${pm.platform_name}｜客(${cli.app_name || ""}): ${cs} · 商(${mer.app_name || ""}): ${ms}`;
      return `
        <button type="button" class="lc-plat-chip" data-lc-inspect-dev="${esc(d.phone_device_id)}" title="${esc(tip)}">
          <span>${esc(lbl)}</span>
          <span class="lc-plat-dots">
            <span class="lc-dot st-${esc(cs)}" title="客户端"></span>
            <span class="lc-dot st-${esc(ms)}" title="商家端"></span>
          </span>
        </button>
      `;
    }).join("");

    let gapDesc = `<span class="badge badge-green">✔ 所需双端全部就绪</span>`;
    if (d.gap_count > 0) {
      const shown = (d.missing_summary_names || []).slice(0, 4).join("、");
      const more = (d.missing_summary_names || []).length > 4 ? ` 等${d.missing_summary_names.length}款` : "";
      gapDesc = `
        <div style="font-size:12px;color:var(--ink-primary);line-height:1.45;">${esc(shown)}${esc(more)}</div>
        <span class="cell-sub">约 ${d.gap_mb} MB${d.not_required_count > 0 ? ` · 含${d.not_required_count}款商家免装` : ""}</span>
      `;
    } else if (d.not_required_count > 0) {
      gapDesc = `<span class="badge badge-green">✔ 已齐</span><span class="cell-sub">采购机免装商家 ${d.not_required_count} 款</span>`;
    }

    const primaryAction = d.gap_count > 0 && editable
      ? `<button type="button" class="btn btn-primary btn-xs" data-lc-fill-dev="${esc(d.phone_device_id)}">⚡ 补装 ${d.gap_count} 款</button>`
      : `<button type="button" class="btn btn-outline btn-xs" data-lc-inspect-dev="${esc(d.phone_device_id)}">点检详情</button>`;

    return `
      <tr>
        <td style="min-width:155px;">
          <div><strong>${esc(d.device_code)}</strong> · ${d.brand === "huawei" ? "华为" : "小米"}</div>
          <span class="cell-sub">${esc(d.custodian_staff)}${d.device_kind === "procurement_phone" ? " · 采购机" : ""} · ${esc(String(d.brand_model || "").split("(")[0].trim())}</span>
        </td>
        <td style="min-width:138px;">
          ${statusBadge}
          <div class="lc-prog-wrap"><div class="lc-prog-bar ${progCls}" style="width:${d.completion_pct}%"></div></div>
          <span class="cell-sub">完成度 ${d.completion_pct}%${d.outdated_count > 0 ? ` · 含旧版 ${d.outdated_count}` : ""}</span>
        </td>
        <td>
          <div class="lc-matrix-grid">${tilesHtml}</div>
        </td>
        <td style="max-width:230px;">${gapDesc}</td>
        <td style="white-space:nowrap;">
          <div style="display:flex;align-items:center;gap:6px;">
            ${primaryAction}
            ${d.gap_count > 0 && editable ? `<button type="button" class="btn btn-outline btn-xs" data-lc-inspect-dev="${esc(d.phone_device_id)}">点检</button>` : ""}
          </div>
        </td>
      </tr>
    `;
  }

  function renderDeviceInventoryTableHtml(lc, editable) {
    const rows = _filterInventory(lc.deviceInventory || []);
    if (!rows.length) {
      return `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--ink-muted);">当前筛选条件暂无匹配的手机设备</td></tr>`;
    }
    return rows.map((d) => _invRowHtml(d, editable)).join("");
  }

  function renderDeviceInventoryTab(oc) {
    const { esc } = B();
    const lc = getLC(oc);
    const s = lc.summary || {};
    const editable = canEdit();
    const devs = lc.deviceInventory || [];
    const totalGaps = Number(s.total_missing_slots || 0) + Number(s.total_outdated_slots || 0);
    const gapPhoneCnt = devs.filter((d) => d.gap_count > 0).length;
    const readyPhoneCnt = devs.filter((d) => d.gap_count === 0).length;
    const xmCnt = devs.filter((d) => d.brand === "xiaomi").length;
    const hwCnt = devs.filter((d) => d.brand === "huawei").length;
    const procCnt = devs.filter((d) => d.device_kind === "procurement_phone").length;

    const platStatsRows = (lc.platformInventoryStats || []).map((ps) => `
      <tr>
        <td><strong>${esc(ps.platform_name)}</strong></td>
        <td>${esc(ps.client_app_name)} <span class="cell-sub">已装 ${ps.client_installed} / 缺 ${ps.client_missing}</span></td>
        <td>${esc(ps.merchant_app_name)} <span class="cell-sub">已装 ${ps.merchant_installed} / 缺 ${ps.merchant_missing}</span></td>
        <td><span class="badge ${ps.both_ready_phones === ps.total_required_phones ? "badge-green" : "badge-amber"}">${ps.both_ready_phones} / ${ps.total_required_phones} 台双端齐备</span></td>
      </tr>
    `).join("");

    return `
      <div class="vc-pipeline-wrap">
        <details class="oc-prereq-fold" style="margin-bottom:14px;">
          <summary>📋 台账统筹规则：一机一档跟踪 20 款双端 APK，缺什么只补什么 · 补装批次完成后自动标绿 ▸</summary>
          <div class="vc-mini-fold-body" style="padding-top:8px;">
            每台物理工作机对应 10 大电商平台客户端 + 商家端共 20 个安装槽位（采购专用机仅需买家端与支付宝，其余商家端自动标为「免装」）。插入 USB 数据线离线盘点后，可直接点击单台「⚡ 补装 N 款」或顶部「⚡ 一键补齐全部缺装机」，系统自动生成仅含缺失/旧版包的 ADB 批单；在「3. APK与ADB」将该批单点完成，对应手机槽位自动标绿。
          </div>
        </details>

        <div class="lc-inv-kpis">
          <div class="lc-kpi-card">
            <span class="lc-kpi-lbl">纳管工作手机</span>
            <span class="lc-kpi-val">${s.total_phones || devs.length} 台</span>
            <span class="lc-kpi-sub">小米 ${xmCnt} 台 · 华为 ${hwCnt} 台</span>
          </div>
          <div class="lc-kpi-card is-green">
            <span class="lc-kpi-lbl">软件已装齐就绪</span>
            <span class="lc-kpi-val">${readyPhoneCnt} 台</span>
            <span class="lc-kpi-sub">已装 ${s.total_installed_slots || 0} / ${s.total_required_slots || 0} 必需槽位</span>
          </div>
          <div class="lc-kpi-card is-amber">
            <span class="lc-kpi-lbl">有缺装 / 待升级手机</span>
            <span class="lc-kpi-val">${gapPhoneCnt} 台</span>
            <span class="lc-kpi-sub">待补装后方可执行全平台 RPA</span>
          </div>
          <div class="lc-kpi-card ${totalGaps > 0 ? "is-red" : "is-green"}">
            <span class="lc-kpi-lbl">累计待补软件包次</span>
            <span class="lc-kpi-val">${totalGaps} 个</span>
            <span class="lc-kpi-sub">缺装 ${s.total_missing_slots || 0} · 旧版待升 ${s.total_outdated_slots || 0}</span>
          </div>
        </div>

        <div class="lc-inv-toolbar">
          <div class="pills-row">
            <button type="button" class="fchip ${invFilter === "ALL" ? "on" : ""}" data-lc-inv-filter="ALL">全部 (${devs.length})</button>
            <button type="button" class="fchip ${invFilter === "gap" ? "on" : ""}" data-lc-inv-filter="gap">🔴 有缺装 (${gapPhoneCnt})</button>
            <button type="button" class="fchip ${invFilter === "ready" ? "on" : ""}" data-lc-inv-filter="ready">🟢 已装齐 (${readyPhoneCnt})</button>
            <button type="button" class="fchip ${invFilter === "xiaomi" ? "on" : ""}" data-lc-inv-filter="xiaomi">小米 (${xmCnt})</button>
            <button type="button" class="fchip ${invFilter === "huawei" ? "on" : ""}" data-lc-inv-filter="huawei">华为 (${hwCnt})</button>
            <button type="button" class="fchip ${invFilter === "procurement" ? "on" : ""}" data-lc-inv-filter="procurement">采购机 (${procCnt})</button>
          </div>
          <div class="lc-inv-actions">
            <input id="lc-inv-search" type="search" class="input-control" style="width:200px;" value="${esc(invSearch)}" placeholder="搜设备码、保管人、缺包名..." />
            ${editable ? `<button type="button" class="btn btn-outline btn-xs" data-lc-scan-all="1">🔄 USB 盘点全部</button>` : ""}
            ${editable && totalGaps > 0 ? `<button type="button" class="btn btn-primary btn-xs" data-lc-fill-all="1">⚡ 一键补齐全部缺装机</button>` : ""}
          </div>
        </div>

        <div class="table-wrap" style="margin-bottom:16px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>手机 / 保管人</th>
                <th>装机进度</th>
                <th>10 大平台双端全景（左点=客 · 右点=商 · 绿齐/红缺/黄旧/灰免）</th>
                <th>缺装 / 待升级软件</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="lc-inv-tbody">${renderDeviceInventoryTableHtml(lc, editable)}</tbody>
          </table>
        </div>

        <details class="oc-prereq-fold">
          <summary>📊 按软件维度统计：10 大平台双端缺装排行（点开看各平台多少台缺客/缺商）▸</summary>
          <div class="table-wrap" style="margin-top:10px;">
            <table class="data-table">
              <thead><tr><th>电商平台</th><th>客户端 App 安装情况</th><th>商家端 App 安装情况</th><th>双端同时就绪设备</th></tr></thead>
              <tbody>${platStatsRows}</tbody>
            </table>
          </div>
        </details>
      </div>
    `;
  }

  function _renderDeviceApkModalBody(devId) {
    const { esc } = B();
    const lc = getLC();
    const editable = canEdit();
    const d = lc.deviceInventory.find((x) => x.phone_device_id === devId);
    if (!d) return;

    const statusBadge = d.gap_count === 0
      ? `<span class="badge badge-green">🟢 ${d.installed_count}/${d.required_count} 已装齐</span>`
      : `<span class="badge badge-amber">🟡 已装 ${d.installed_count}/${d.required_count} · 缺 ${d.gap_count} 款</span>`;

    const slotCell = (slot) => {
      if (!slot) return "-";
      const stMeta = APK_SLOT_STATUS_META[slot.install_status] || APK_SLOT_STATUS_META.missing;
      const verText = slot.install_status === "installed"
        ? `v${esc(slot.installed_version || slot.target_version)}`
        : (slot.install_status === "outdated"
          ? `现 v${esc(slot.installed_version || "?")} → 目标 v${esc(slot.target_version)}`
          : (slot.install_status === "not_required" ? "当前机型无需安装" : `未装（仓库 v${esc(slot.target_version)} · ${slot.size_mb}MB）`));

      let actions = "";
      if (editable) {
        const nextBtn = slot.install_status === "installed"
          ? `<button type="button" class="btn btn-outline btn-xs" data-lc-slot-toggle="missing" data-lc-dev="${esc(d.phone_device_id)}" data-lc-apk="${esc(slot.apk_key)}">改标缺失</button>`
          : `<button type="button" class="btn btn-primary btn-xs" data-lc-slot-toggle="installed" data-lc-dev="${esc(d.phone_device_id)}" data-lc-apk="${esc(slot.apk_key)}">标为已装</button>`;
        const exemptBtn = slot.install_status === "not_required"
          ? `<button type="button" class="btn btn-outline btn-xs" data-lc-slot-toggle="missing" data-lc-dev="${esc(d.phone_device_id)}" data-lc-apk="${esc(slot.apk_key)}">恢复必需</button>`
          : `<button type="button" class="btn btn-outline btn-xs" data-lc-slot-toggle="not_required" data-lc-dev="${esc(d.phone_device_id)}" data-lc-apk="${esc(slot.apk_key)}">免装</button>`;
        actions = `<div class="lc-apk-cell-actions">${nextBtn}${exemptBtn}</div>`;
      }

      return `
        <div class="lc-apk-cell">
          <div class="lc-apk-cell-top">
            <strong>${esc(slot.app_name)}</strong>
            <span class="badge ${stMeta.cls}">${stMeta.label}</span>
          </div>
          <span class="cell-sub mono">${verText}</span>
          ${actions}
        </div>
      `;
    };

    devApkModalEl.innerHTML = `
      <div class="vc-modal-shell vc-route-modal" style="width:min(1040px,94vw);">
        <div class="vc-modal-head">
          <div>
            <h2>📱 ${esc(d.device_code)} · 20 款双端软件装机点检台账 ${statusBadge}</h2>
            <div class="cell-sub">${esc(d.brand_model)} · 保管人：${esc(d.custodian_staff)} · 最近盘点：${esc(d.last_scanned_at || "刚刚")}</div>
          </div>
          <div class="vc-modal-head-right">
            ${editable && d.gap_count > 0 ? `<button type="button" class="btn btn-primary btn-xs" data-lc-modal-fill="${esc(d.phone_device_id)}">⚡ 只补装缺失 ${d.gap_count} 款</button>` : ""}
            ${editable ? `<button type="button" class="btn btn-outline btn-xs" data-lc-modal-scan="${esc(d.phone_device_id)}">🔄 USB 盘点本机</button>` : ""}
            <button type="button" class="btn btn-outline btn-xs" data-lc-close-modal="1">✕</button>
          </div>
        </div>
        ${d.adb_gap_script ? `
          <details class="oc-prereq-fold" style="margin-bottom:12px;">
            <summary>⌨️ 展开复制本机仅缺失 ${d.gap_count} 款包的 ADB 精准补装命令 ▸</summary>
            <pre class="vc-mini-fold-body mono" style="white-space:pre-wrap;margin:8px 0 0;">${esc(d.adb_gap_script)}</pre>
          </details>
        ` : ""}
        <div class="table-wrap" style="max-height:58vh;overflow:auto;">
          <table class="data-table">
            <thead><tr><th style="width:130px;">平台</th><th>客户端 APK（逛店/养号）</th><th>商家端 APK（开店/经营）</th></tr></thead>
            <tbody>
              ${(d.platform_matrix || []).map((pm) => `
                <tr>
                  <td><strong>${esc(pm.platform_name)}</strong></td>
                  <td>${slotCell(pm.client)}</td>
                  <td>${slotCell(pm.merchant)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openDeviceApkModal(deviceId) {
    closeModals();
    devApkModalDevId = deviceId;
    devApkModalEl = document.createElement("div");
    devApkModalEl.className = "vc-modal-backdrop";
    _renderDeviceApkModalBody(deviceId);
    document.body.appendChild(devApkModalEl);

    devApkModalEl.addEventListener("click", async (e) => {
      if (e.target === devApkModalEl || e.target.closest("[data-lc-close-modal]")) {
        closeModals();
        return;
      }
      const toggleBtn = e.target.closest("[data-lc-slot-toggle]");
      if (toggleBtn) {
        try {
          await B().apiCall("/api/opening-center/device-apk/toggle", "POST", {
            phone_device_id: toggleBtn.getAttribute("data-lc-dev"),
            apk_key: toggleBtn.getAttribute("data-lc-apk"),
            target_status: toggleBtn.getAttribute("data-lc-slot-toggle"),
          });
          B().toast("已更新单机软件状态", "success");
          await B().reloadData();
          B().renderCurrentView();
          if (devApkModalEl && devApkModalDevId) _renderDeviceApkModalBody(devApkModalDevId);
        } catch (err) {
          B().toast(err.message || "更新失败", "error");
        }
        return;
      }
      const scanBtn = e.target.closest("[data-lc-modal-scan]");
      if (scanBtn) {
        try {
          const res = await B().apiCall("/api/opening-center/device-apk/scan", "POST", {
            phone_device_id: scanBtn.getAttribute("data-lc-modal-scan"),
          });
          B().toast(`本机 USB 离线盘点完成（当前缺口 ${res.total_gaps} 款）`, "success");
          await B().reloadData();
          B().renderCurrentView();
          if (devApkModalEl && devApkModalDevId) _renderDeviceApkModalBody(devApkModalDevId);
        } catch (err) {
          B().toast(err.message || "盘点失败", "error");
        }
        return;
      }
      const fillBtn = e.target.closest("[data-lc-modal-fill]");
      if (fillBtn) {
        try {
          const res = await B().apiCall("/api/opening-center/device-apk/fill-gaps", "POST", {
            phone_device_id: fillBtn.getAttribute("data-lc-modal-fill"),
          });
          B().toast(`已生成精准补装批次：${res.gap_slots} 款缺口包（在「3. APK与ADB」推进完成即自动标绿）`, "success");
          closeModals();
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "生成补装任务失败", "error");
        }
      }
    });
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
                ${(() => {
                  const invMap = {};
                  (lc.deviceInventory || []).forEach((di) => { invMap[di.phone_device_id] = di; });
                  return phones.map((ph) => {
                    const inv = invMap[ph.id];
                    const readySuffix = inv
                      ? (inv.gap_count === 0 ? ` · ${inv.installed_count}/${inv.required_count}已齐` : ` · 缺${inv.gap_count}款`)
                      : "";
                    return `<option value="${esc(ph.id)}">${esc(ph.device_code)} · ${esc(String(ph.brand_model || "").split("(")[0].trim())}${esc(readySuffix)}</option>`;
                  }).join("");
                })()}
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
    document.addEventListener("input", (e) => {
      if (e.target && e.target.id === "lc-inv-search") {
        invSearch = e.target.value || "";
        const tbody = document.getElementById("lc-inv-tbody");
        if (tbody) {
          tbody.innerHTML = renderDeviceInventoryTableHtml(getLC(), canEdit());
        }
      }
    });
    document.addEventListener("click", async (e) => {
      const fBtn = e.target.closest("[data-lc-inv-filter]");
      if (fBtn) {
        invFilter = fBtn.getAttribute("data-lc-inv-filter") || "ALL";
        B().renderCurrentView();
        return;
      }
      const inspBtn = e.target.closest("[data-lc-inspect-dev]");
      if (inspBtn) {
        openDeviceApkModal(inspBtn.getAttribute("data-lc-inspect-dev") || "");
        return;
      }
      const fillDevBtn = e.target.closest("[data-lc-fill-dev]");
      if (fillDevBtn) {
        try {
          const res = await B().apiCall("/api/opening-center/device-apk/fill-gaps", "POST", {
            phone_device_id: fillDevBtn.getAttribute("data-lc-fill-dev"),
          });
          B().toast(`已生成精准补装批单：${res.gap_slots} 款缺口包（在「3. APK与ADB」推进完成即自动标绿）`, "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "下发补装失败", "error");
        }
        return;
      }
      if (e.target.closest("[data-lc-fill-all]")) {
        try {
          const res = await B().apiCall("/api/opening-center/device-apk/fill-gaps", "POST", {
            scope: "ALL_GAPS",
          });
          B().toast(`已统筹 ${res.device_count} 台缺装机生成精准补装批单（共 ${res.gap_slots} 包次）`, "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "一键补齐失败", "error");
        }
        return;
      }
      if (e.target.closest("[data-lc-scan-all]")) {
        try {
          const res = await B().apiCall("/api/opening-center/device-apk/scan", "POST", {
            phone_device_id: "ALL",
          });
          B().toast(`USB 离线盘点 ${res.scanned_phones} 台手机完成（累计缺口 ${res.total_gaps} 个）`, "success");
          await B().reloadData();
          B().renderCurrentView();
        } catch (err) {
          B().toast(err.message || "盘点失败", "error");
        }
        return;
      }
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
          const res = await B().apiCall("/api/opening-center/adb/batch-status", "POST", {
            batch_id: adbStepBtn.getAttribute("data-lc-adb-step"),
          });
          B().toast(res.synced_slots ? `批单已装齐，自动同步点亮 ${res.synced_slots} 个软件槽位` : "已推进 ADB 装机状态", "success");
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
    renderDeviceInventoryTab,
    renderApkAdbTab,
    renderRpaRegisterTab,
    bindOpeningLifecycleEvents,
    openAdbBatchModal,
    openRpaLaunchModal,
    openDeviceApkModal,
  };
})();
