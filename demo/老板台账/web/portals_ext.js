/* 锚点中控 v5 · 三端协同（老板端 / 主管端 / 员工端）+ 5 步极速开店闭环 + AdsPower 免明文 Authenticator 领用台 */
(function () {
  "use strict";

  function B() {
    return window.LedgerBridge;
  }

  const FAST_5_STEPS = [
    {
      id: "step1",
      num: 1,
      shortTitle: "准备资料",
      title: "准备资料（执照/身份证/手机号）",
      xp: 100,
      estMin: "2分钟",
      fullSeekSec: 49,
      videos: ["ch02.mp4", "ch03.mp4", "ch05.mp4", "ch04.mp4"],
      supplements: [],
      goal: "先把开店必备的 3 样基础证件齐备，免得做到一半发现缺号卡又返工。",
      actions: [
        "核对营业执照正副本清晰照、委托人身份证正反面",
        "确认本号已绑定好专用手机卡（可收验证码）",
        "确认本次开店使用的主体编号与运营负责人",
      ],
      tipKey: "entity_4shop",
      legacyCodes: ["A01", "A02", "A03", "A04", "S01", "S02", "S03", "S04"],
    },
    {
      id: "step2",
      num: 2,
      shortTitle: "企支绑卡",
      title: "开企业支付宝并绑卡",
      xp: 150,
      estMin: "5分钟",
      fullSeekSec: 417,
      videos: ["ch09.mp4", "ch08.mp4", "ch13.mp4", "ch14.mp4"],
      supplements: ["sup01.mp4", "sup02.mp4"],
      goal: "打通资金收款通道，绑好银行卡即可直接继续开店（无需等次日流水测试）。",
      actions: [
        "用委托人个人支付宝扫码发起企业支付宝开户",
        "填写执照信息并完成对公/法人银行卡绑定",
        "确认主资金池或因公采购扣款归属（选填，不锁后续步骤）",
      ],
      tipKey: "corporate_pay",
      legacyCodes: ["B05", "B06", "B07", "B08", "B09", "C10", "C11", "C12", "D13", "D14", "D15", "S05", "S06"],
    },
    {
      id: "step3",
      num: 3,
      shortTitle: "店铺认证",
      title: "开闲鱼/平台店铺认证",
      xp: 150,
      estMin: "4分钟",
      fullSeekSec: 482,
      videos: ["ch10.mp4", "ch11.mp4", "ch12.mp4"],
      supplements: [],
      goal: "完成平台注册与实名/执照认证，拿到可以上架商品的店铺身份。",
      actions: [
        "按对应平台入口登录账号并提交企业执照或实名认证",
        "配置好店铺头像、昵称与退货/售后基础设置",
        "确认结算方式指向已准备好的企业收款账号",
      ],
      tipKey: "dual_track_gate",
      legacyCodes: ["S07", "S08", "S09", "S10", "S11", "S12"],
    },
    {
      id: "step4",
      num: 4,
      shortTitle: "绑专窗IP",
      title: "绑 1 个 AdsPower 专窗 + 独享家宽 IP（1 家宽 = 1 窗口）",
      xp: 200,
      estMin: "5分钟",
      fullSeekSec: 272,
      videos: ["ch06.mp4", "ch07.mp4", "ch15.mp4"],
      supplements: ["sup03.mp4", "sup04.mp4"],
      goal: "严格执行：1 条家宽返代 IP 只给 1 个浏览器窗口使用（窗内可放淘宝/小红书/闲鱼等不同平台各 1 店，严禁跨窗口或同平台多店）。",
      actions: [
        "1 条家宽只绑 1 个浏览器窗口：新购 1 条 ¥10 家宽配 1 个专窗（≤50号/台）",
        "窗内可跨平台各开 1 店（淘宝+小红书+闲鱼），严禁同窗口放 2 家同平台店铺",
        "把登录账号与 Google 6 位动态口令同步进专窗（员工免看明文）",
      ],
      tipKey: "proxy_reuse",
      legacyCodes: ["S13", "S14", "S15"],
    },
    {
      id: "step5",
      num: 5,
      shortTitle: "上架开卖",
      title: "发第 1 个商品直接开卖",
      xp: 300,
      estMin: "3分钟",
      fullSeekSec: 912,
      videos: ["ch18.mp4", "ch17.mp4", "ch16.mp4", "ch19.mp4"],
      supplements: [],
      goal: "当天发布首条商品并登记店铺主页与在卖商品，完成开店闭环！",
      actions: [
        "抄同行高转化主图/文案并洗价洗图（AI 工作流走赛马槽）",
        "发布第 1 个商品上线接单，拿到店铺分享网址",
        "在「账号矩阵」顺手登记本店卖什么 + 店铺主页链接",
      ],
      tipKey: "account_finance_slot",
      legacyCodes: ["S16", "S17", "S18"],
    },
  ];
  const QUEST_TOTAL_XP = FAST_5_STEPS.reduce((acc, s) => acc + s.xp, 0);

  function isQuestSoundEnabled() {
    const { state } = B();
    if (typeof state.questSoundOn !== "boolean") {
      try {
        state.questSoundOn = localStorage.getItem("quest_sound_on") !== "0";
      } catch (_) {
        state.questSoundOn = true;
      }
    }
    return state.questSoundOn;
  }

  function playQuestTone(kind = "tick") {
    if (!isQuestSoundEnabled()) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = B().state._questAudioCtx || new Ctx();
      B().state._questAudioCtx = ctx;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const seq =
        kind === "victory"
          ? [523.25, 659.25, 783.99, 1046.5]
          : kind === "stage_clear"
          ? [523.25, 659.25, 783.99]
          : [620];
      const stepDur = kind === "tick" ? 0.06 : 0.085;
      seq.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === "tick" ? "triangle" : "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * stepDur;
        gain.gain.setValueAtTime(0.08, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + stepDur + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + stepDur + 0.09);
      });
    } catch (_) {}
  }

  function spawnQuestConfetti(hostEl, count = 22) {
    if (!hostEl) return;
    try {
      const wrap = document.createElement("div");
      wrap.className = "quest-confetti-burst";
      const colors = ["#58cc02", "#1cb0f6", "#ffc800", "#ff9600", "#ce82ff", "#ff4b4b"];
      for (let i = 0; i < count; i++) {
        const piece = document.createElement("span");
        piece.className = "quest-confetti-piece";
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 60 + Math.random() * 140;
        piece.style.setProperty("--tx", `${Math.round(Math.cos(angle) * dist)}px`);
        piece.style.setProperty("--ty", `${Math.round(Math.sin(angle) * dist - 40)}px`);
        piece.style.setProperty("--rot", `${Math.round(Math.random() * 540 - 270)}deg`);
        piece.style.background = colors[i % colors.length];
        wrap.appendChild(piece);
      }
      hostEl.appendChild(wrap);
      setTimeout(() => {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 900);
    } catch (_) {}
  }

  function resolveTutorialVideo(slug) {
    const vlib = (B().state.boot && B().state.boot.tutorial_video_library) || {};
    if (slug === "full.mp4" && vlib.full_video) return vlib.full_video;
    if (slug === "emp_portal_guide.mp4" && vlib.emp_portal_guide) return vlib.emp_portal_guide;
    const hitChap = (vlib.chapters || []).find((c) => c.slug === slug);
    if (hitChap) return hitChap;
    const hitSup = (vlib.supplements || []).find((s) => s.slug === slug);
    if (hitSup) return hitSup;
    return {
      slug,
      title: `开店分集短片 · ${slug}`,
      duration: "01:00",
      stream_url: `/api/media/tutorial/${slug}`,
      available: true,
    };
  }

  function ensureQuestStore() {
    const { state } = B();
    if (!state.fastOnboardingQuest) {
      try {
        state.fastOnboardingQuest = JSON.parse(localStorage.getItem("fast_onboarding_quest_v2") || "{}");
      } catch (_) {
        state.fastOnboardingQuest = {};
      }
    }
    return state.fastOnboardingQuest;
  }

  function saveQuestStore() {
    try {
      localStorage.setItem("fast_onboarding_quest_v2", JSON.stringify(ensureQuestStore()));
    } catch (_) {}
  }

  function ensureCaseQuest(caseObj, allSteps = null) {
    const store = ensureQuestStore();
    if (!store[caseObj.id]) {
      const done = {};
      const subChecks = {};
      if (caseObj.status === "completed") {
        FAST_5_STEPS.forEach((fs) => {
          done[fs.id] = true;
          (fs.actions || []).forEach((_, idx) => { subChecks[`${fs.id}_${idx}`] = true; });
        });
      } else {
        let contiguous = 0;
        if (allSteps && allSteps.length > 0) {
          const doneSet = new Set(allSteps.filter((s) => s.step_state === "approved" || s.step_state === "skipped").map((s) => s.step_code));
          const present = new Set(allSteps.map((s) => s.step_code));
          for (const fs of FAST_5_STEPS) {
            const matched = fs.legacyCodes.filter((c) => present.has(c));
            const ok = matched.length > 0 && matched.every((c) => doneSet.has(c));
            if (ok) contiguous += 1;
            else break; // 必须连续前置完成，杜绝“第1步绿/第2步空/第3步绿”的错乱
          }
        }
        if (contiguous === 0 && caseObj.total_steps && caseObj.done_steps) {
          contiguous = Math.min(4, Math.floor((caseObj.done_steps / caseObj.total_steps) * 5));
        }
        for (let i = 0; i < contiguous; i++) {
          const fs = FAST_5_STEPS[i];
          done[fs.id] = true;
          (fs.actions || []).forEach((_, idx) => { subChecks[`${fs.id}_${idx}`] = true; });
        }
      }
      const firstUndone = FAST_5_STEPS.findIndex((fs) => !done[fs.id]);
      store[caseObj.id] = {
        done,
        skipped: {},
        subChecks,
        activeNum: firstUndone === -1 ? 6 : firstUndone + 1,
      };
    } else if (!store[caseObj.id].subChecks) {
      store[caseObj.id].subChecks = {};
    }
    return store[caseObj.id];
  }

  function getFast5Quest(caseObj, allSteps = null) {
    const q = ensureCaseQuest(caseObj, allSteps);
    const doneMap = q.done || {};
    const skipMap = q.skipped || {};
    const subMap = q.subChecks || {};
    const firstPending = FAST_5_STEPS.find((fs) => !doneMap[fs.id] && !skipMap[fs.id]);
    const firstPendingNum = firstPending ? firstPending.num : 6;
    const allFinished = FAST_5_STEPS.every((fs) => Boolean(doneMap[fs.id] || skipMap[fs.id]));
    const activeNum = Math.min(6, Math.max(1, Number(q.activeNum || firstPendingNum)));

    let earnedXp = 0;
    const steps = FAST_5_STEPS.map((fs) => {
      const isDone = Boolean(doneMap[fs.id]);
      const skipReason = skipMap[fs.id] || "";
      const isSkipped = !isDone && Boolean(skipReason);
      const subDoneCount = (fs.actions || []).filter((_, idx) => isDone || Boolean(subMap[`${fs.id}_${idx}`])).length;
      if (isDone) earnedXp += fs.xp;
      else earnedXp += subDoneCount * 30;
      const status = fs.num === activeNum
        ? (isDone ? "done" : "current")
        : isDone
        ? "done"
        : isSkipped
        ? "skipped"
        : "upcoming";
      return { ...fs, checked: isDone, isSkipped, skipReason, status, subDoneCount };
    });

    return {
      steps,
      doneCount: steps.filter((s) => s.checked).length,
      skippedCount: steps.filter((s) => s.isSkipped).length,
      activeNum,
      firstPendingNum,
      allFinished,
      earnedXp: Math.min(QUEST_TOTAL_XP, earnedXp),
      totalXp: QUEST_TOTAL_XP,
      subChecks: subMap,
    };
  }

  function getFast5State(caseObj, allSteps = null) {
    return getFast5Quest(caseObj, allSteps).steps;
  }

  function ensureAnomalyState() {
    const { state } = B();
    if (!state.anomalyFilter) {
      state.anomalyFilter = {
        category: "all",
        sub_type: "all",
        severity: "all",
        scope: "all",
        ticket_state: "all",
        q: "",
        page: 1,
        page_size: 20,
      };
    }
    return state.anomalyFilter;
  }

  async function fetchAnomaliesData() {
    const { state, apiCall, renderCurrentView, toast } = B();
    const f = ensureAnomalyState();
    const params = new URLSearchParams({
      category: f.category || "all",
      sub_type: f.sub_type || "all",
      severity: f.severity || "all",
      scope: f.scope || "all",
      ticket_state: f.ticket_state || "all",
      q: f.q || "",
      page: String(f.page || 1),
      page_size: String(f.page_size || 20),
    });
    try {
      const res = await apiCall(`/api/anomalies?${params.toString()}`);
      if (res && res.data) {
        state.anomalyData = res.data;
        renderCurrentView();
      }
    } catch (err) {
      toast("⛔ 拉取异常分类台账失败：" + err.message, "error");
    }
  }

  // ==================== 1. 辅助徽章与格式化 ====================
  function stepStateBadge(st) {
    const map = {
      approved: `<span class="badge badge-green">✓ 已完成</span>`,
      active: `<span class="badge badge-blue">● 当前待办</span>`,
      submitted: `<span class="badge badge-amber">⏳ 待主管审核</span>`,
      rejected: `<span class="badge badge-red">✕ 被打回重交</span>`,
      skipped: `<span class="badge badge-gray">↷ 特批跳过</span>`,
      locked: `<span class="badge badge-gray">🔒 待前序(可预览)</span>`,
    };
    return map[st] || `<span class="badge badge-gray">${B().esc(st)}</span>`;
  }

  function caseSummaryBadge(cs) {
    const { esc } = B();
    if (!cs) {
      return `<span class="badge badge-gray" title="可直接按 5 步极速开店">⚡ 可按 5 步直接开店</span>`;
    }
    const fastList = getFast5State(cs);
    const fastDone = fastList.filter((x) => x.checked).length;
    if (cs.status === "completed" || fastDone === 5) {
      return `<span class="link-chip" data-open-wizard="${esc(cs.id)}" title="点击查看 5 步极速开店清单">✅ 5/5 步已开卖</span>`;
    }
    if (cs.has_rejected) {
      return `<span class="link-chip" style="background:#fff1f2;border-color:#fda4af;color:#be123c;" data-open-wizard="${esc(cs.id)}">🔴 ${fastDone}/5 步 · 需重核</span>`;
    }
    if (cs.has_pending_review) {
      return `<span class="link-chip" style="background:#fffbeb;border-color:#fde68a;color:#92400e;" data-open-wizard="${esc(cs.id)}">🟡 ${fastDone}/5 步 · 可继续推进</span>`;
    }
    return `<span class="link-chip" data-open-wizard="${esc(cs.id)}">🔵 ${fastDone}/5 步 · 点开接着办</span>`;
  }

  function getCaseForTarget(kind, targetId) {
    const cases = (B().state.boot && B().state.boot.onboarding_cases) || [];
    return cases.find((c) => c.target_kind === kind && c.target_id === targetId) || null;
  }

  // ==================== 2. 首屏红→黄→绿「单行可折叠问题与待办条」 ====================
  function renderIssueBox(issues, boxTitle) {
    const { state, esc, renderTriageBar } = B();
    const list = issues || [];
    const redCnt = list.filter((x) => x.level === "red").length;
    const yelCnt = list.filter((x) => x.level === "yellow").length;
    const ca = (state.boot && state.boot.classified_anomalies) || {};
    const caSum = ca.summary || {};

    const bodyHtml = list.length === 0
      ? `<div class="triage-row"><span class="triage-row-text">🟢 当前无需要马上处理的事项</span></div>`
      : list.slice(0, 8).map((it) => {
          let btnAttr = `data-jump-view="${esc(it.jump_view || "overview")}"`;
          if (it.case_id) {
            btnAttr = `data-open-wizard="${esc(it.case_id)}"`;
          } else if (it.jump_view === "sup_authoring" && it.platform) {
            btnAttr = `data-start-author-plat="${esc(it.platform)}"`;
          }
          const btnCls = it.level === "red" ? "btn-danger" : it.level === "yellow" ? "btn-amber" : "btn-outline";
          return `
            <div class="triage-row">
              <div class="triage-row-title">
                <span class="badge ${it.level === "red" ? "badge-red" : it.level === "yellow" ? "badge-amber" : "badge-green"}">${esc(it.category)}</span>
                <span class="triage-row-text" title="${esc(it.detail)}">${esc(it.title)} · ${esc(it.detail)}</span>
              </div>
              <button type="button" class="btn ${btnCls} btn-xs" ${btnAttr}>${esc(it.action_label || "处理 ›")}</button>
            </div>
          `;
        }).join("");

    const triageId = `triage:${state.viewerRole}:${state.view}`;
    return renderTriageBar({
      id: triageId,
      title: `🚦 ${boxTitle || "今日紧急事项"}`,
      tipKey: "gap_radar",
      redCnt,
      yelCnt,
      totalCnt: list.length,
      topHeadline: list[0] ? `${list[0].category}：${list[0].title}` : "全部正常",
      extraRightHtml: caSum.total
        ? `<button type="button" class="btn btn-outline btn-xs" data-jump-anomaly-cat="all">全部异常 (${caSum.total})</button>`
        : "",
      bodyHtml,
    });
  }

  // ==================== 3. 老板端首屏：全维「统筹看缺口」矩阵（镶嵌在 01 总览顶部） ====================
  function renderBossGapTopSection() {
    const { state, esc, qTip, renderFoldCard } = B();
    const go = (state.boot && state.boot.gap_overview) || {};
    const lpRows = (go.lp_gap_rows || []).filter((r) => state.lpFilter === "ALL" || r.legal_person_id === state.lpFilter);
    const cov = go.tutorial_coverage || [];
    const pubCnt = cov.filter((c) => c.has_published).length;
    const missCnt = cov.filter((c) => !c.has_published).length;
    const totalShortage = lpRows.reduce((s, r) => s + (r.total_gap_count || 0), 0);

    const gapCardsHtml = lpRows.map((row) => {
      const dims = Object.entries(row.dimensions || {});
      const platGaps = (row.platform_gaps || []).filter((pg) => pg.target > 0 || pg.ready > 0 || pg.building > 0);
      return `
        <div class="gap-lp-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div class="op-btns">
              <strong style="font-size:14px;">👤 委托客户托管统筹：${esc(row.legal_person_name)}</strong>
              ${row.total_gap_count > 0
                ? `<span class="badge badge-red">待补总缺口 ${row.total_gap_count} 项</span>`
                : `<span class="badge badge-green">✓ 标准配额已满编</span>`}
              <span class="cell-sub">${esc(row.notes || "")}</span>
            </div>
            <div class="op-btns">
              <button type="button" class="btn btn-primary btn-xs" data-open-dispatch-modal="${esc(row.legal_person_id)}">+ 按缺口派发开店单</button>
            </div>
          </div>

          <div class="gap-dim-grid">
            ${dims.map(([dk, dm]) => `
              <div class="gap-dim-box ${dm.gap > 0 ? "has-gap" : ""}">
                <span class="gap-dim-label">${esc(dm.label)}</span>
                <div class="gap-dim-nums mono">
                  <strong style="font-size:15px;color:${dm.gap > 0 ? "var(--red-ink)" : "var(--green)"};">${dm.ready}${dm.building ? `+${dm.building}建` : ""} / ${dm.target}</strong>
                  <span class="badge ${dm.gap > 0 ? "badge-red" : "badge-green"}">${dm.gap > 0 ? `缺 ${dm.gap}` : "齐"}</span>
                </div>
              </div>
            `).join("")}
          </div>

          <div class="gap-plat-strip">
            <span class="cell-sub" style="font-weight:700;align-self:center;">各平台目标/就绪/在建/缺口：</span>
            ${platGaps.map((pg) => `
              <div class="gap-plat-chip ${pg.gap > 0 ? "shortage" : pg.building > 0 ? "building" : ""}">
                <strong>${esc(pg.platform_label)}</strong>
                <span class="mono">${pg.ready}成${pg.building ? `·${pg.building}建` : ""}/${pg.target}标</span>
                ${pg.gap > 0 ? `<span class="badge badge-red">缺${pg.gap}</span>` : `<span class="badge badge-green">达标</span>`}
                ${!pg.has_tutorial ? `<span class="badge badge-amber" title="主管尚未发布该平台教程">无教程</span>` : ""}
                ${pg.gap > 0 ? `<button type="button" class="btn btn-outline btn-xs" data-quick-dispatch-lp="${esc(row.legal_person_id)}" data-quick-dispatch-plat="${esc(pg.platform)}">派单</button>` : ""}
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }).join("");

    const covHtml = `
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${cov.map((c) => `
          <div class="gap-plat-chip ${c.has_published ? "" : "shortage"}">
            <strong>${esc(c.label)}</strong>
            ${c.has_published
              ? `<span class="badge badge-green">✓ ${c.step_count}步教程 (${esc(c.version)})</span>`
              : c.pending_status === "pending_boss"
              ? `<span class="badge badge-purple">⏳ 待老板终审 (${c.step_count}步)</span>`
              : `<span class="badge badge-red">缺教程</span>`}
          </div>
        `).join("")}
      </div>
    `;

    return `
      ${renderIssueBox(go.issues || [], "老板统筹 · 首屏红黄绿问题与缺口行动箱")}

      ${renderFoldCard({
        id: "boss:gap_matrix",
        title: `📊 全维缺口自动统筹表（客户受托基建缺口 + 13平台建店缺口 + 教程缺口）`,
        tipKey: "gap_radar",
        variant: totalShortage > 0 ? "warn" : "",
        pillsHtml: `
          <span class="badge ${totalShortage > 0 ? "badge-red" : "badge-green"}">${totalShortage > 0 ? `净缺口 ${totalShortage} 项` : "全满编"}</span>
          <span class="badge badge-blue">已上线教程 ${pubCnt}/${cov.length}</span>
          ${missCnt > 0 ? `<span class="badge badge-amber">${missCnt} 个平台待主管补教程</span>` : ""}
        `,
        actionHtml: `<button type="button" class="btn btn-outline btn-xs" data-jump-view="onboarding_hub">进入开店全流程监控 →</button>`,
        padded: true,
        bodyHtml: `
          ${gapCardsHtml}
          <div style="margin-top:8px;">
            <div style="font-weight:700;margin-bottom:6px;">📚 企业支付宝 + 13 类业务平台标准教程覆盖度（无教程平台禁止盲目派单）：</div>
            ${covHtml}
          </div>
        `
      })}
    `;
  }

  // ==================== 4. 老板端视图 02：5 步极速开店总览（多维透视 + 分页） ====================
  function renderBossOnboardingHub() {
    const {
      state, esc, qTip, matchLP, matchSearch, renderRowActions,
      getViewDim, buildLedgerLinkIndex, dimMatchSearch, renderLedgerDimBar, renderGroupedOrPagedRows,
    } = B();
    const idx = buildLedgerLinkIndex(state.boot);
    const dim = getViewDim("onboarding_hub", { status: "active" });
    const allCases = ((state.boot && state.boot.onboarding_cases) || []).filter(
      (k) => matchLP(k.legal_person_id) && matchSearch(k)
    );

    const activeCases = allCases.filter((c) => c.status !== "completed");
    const completedCases = allCases.filter((c) => c.status === "completed");
    const warnCases = allCases.filter((c) => c.has_rejected);

    const entOpts = (state.boot.business_entities || []).map((e) => ({ value: e.id, label: e.entity_code }));
    const entName = (bid) => {
      const e = idx.entById[bid];
      return e ? `${e.entity_code} · ${(e.entity_name || "").replace(/^杭州市?/, "")}` : "独立非执照";
    };

    const filtered = allCases.filter((k) => {
      if (dim.status === "active" && k.status === "completed") return false;
      if (dim.status === "completed" && k.status !== "completed") return false;
      if (dim.status === "warn" && !k.has_rejected) return false;
      if (dim.staff !== "ALL" && (k.assigned_staff || "未分配") !== dim.staff) return false;
      if (dim.admin !== "ALL" && (k.supervisor_staff || "周安") !== dim.admin) return false;
      if (dim.entity !== "ALL" && (k.business_entity_id || "") !== dim.entity) return false;
      return dimMatchSearch(k, dim.q, [entName(k.business_entity_id)]);
    });

    const renderCasesLobby = (rows) => {
      if ((state.onboardBossViewMode || "cards") === "table") {
        return `
          <div class="panel-card"><div class="table-wrap">
            <table class="ledger-table">
              <thead>
                <tr>
                  <th>任务对象</th>
                  <th>类型与归属</th>
                  <th>负责员工 / 主管</th>
                  <th>闯关进度</th>
                  <th>当前关卡状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((k) => {
                  const quest = getFast5Quest(k);
                  const fDone = quest.doneCount;
                  const fPct = Math.round((fDone / 5) * 100);
                  const curStep = quest.steps.find((s) => s.num === quest.activeNum) || quest.steps[4];
                  return `
                    <tr class="${k.has_rejected ? "row-danger" : ""}">
                      <td><strong>${esc(k.case_title)}</strong><span class="cell-sub">${esc(entName(k.business_entity_id))}</span></td>
                      <td><span class="badge badge-gray">${k.target_kind === "alipay" ? "💳 企业支付宝" : "🐟 平台店铺"}</span></td>
                      <td><strong>${esc(k.assigned_staff)}</strong><span class="cell-sub">主管：${esc(k.supervisor_staff || "周安")}</span></td>
                      <td>
                        <div class="quest-pip-row" title="已完成 ${fDone}/5 关 · ${quest.earnedXp} XP">
                          ${quest.steps.map((s) => `<span class="quest-pip is-${s.status}">${s.checked ? "✓" : s.num}</span>`).join("")}
                          <span class="mono" style="font-size:11px;margin-left:4px;">${fPct}%</span>
                        </div>
                      </td>
                      <td>
                        ${k.status === "completed" || quest.allFinished
                          ? `<span class="badge badge-green">✓ 5 关已通关</span>`
                          : `<span class="badge badge-blue">第 ${curStep.num} 关：${esc(curStep.shortTitle)}</span>`}
                      </td>
                      <td>
                        ${renderRowActions(
                          `<button type="button" class="btn-duo-green btn-duo-xs" data-open-wizard="${esc(k.id)}">${k.status === "completed" || quest.allFinished ? "查看通关" : `▶ 闯第 ${Math.min(5, quest.activeNum)} 关`}</button>`,
                          [k.linked_alipay_case_id ? `<button type="button" data-open-wizard="${esc(k.linked_alipay_case_id)}">🔗 查看关联企支</button>` : ""]
                        )}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div></div>
        `;
      }
      return `
        <div class="quest-lobby-grid">
          ${rows.map((k) => {
            const quest = getFast5Quest(k);
            const curStep = quest.steps.find((s) => s.num === quest.activeNum) || quest.steps[4];
            const isFin = k.status === "completed" || quest.allFinished;
            return `
              <article class="quest-lobby-card ${k.has_rejected ? "is-alert" : ""} ${isFin ? "is-done" : ""}">
                <div class="quest-lobby-head">
                  <span class="badge badge-gray">${k.target_kind === "alipay" ? "💳 企业支付宝" : "🐟 平台店铺"}</span>
                  <span class="quest-xp-pill">⚡ ${quest.earnedXp}/${quest.totalXp} 经验</span>
                </div>
                <div class="quest-lobby-title" title="${esc(k.case_title)}">${esc(k.case_title)}</div>
                <div class="quest-lobby-sub">${esc(entName(k.business_entity_id))} · 负责：<strong>${esc(k.assigned_staff)}</strong></div>
                <div class="quest-pip-row">
                  ${quest.steps.map((s) => `<span class="quest-pip is-${s.status}" title="第 ${s.num} 关：${esc(s.shortTitle)}">${s.checked ? "✓" : s.isSkipped ? "↷" : s.num}</span>`).join("")}
                </div>
                <div class="quest-lobby-now">
                  ${isFin
                    ? `<strong>🏆 5 关已全通，可正常开卖</strong>`
                    : `<strong>当前第 ${curStep.num} 关 · ${esc(curStep.shortTitle)}</strong><span>预计 ${esc(curStep.estMin)} · 奖 +${curStep.xp} 经验</span>`}
                </div>
                <div class="quest-lobby-foot">
                  <button type="button" class="${isFin ? "btn btn-outline btn-sm" : "btn-duo-green btn-duo-sm"}" data-open-wizard="${esc(k.id)}">
                    ${isFin ? "🏆 查看通关档案" : `▶ 边看视频边闯第 ${curStep.num} 关`}
                  </button>
                  ${k.linked_alipay_case_id ? `<button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(k.linked_alipay_case_id)}" title="查看关联企业支付宝">💳 企支</button>` : ""}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;
    };

    const modeBarHtml = `
      <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-bottom:10px;">
        <span class="cell-sub">展示方式：</span>
        <button type="button" class="btn btn-xs ${(state.onboardBossViewMode || "cards") === "cards" ? "btn-primary" : "btn-outline"}" data-onboard-view-mode="cards">🎮 游戏闯关卡片</button>
        <button type="button" class="btn btn-xs ${(state.onboardBossViewMode || "cards") === "table" ? "btn-primary" : "btn-outline"}" data-onboard-view-mode="table">📋 紧凑列表</button>
      </div>
    `;

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>极速开店 · 闯关式当天挂网开卖 ${qTip("dual_track_gate")}</h2>
          <p class="vi-sub">每关左侧直接看 1 分钟实操动画演示，右侧点完 3 张动作卡一键领分进下一关 · 支持按员工/主管/主体透视</p>
        </div>
        <div class="vi-actions">
          <button type="button" class="btn-duo-blue btn-duo-sm" data-open-dispatch-modal="${esc(state.lpFilter === "ALL" ? "lp-wyq" : state.lpFilter)}">+ 新建开店任务</button>
        </div>
      </header>

      <div class="stat-strip">
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>正在闯关开店中</span>${qTip("dual_track_gate")}</div>
          <div class="stat-pill-val"><strong class="num">${activeCases.length}</strong><span class="badge badge-blue">边看视频边通关</span></div>
        </div>
        <div class="stat-pill-card">
          <div class="stat-pill-top"><span>已 5 关全通开卖</span></div>
          <div class="stat-pill-val"><strong class="num">${completedCases.length}</strong><span class="badge badge-green">🏆 5/5 通关</span></div>
        </div>
      </div>

      ${renderLedgerDimBar("onboarding_hub", {
        dim,
        defaults: { status: "active" },
        groups: [
          { key: "flat", label: "平铺分页" },
          { key: "by_staff", label: "按负责员工" },
          { key: "by_admin", label: "按主管/管理员" },
          { key: "by_entity", label: "按营业执照" },
        ],
        selects: [
          { field: "staff", label: "负责员工", options: idx.allStaffs },
          { field: "admin", label: "主管/管理员", options: idx.allAdmins },
          { field: "entity", label: "营业执照", options: entOpts },
        ],
        chips: [
          { value: "active", label: "进行中任务", count: activeCases.length, dot: "amb" },
          { value: "ALL", label: "全部任务", count: allCases.length },
          { value: "completed", label: "已闭环开卖", count: completedCases.length, dot: "grn" },
          ...(warnCases.length ? [{ value: "warn", label: "需关注/驳回", count: warnCases.length, dot: "red" }] : []),
        ],
        searchPlaceholder: "搜店铺名称 / 负责人 / 主体...",
      })}

      ${modeBarHtml}

      ${renderGroupedOrPagedRows("onboarding_hub", filtered, {
        dim,
        isAlertFn: (k) => Boolean(k.has_rejected),
        groupDefs: {
          by_staff: { label: "负责员工", getKeys: (k) => [k.assigned_staff || "未分配"] },
          by_admin: { label: "主管 / 管理员", getKeys: (k) => [k.supervisor_staff || "周安"] },
          by_entity: { label: "营业执照", getKeys: (k) => [entName(k.business_entity_id)] },
        },
        renderTableFn: renderCasesLobby,
      })}
    `;
  }

  // ==================== 5. 主管端后台预留 S1：日常步骤材料审核台 ====================
  function renderSupervisorReviewsView() {
    const { state, esc, qTip } = B();
    const go = (state.boot && state.boot.gap_overview) || {};
    const cases = (state.boot && state.boot.onboarding_cases) || [];
    const pendingCases = cases.filter((c) => c.has_pending_review);
    const blockedOrRej = cases.filter((c) => c.status !== "completed" && !c.has_pending_review);

    return `
      <div class="page-header">
        <div>
          <h2>🧭 步骤材料审核台（后期行政预留） ${qTip("dual_track_gate")}</h2>
        </div>
        <div class="op-btns">
          <button type="button" class="btn btn-primary btn-sm" data-jump-view="platforms">↩ 回到账号与店铺总览</button>
          ${window.LedgerTutorials && window.LedgerTutorials.renderPageNodeTutorialChip ? window.LedgerTutorials.renderPageNodeTutorialChip("PAGE-REV-01", "🎬 审核疏通视频") : ""}
        </div>
      </div>

      <div class="quiet-notice-bar" style="margin-bottom:12px;">
        <span>📌 <strong>非阻塞预留区</strong>：员工已切换为「5 步极速开店」，此处仅用于后期团队扩张后的材料抽查与归档，<strong>不阻塞日常开店与上架</strong>。</span>
      </div>

      ${renderIssueBox(go.issues || [], "主管周安 · 抽查待办提醒")}

      <div class="panel-card" style="margin-bottom:14px;border-color:var(--amber-border);">
        <div class="panel-head" style="background:var(--amber-bg);">
          <h3>⏳ 历史待核对步骤材料 (${pendingCases.length})</h3>
          <span class="badge badge-gray">抽查核对，不卡死员工开店进度</span>
        </div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr><th>提审账户/店铺</th><th>轨道</th><th>提交员工</th><th>待审步骤</th><th>当前总进度</th><th>审核操作</th></tr>
            </thead>
            <tbody>
              ${pendingCases.length === 0 ? `<tr><td colspan="6">当前待审队列已清空！</td></tr>` : pendingCases.map((k) => `
                <tr>
                  <td><strong>${esc(k.case_title)}</strong><span class="cell-sub">${esc(k.notes)}</span></td>
                  <td><span class="badge ${k.target_kind === "alipay" ? "badge-purple" : "badge-green"}">${k.target_kind === "alipay" ? "企业支付宝" : "平台店铺"}</span></td>
                  <td><strong>${esc(k.assigned_staff)}</strong></td>
                  <td><span class="badge badge-amber">${esc(k.current_step_code)} · ${esc(k.current_step_title)}</span></td>
                  <td class="mono">${k.done_steps}/${k.total_steps}</td>
                  <td>
                    <button type="button" class="btn btn-primary btn-xs" data-open-wizard="${esc(k.id)}" data-wizard-step="${esc(k.current_step_code)}">🔍 审阅材料并裁决</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h3>📋 团队其余在建任务跟进表 (${blockedOrRej.length})</h3>
        </div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr><th>账户/店铺</th><th>负责员工</th><th>当前进度</th><th>实时状态与跨轨锁诊断</th><th>操作</th></tr>
            </thead>
            <tbody>
              ${blockedOrRej.map((k) => `
                <tr>
                  <td><strong>${esc(k.case_title)}</strong></td>
                  <td>${esc(k.assigned_staff)}</td>
                  <td class="mono">${k.done_steps}/${k.total_steps} (${k.progress_pct}%)</td>
                  <td>${caseSummaryBadge(k)} <span class="cell-sub">${esc(k.cross_blocked_msg || k.notes)}</span></td>
                  <td><button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(k.id)}">查看详情</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== 6. 主管端视图 S2：教程编排工坊（含元教程 8 步指引 + 可视化三层编辑器） ====================
  function renderSupervisorAuthoringView() {
    const { state, esc, qTip, renderFoldCard } = B();
    const go = (state.boot && state.boot.gap_overview) || {};
    const cov = go.tutorial_coverage || [];
    const tpls = (state.boot && state.boot.tutorial_templates) || [];
    const draft = state.authorDraft;

    return `
      <div class="page-header">
        <div>
          <h2>🧭 平台开店教程编排工坊 ${qTip("role_3portals")}</h2>
        </div>
        <div class="op-btns">
          <button type="button" class="btn btn-outline btn-sm" data-preview-tpl="tpl-meta-authoring">📘 编写 8 步法</button>
          <button type="button" class="btn btn-primary btn-sm" data-start-author-plat="xiaohongshu_shop">+ 新建平台教程</button>
        </div>
      </div>

      <div class="panel-card" style="margin-bottom:14px;">
        <div class="panel-head">
          <h3>🎯 13 类业务平台 + 企业支付宝 教程覆盖与缺口矩阵</h3>
          <span class="cell-sub">点击任意「缺教程」平台右侧按钮，即可一键按标准模板骨架创建该平台开店教程</span>
        </div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr><th>平台/对象</th><th>当前教程状态</th><th>已发布版本 & 步骤数</th><th>草稿/待老板终审</th><th>主管操作</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>💳 企业支付宝（强关联基座）</strong></td>
                <td><span class="badge badge-green">✓ 已上线运行</span></td>
                <td class="mono">v2.4 · 15 原子步（含 C10 / D15 双闸）</td>
                <td>-</td>
                <td><button type="button" class="btn btn-outline btn-xs" data-edit-tpl="tpl-alipay-ent">查看/修订模板</button></td>
              </tr>
              ${cov.map((c) => {
                const matchTpl = tpls.find((t) => t.platform === c.platform);
                return `
                  <tr class="${!c.has_published ? "row-warn" : ""}">
                    <td><strong>${esc(c.label)}</strong> <span class="cell-sub mono">(${esc(c.platform)})</span></td>
                    <td>
                      ${c.has_published
                        ? `<span class="badge badge-green">✓ 已正式发布</span>`
                        : c.pending_status === "pending_boss"
                        ? `<span class="badge badge-purple">⏳ 已交老板终审</span>`
                        : c.pending_status === "draft"
                        ? `<span class="badge badge-amber">📝 草稿编写中</span>`
                        : `<span class="badge badge-red">⚠️ 空白缺教程</span>`}
                    </td>
                    <td class="mono">${c.has_published ? `${esc(c.version)} · ${c.step_count} 步` : "-"}</td>
                    <td>${!c.has_published && c.pending_status ? `${esc(c.pending_status)} (${c.step_count}步)` : "-"}</td>
                    <td>
                      <div class="op-btns">
                        ${matchTpl
                          ? `<button type="button" class="btn btn-outline btn-xs" data-edit-tpl="${esc(matchTpl.id)}">✏️ 编辑此教程</button>
                             <button type="button" class="btn btn-outline btn-xs" data-preview-tpl="${esc(matchTpl.id)}">预览</button>`
                          : `<button type="button" class="btn btn-primary btn-xs" data-start-author-plat="${esc(c.platform)}">+ 立即编写此平台教程</button>`}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${draft ? renderAuthoringEditorCard(draft) : renderFoldCard({
        id: "sup:tpl_list",
        title: `📚 现有全部教程库 (${tpls.length} 套：含企业支付宝15步、闲鱼18步、微信小店、做教程元指南)`,
        pillsHtml: `<span class="badge badge-blue">点击任意模板「编辑」即可打开三层可视化步骤编排器</span>`,
        bodyHtml: `
          <div class="table-wrap">
            <table class="ledger-table">
              <thead><tr><th>编码</th><th>教程名称</th><th>状态</th><th>阶段/步骤</th><th>单店悬赏</th><th>操作</th></tr></thead>
              <tbody>
                ${tpls.map((t) => `
                  <tr>
                    <td class="mono"><strong>${esc(t.code)}</strong> (${esc(t.version)})</td>
                    <td><strong>${esc(t.title)}</strong><span class="cell-sub">${esc(t.summary)}</span></td>
                    <td><span class="badge ${t.status === "published" ? "badge-green" : t.status === "pending_boss" ? "badge-purple" : "badge-amber"}">${esc(t.status)}</span></td>
                    <td class="mono">${t.stage_count} 阶段 / ${t.step_count} 步</td>
                    <td class="mono">${t.reward_points}分 · ¥${t.reward_yuan}</td>
                    <td>
                      <div class="op-btns">
                        <button type="button" class="btn btn-primary btn-xs" data-edit-tpl="${esc(t.id)}">✏️ 打开编排器</button>
                        <button type="button" class="btn btn-outline btn-xs" data-preview-tpl="${esc(t.id)}">只读预览</button>
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `
      })}
    `;
  }

  function renderAuthoringEditorCard(draft) {
    const { state, esc } = B();
    const platLabels = (state.boot && state.boot.meta && state.boot.meta.platform_labels) || {};
    return `
      <div class="panel-card" id="authoring-studio-card" style="border:2px solid var(--purple);padding:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;border-bottom:1px solid var(--border-light);padding-bottom:10px;">
          <div>
            <span class="badge badge-purple">🛠 三层可视化教程编排器（阶段 → 原子步骤 → 防呆红字 & 材料 & 跨轨锁）</span>
            <h3 style="margin:4px 0 0;">正在编排：${esc(draft.title || "新建平台开店教程")}</h3>
          </div>
          <div class="op-btns">
            <button type="button" class="btn btn-outline btn-sm" id="btn-close-author">收起编辑器</button>
            <button type="button" class="btn btn-outline btn-sm" data-save-author="0">💾 保存草稿</button>
            <button type="button" class="btn btn-primary btn-sm" data-save-author="1">🚀 保存并提交老板终审</button>
          </div>
        </div>

        <div class="form-grid" style="margin-bottom:14px;">
          <div class="form-field">
            <label>教程唯一编码 *</label>
            <input id="au-code" class="input-control mono" value="${esc(draft.code)}" />
          </div>
          <div class="form-field">
            <label>适用业务平台 *</label>
            <select id="au-platform" class="select-control">
              <option value="" ${!draft.platform ? "selected" : ""}>-- 企业支付宝或元教程 --</option>
              ${Object.entries(platLabels).map(([k, v]) => `<option value="${esc(k)}" ${draft.platform === k ? "selected" : ""}>${esc(v)} (${esc(k)})</option>`).join("")}
            </select>
          </div>
          <div class="form-field">
            <label>教程标题 *</label>
            <input id="au-title" class="input-control" value="${esc(draft.title)}" />
          </div>
          <div class="form-field">
            <label>版本号 / 建店SLA天数 / 积分奖励</label>
            <div class="op-btns">
              <input id="au-version" class="input-control mono" style="width:90px;" value="${esc(draft.version || "v1.0")}" />
              <input id="au-sla" type="number" class="input-control mono" style="width:85px;" value="${draft.sla_days || 14}" title="SLA天数" />
              <input id="au-points" type="number" class="input-control mono" style="width:85px;" value="${draft.reward_points || 8}" title="奖励积分" />
            </div>
          </div>
          <div class="form-field span-2">
            <label>教程总摘要与防关联核心原则</label>
            <input id="au-summary" class="input-control" value="${esc(draft.summary || "")}" />
          </div>
        </div>

        <div id="au-stages-wrap">
          ${(draft.stages || []).map((stg, sIdx) => `
            <div class="author-stage-card" data-stg-idx="${sIdx}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div class="op-btns" style="flex:1;">
                  <span class="badge badge-blue">阶段 ${sIdx + 1}</span>
                  <input class="input-control mono au-stg-code" data-sidx="${sIdx}" style="width:105px;" value="${esc(stg.stage_code || stg.code || `P${sIdx + 1}`)}" placeholder="阶段编码" />
                  <input class="input-control au-stg-title" data-sidx="${sIdx}" style="flex:1;" value="${esc(stg.title || "")}" placeholder="阶段标题" />
                  <input class="input-control au-stg-dur" data-sidx="${sIdx}" style="width:130px;" value="${esc(stg.duration_note || stg.duration || "当天完成")}" placeholder="耗时提示" />
                </div>
                <div class="op-btns">
                  <button type="button" class="btn btn-outline btn-xs" data-au-add-step="${sIdx}">+ 加原子步骤</button>
                  ${draft.stages.length > 1 ? `<button type="button" class="btn btn-danger btn-xs" data-au-del-stage="${sIdx}">删阶段</button>` : ""}
                </div>
              </div>

              ${(stg.steps || []).map((stp, pIdx) => {
                const firstMat = (stp.materials && stp.materials[0]) || {};
                const matLabel = Array.isArray(firstMat) ? firstMat[1] : (firstMat.label || "");
                const matKey = Array.isArray(firstMat) ? firstMat[0] : (firstMat.field_key || `m_${sIdx}_${pIdx}`);
                return `
                  <div class="author-step-card">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                      <div class="op-btns" style="flex:1;">
                        <input class="input-control mono au-stp-code" data-sidx="${sIdx}" data-pidx="${pIdx}" style="width:76px;font-weight:700;" value="${esc(stp.step_code || stp.code || `S0${pIdx + 1}`)}" />
                        <input class="input-control au-stp-title" data-sidx="${sIdx}" data-pidx="${pIdx}" style="flex:1;font-weight:700;" value="${esc(stp.title || "")}" placeholder="步骤动作标题（一句话动宾结构）" />
                      </div>
                      <div class="op-btns">
                        <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px;">
                          <input type="checkbox" class="au-stp-rev" data-sidx="${sIdx}" data-pidx="${pIdx}" ${stp.require_review ? "checked" : ""} /> 需主管审材料
                        </label>
                        <label style="font-size:11.5px;display:inline-flex;align-items:center;gap:4px;">
                          <input type="checkbox" class="au-stp-lockin" data-sidx="${sIdx}" data-pidx="${pIdx}" ${stp.unlock_vault_lockin ? "checked" : ""} /> 含密码单向锁库
                        </label>
                        ${stg.steps.length > 1 ? `<button type="button" class="btn btn-danger btn-xs" data-au-del-step="${sIdx}:${pIdx}">✕</button>` : ""}
                      </div>
                    </div>
                    <div class="form-grid">
                      <div class="form-field">
                        <label>手把手操作指引 (guide)</label>
                        <textarea class="input-control au-stp-guide" data-sidx="${sIdx}" data-pidx="${pIdx}" rows="2">${esc(stp.guide || "")}</textarea>
                      </div>
                      <div class="form-field">
                        <label style="color:var(--red-ink);">🚨 红色平铺防呆警告 (warn_text · 严禁踩坑红线)</label>
                        <textarea class="input-control au-stp-warn" data-sidx="${sIdx}" data-pidx="${pIdx}" rows="2">${esc(stp.warn_text || stp.warn || "")}</textarea>
                      </div>
                      <div class="form-field">
                        <label>员工必填留痕材料名称（禁空禁0校验）</label>
                        <input class="input-control au-stp-mat" data-sidx="${sIdx}" data-pidx="${pIdx}" data-matkey="${esc(matKey)}" value="${esc(matLabel)}" placeholder="如：实名通过回执截图 / 商户号 mch_id" />
                      </div>
                      <div class="form-field">
                        <label>跨轨强关联锁规则 (选填，如 require_alipay_step:C10 或 D15)</label>
                        <input class="input-control mono au-stp-gate" data-sidx="${sIdx}" data-pidx="${pIdx}" value="${esc(stp.cross_gate_rule || "")}" placeholder="留空无跨轨锁；填 require_alipay_step:C10 锁企业认证" />
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          `).join("")}
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:10px;">
          <button type="button" class="btn btn-outline btn-sm" id="btn-au-add-stage">+ 新增一个教程阶段</button>
          <div class="op-btns">
            <button type="button" class="btn btn-outline btn-sm" data-save-author="0">💾 仅保存草稿</button>
            <button type="button" class="btn btn-primary btn-sm" data-save-author="1">🚀 提交给老板终审上线</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 7. 主管端视图 S3：缺口统筹派单与员工负载 ====================
  function renderSupervisorDispatchView() {
    const { state, esc, qTip } = B();
    const go = (state.boot && state.boot.gap_overview) || {};
    const workloads = go.staff_workload || [];
    const lpRows = go.lp_gap_rows || [];

    return `
      <div class="page-header">
        <div>
          <h2>🧭 缺口统筹拆单与员工负载 ${qTip("gap_radar")}</h2>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-open-dispatch-modal="lp-wyq">+ 新建派单任务</button>
      </div>

      <div class="stat-strip">
        ${workloads.map((w) => `
          <div class="stat-pill-card">
            <div class="stat-pill-top"><span>🛠 员工：${esc(w.staff)}</span></div>
            <div class="stat-pill-val">
              <strong class="num">${w.in_progress} 在建</strong>
              <span class="badge ${w.rejected > 0 ? "badge-red" : "badge-green"}">${w.rejected > 0 ? `${w.rejected} 被打回` : `已完 ${w.completed}`}</span>
            </div>
          </div>
        `).join("")}
      </div>

      ${lpRows.map((row) => `
        <div class="gap-lp-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>👤 ${esc(row.legal_person_name)} · 待补总缺口 ${row.total_gap_count} 项</strong>
            <button type="button" class="btn btn-primary btn-xs" data-open-dispatch-modal="${esc(row.legal_person_id)}">+ 针对此客户派单</button>
          </div>
          <div class="gap-plat-strip">
            ${(row.platform_gaps || []).filter((pg) => pg.target > 0).map((pg) => `
              <div class="gap-plat-chip ${pg.gap > 0 ? "shortage" : ""}">
                <strong>${esc(pg.platform_label)}</strong>
                <span class="mono">目标${pg.target} / 就绪${pg.ready} / 在建${pg.building}</span>
                ${pg.gap > 0
                  ? `<button type="button" class="btn btn-primary btn-xs" data-quick-dispatch-lp="${esc(row.legal_person_id)}" data-quick-dispatch-plat="${esc(pg.platform)}">${pg.has_tutorial ? `派单补缺(${pg.gap})` : `⚡ 直接派单(${pg.gap})`}</button>`
                  : `<span class="badge badge-green">✓ 满编</span>`}
              </div>
            `).join("")}
          </div>
        </div>
      `).join("")}
    `;
  }

  // ==================== 8. 员工端视图 E1：今日手把手开店任务台（内嵌视频课堂 + 异常分类速览） ====================
  function renderEmployeeTasksView() {
    const { state, esc, qTip } = B();
    const go = (state.boot && state.boot.gap_overview) || {};
    const staff = state.viewerStaff;
    const myCases = ((state.boot && state.boot.onboarding_cases) || []).filter((c) => c.assigned_staff === staff);
    const activeMyCases = myCases.filter((c) => c.status !== "completed");
    const doneMyCases = myCases.filter((c) => c.status === "completed");

    const vlib = (state.boot && state.boot.tutorial_video_library) || {};
    const chapters = vlib.chapters || [];
    const supplements = vlib.supplements || [];
    const fullVid = vlib.full_video || {
      slug: "full.mp4",
      stream_url: "/api/media/tutorial/full.mp4",
      title: "《开店全流程 · 员工手把手实操完整教程》（19章节连贯版）",
      duration: "16:27",
      source_tag: "Claude 本地手绘全流程实操课",
      summary: "从客户建档、营业执照、手机卡、静态家宽与AdsPower、企业支付宝开通、淘宝闲鱼开店到账单接口与验收全过程实操。",
      available: true,
    };
    const guideVid = vlib.emp_portal_guide || {
      slug: "emp_portal_guide.mp4",
      stream_url: "/api/media/tutorial/emp_portal_guide.mp4",
      title: "《台账员工端使用导览 · 5 步极速开店与领 6 位动态码》",
      duration: "02:46",
      source_tag: "台账员工端软件操作手绘课",
      summary: "演示在当前员工端直接按 5 步清单开店上架、查看详情及无明文领用 6 位动态码。",
      available: true,
    };
    const videoTab = state.empVideoTab || "full";
    let activeVideo = fullVid;
    if (videoTab === "chapters" && chapters.length) {
      const slug = state.empVideoSlug && chapters.some((c) => c.slug === state.empVideoSlug) ? state.empVideoSlug : chapters[0].slug;
      activeVideo = chapters.find((c) => c.slug === slug) || chapters[0];
    } else if (videoTab === "supplements" && supplements.length) {
      const slug = state.empVideoSlug && supplements.some((c) => c.slug === state.empVideoSlug) ? state.empVideoSlug : supplements[0].slug;
      activeVideo = supplements.find((c) => c.slug === slug) || supplements[0];
    } else if (videoTab === "guide") {
      activeVideo = guideVid;
    }
    const videoExpanded = state.empVideoCollapsed === true;

    const ca = (state.boot && state.boot.classified_anomalies) || {};
    const caSum = ca.summary || {};
    const mineTotal = caSum.mine_total || 0;
    const mineRed = caSum.mine_red || 0;

    const myTotalXp = myCases.reduce((s, c) => s + getFast5Quest(c).earnedXp, 0);
    const myMaxXp = Math.max(QUEST_TOTAL_XP, myCases.length * QUEST_TOTAL_XP);

    return `
      <div class="page-header">
        <div>
          <h2>🎮 ${esc(staff)} · 今日开店闯关台 ${qTip("dual_track_gate")}</h2>
        </div>
        <div class="op-btns">
          ${window.LedgerTutorials && window.LedgerTutorials.renderPageNodeTutorialChip ? window.LedgerTutorials.renderPageNodeTutorialChip("PAGE-EMP-01", "🎬 本页怎么用") : ""}
          <button type="button" class="btn btn-outline btn-sm" data-jump-anomaly-cat="all">🚨 有问题点这报备 (${mineRed ? `急${mineRed}/` : ""}${mineTotal || caSum.total || 0})</button>
          <button type="button" class="btn-duo-blue btn-duo-sm" data-jump-view="emp_adspower">🔑 开专窗·拿验证码</button>
        </div>
      </div>

      ${renderIssueBox(go.issues || [], `${staff} · 今日待办提醒`)}

      <div class="panel-card">
        <div class="panel-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h3>🔥 今日要闯的 5 关开店任务 (${activeMyCases.length})</h3>
            <span class="quest-xp-pill">⚡ 累计 ${myTotalXp}/${myMaxXp} 经验</span>
            <span class="badge badge-green">🏆 已通关 ${doneMyCases.length} 家</span>
          </div>
          <button type="button" class="btn btn-outline btn-xs" data-toggle-video-classroom>🎬 打开 16:27 全程教学影院</button>
        </div>
        ${activeMyCases.length === 0
          ? `<div class="panel-body">🎉 今天名下没有没办完的开店任务，可点下方查看已通关记录。</div>`
          : `<div class="table-wrap">
              <table class="ledger-table">
                <thead>
                  <tr><th>店铺 / 支付宝名称</th><th>类型</th><th>5 关进度豆</th><th>当前关卡</th><th>操作</th></tr>
                </thead>
                <tbody>
                  ${activeMyCases.map((k) => {
                    const q = getFast5Quest(k);
                    const curStep = q.steps.find((s) => s.num === q.activeNum) || q.steps[4];
                    const fPct = Math.round((q.doneCount / 5) * 100);
                    return `
                    <tr class="${k.has_rejected ? "row-danger" : ""}">
                      <td><strong>${esc(k.case_title)}</strong><span class="cell-sub">${esc(k.notes)}</span></td>
                      <td><span class="badge badge-gray">${esc(k.template_title)}</span></td>
                      <td>
                        <div class="quest-pip-row" title="已获 ${q.earnedXp}/${q.totalXp} 经验">
                          ${q.steps.map((s) => `<span class="quest-pip is-${s.status}">${s.checked ? "✓" : s.isSkipped ? "↷" : s.num}</span>`).join("")}
                          <span class="mono" style="font-size:11px;margin-left:4px;">${fPct}%</span>
                        </div>
                      </td>
                      <td>
                        <span class="badge ${k.has_rejected ? "badge-red" : "badge-blue"}">第 ${curStep.num} 关：${esc(curStep.shortTitle)}</span>
                        <span class="cell-sub">预计 ${esc(curStep.estMin)} · +${curStep.xp} 经验</span>
                      </td>
                      <td>
                        ${B().renderRowActions(
                          `<button type="button" class="btn-duo-green btn-duo-xs" data-open-wizard="${esc(k.id)}">▶ 闯第 ${curStep.num} 关</button>`,
                          [
                            k.linked_alipay_case_id ? `<button type="button" data-open-wizard="${esc(k.linked_alipay_case_id)}">🔗 查看关联支付宝</button>` : "",
                          ]
                        )}
                      </td>
                    </tr>
                  `;
                  }).join("")}
                </tbody>
              </table>
            </div>`}
      </div>

      <section class="panel-card video-classroom-card">
        <div class="panel-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h3>🎬 开店全流程教学视频（共 19 集分步短片 + 4 个常见卡壳处理）</h3>
            <span class="badge ${activeVideo.available !== false ? "badge-green" : "badge-amber"}">${activeVideo.available !== false ? "✓ 可随时点播" : "待补充"}</span>
          </div>
          <button type="button" class="btn btn-outline btn-xs" data-toggle-video-classroom>${videoExpanded ? "▲ 收起视频" : "▼ 点开看视频"}</button>
        </div>
        ${videoExpanded ? `
          <div class="video-classroom-body">
            <div class="video-tab-bar">
              <button type="button" class="btn btn-xs ${videoTab === "full" ? "btn-primary" : "btn-outline"}" data-video-tab="full">🎥 完整连播 (16:27)</button>
              <button type="button" class="btn btn-xs ${videoTab === "chapters" ? "btn-primary" : "btn-outline"}" data-video-tab="chapters">🧩 19 集一步一看 (${chapters.length})</button>
              <button type="button" class="btn btn-xs ${videoTab === "supplements" ? "btn-primary" : "btn-outline"}" data-video-tab="supplements">🩹 卡壳怎么处理 (${supplements.length})</button>
              <button type="button" class="btn btn-xs ${videoTab === "guide" ? "btn-primary" : "btn-outline"}" data-video-tab="guide">🧭 软件操作演示 (02:46)</button>
            </div>
            <div class="video-stage-grid">
              <div class="video-player-col">
                <video id="emp-classroom-video" controls preload="metadata" playsinline src="${esc(activeVideo.stream_url)}"></video>
                <div class="video-caption-bar">
                  <div>
                    <strong>${esc(activeVideo.title)}</strong>
                    <span class="badge badge-gray mono" style="margin-left:6px;">${esc(activeVideo.duration || "")}</span>
                  </div>
                  <div class="cell-sub" style="margin-top:4px;">${esc(activeVideo.summary || "")}</div>
                </div>
              </div>
              <div class="video-side-col">
                ${videoTab === "full" ? `
                  <div class="video-side-title">⏱ 点下面任意章节，直接跳到对应画面：</div>
                  <div class="video-chapter-list">
                    ${chapters.map((c) => `
                      <button type="button" class="video-chap-btn" data-video-seek="${Number(c.start_sec || 0)}">
                        <span class="mono">${esc(c.duration || "")}</span>
                        <span>${esc(c.title)}</span>
                      </button>
                    `).join("")}
                  </div>
                ` : videoTab === "chapters" ? `
                  <div class="video-side-title">🧩 选一集短片直接看（每集不到 2 分钟）：</div>
                  <div class="video-chapter-list">
                    ${chapters.map((c) => `
                      <button type="button" class="video-chap-btn ${c.slug === activeVideo.slug ? "active" : ""}" data-video-slug="${esc(c.slug)}">
                        <span class="mono">${esc(c.duration || "")}</span>
                        <span>${esc(c.title)}</span>
                      </button>
                    `).join("")}
                  </div>
                ` : videoTab === "supplements" ? `
                  <div class="video-side-title">🩹 遇到卡住看这几条短片：</div>
                  <div class="video-sup-list">
                    ${supplements.map((s) => `
                      <button type="button" class="video-sup-card ${s.slug === activeVideo.slug ? "active" : ""}" data-video-slug="${esc(s.slug)}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <strong>${esc(s.title)}</strong>
                          <span class="badge badge-gray mono">${esc(s.duration || "")}</span>
                        </div>
                        <div class="cell-sub" style="margin-top:4px;text-align:left;">${esc(s.summary || "")}</div>
                      </button>
                    `).join("")}
                  </div>
                ` : `
                  <div class="video-side-title">🧭 三句干活提醒：</div>
                  <div class="quiet-notice-bar" style="flex-direction:column;align-items:flex-start;gap:6px;line-height:1.6;">
                    <div>① 点「点开接着做」，跟着视频一步一步办；</div>
                    <div>② 卡号欠费、断网或卡住了，点右上角「有问题点这报备」；</div>
                    <div>③ 要登录店铺时，点「开专窗·拿验证码」，不用记密码。</div>
                  </div>
                `}
              </div>
            </div>
          </div>
        ` : `<div class="panel-body cell-sub">点击右上角「点开看视频」看全套教学，或直接在上方点「点开接着做」边看本步视频边办。</div>`}
      </section>

      <details class="panel-card">
        <summary style="padding:12px 18px;cursor:pointer;font-weight:700;">✅ 已经办完的店铺和支付宝 (${doneMyCases.length})</summary>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>名称</th><th>教程</th><th>步骤进度</th><th>完成时间</th><th>查看</th></tr></thead>
            <tbody>
              ${doneMyCases.map((k) => `
                <tr>
                  <td><strong>${esc(k.case_title)}</strong></td>
                  <td>${esc(k.template_title)}</td>
                  <td><span class="badge badge-green">✓ ${k.done_steps}/${k.total_steps}</span></td>
                  <td class="mono">${esc(k.completed_at || "-")}</td>
                  <td><button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(k.id)}">回头查看</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>
    `;
  }

  // ==================== 9. 员工端视图 E2：打开店铺专窗 & 拿 6 位验证码 ====================
  function renderEmployeeAdsPowerView() {
    const { state, esc, qTip } = B();
    const staff = state.viewerStaff;
    const items = ((state.boot && state.boot.vault && state.boot.vault.items) || []);
    const adsById = {};
    for (const w of ((state.boot && state.boot.adspower_profiles) || [])) {
      adsById[w.id] = w;
    }

    const gAuthImg = window.LedgerGallery ? window.LedgerGallery.assetUrl("/assets/brands/google_authenticator.webp") : "/assets/brands/google_authenticator.webp";
    return `
      <div class="page-header">
        <div>
          <h2 style="display:flex;align-items:center;gap:8px;"><img src="${esc(gAuthImg)}" alt="Google" class="gauth-icon-md" /><span>${esc(staff)} · 打开店铺专窗 & 拿 6 位 Google 验证码</span> ${qTip("adspower_blind_custody")}</h2>
        </div>
      </div>

      <div class="quiet-notice-bar">
        <span>💡 账号密码不用自己记：点「打开店铺专窗」会自动填好登录；遇到要填 6 位数字验证码时，点一下「拿 Google 验证码」。</span>
        <span class="badge badge-gray">共 ${items.length} 个已分配账号</span>
      </div>

      <div class="emp-vault-grid">
        ${items.length === 0 ? `<div class="panel-card"><div class="panel-body">当前你名下还没有分配店铺或支付宝账号。</div></div>` : items.map((it) => {
          const otpObj = state.empTotpCache[it.id];
          const adsWin = it.adspower_profile_id ? adsById[it.adspower_profile_id] : null;
          return `
            <div class="panel-card" style="padding:16px 18px;">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                <div>
                  <span class="badge badge-gray">${it.category === "alipay" ? "企业支付宝" : "店铺账号"}</span>
                  ${adsWin ? `<span class="badge badge-gray mono">🪟 专窗 ${esc(adsWin.profile_code)}</span>` : `<span class="badge badge-gray">工作手机上操作</span>`}
                  <h3 style="margin:8px 0 3px;font-size:15px;">${esc(it.title)}</h3>
                  <div class="cell-sub mono">登录账号：${esc(it.login_account)} · 密码由系统自动填写</div>
                </div>
                <span class="badge ${it.adspower_sync_status === "synced" ? "badge-green" : "badge-gray"}">
                  <img src="${esc(gAuthImg)}" alt="Google" class="gauth-icon-xs" style="margin-right:4px;" />${it.adspower_sync_status === "synced" ? "Google 验证就绪" : "可用"}
                </span>
              </div>

              <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--border-light);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
                <div class="op-btns">
                  ${adsWin ? `<button type="button" class="btn btn-primary btn-xs" data-open-adspower-win="${esc(adsWin.id)}">🚀 打开店铺专窗</button>` : ""}
                  ${it.has_totp && it.employee_totp_enabled
                    ? `<button type="button" class="btn btn-outline btn-xs" data-emp-fetch-totp="${esc(it.id)}">🔢 ${otpObj ? "刷新验证码" : "拿 6 位验证码"}</button>`
                    : `<span class="cell-sub">这一步不用填验证码</span>`}
                </div>

                ${otpObj ? `
                  <div class="op-btns">
                    <div class="emp-totp-display mono" title="6 位动态验证码">
                      <span>${esc(otpObj.code)}</span>
                      <span style="font-size:11px;letter-spacing:0;color:#fde047;">剩 ${otpObj.remaining_seconds}s</span>
                    </div>
                    <button type="button" class="btn btn-outline btn-xs" data-copy-raw="${esc(otpObj.code)}">复制数字</button>
                  </div>
                ` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  // ==================== 9b. 全平台异常分类分诊处置台（员工端强制脱敏，支持千百节点筛选与分页） ====================
  function renderEmployeeAnomaliesView() {
    const { state, esc, qTip } = B();
    const f = ensureAnomalyState();
    const isEmp = state.viewerRole === "employee";
    const isDenied = state.viewerRole === "gm_office" || (state.viewerRole === "supervisor" && !["", "周安"].includes(state.viewerStaff));

    if (isDenied) {
      return `
        <div class="warn-flat-box">
          ⛔ 权限隔离：当前角色不接触底层平台账号、手机卡、家宽与设备异常明细。
        </div>
      `;
    }

    const basePayload = (state.boot && state.boot.classified_anomalies) || {};
    const serverData = state.anomalyData;
    const summary = (serverData && serverData.summary) || basePayload.summary || {};
    const cats = summary.by_category || [];

    let pageItems = [];
    let totalFiltered = 0;
    let curPage = Number(f.page || 1);
    let pSize = Number(f.page_size || 20);
    let totalPages = 1;

    if (serverData) {
      pageItems = serverData.items || [];
      totalFiltered = Number(serverData.total_filtered || 0);
      curPage = Number(serverData.page || 1);
      pSize = Number(serverData.page_size || pSize);
      totalPages = Number(serverData.total_pages || 1);
    } else {
      let list = basePayload.items || [];
      if (f.category && f.category !== "all") list = list.filter((x) => x.category === f.category);
      if (f.sub_type && f.sub_type !== "all") list = list.filter((x) => x.sub_type === f.sub_type);
      if (f.severity && f.severity !== "all") list = list.filter((x) => x.severity === f.severity);
      if (f.scope === "mine") list = list.filter((x) => x.scope === "mine");
      if (f.ticket_state === "open") list = list.filter((x) => x.ticket_status === "open");
      else if (f.ticket_state === "submitted") list = list.filter((x) => x.ticket_status !== "open");
      const kw = (f.q || "").trim().toLowerCase();
      if (kw) {
        list = list.filter((x) =>
          [x.node_code, x.node_label, x.title, x.detail, x.linked_summary, x.assigned_staff, x.sub_label]
            .join(" ").toLowerCase().includes(kw)
        );
      }
      totalFiltered = list.length;
      totalPages = Math.max(1, Math.ceil(totalFiltered / pSize));
      curPage = Math.max(1, Math.min(curPage, totalPages));
      pageItems = list.slice((curPage - 1) * pSize, curPage * pSize);
    }

    const activeCatObj = cats.find((c) => c.key === f.category);
    const subTypes = activeCatObj
      ? (activeCatObj.sub_types || [])
      : cats.flatMap((c) => c.sub_types || []);

    const safeEmpJump = (rawJump) => {
      if (!isEmp) return rawJump || "overview";
      return ["emp_tasks", "emp_anomalies", "emp_adspower"].includes(rawJump) ? rawJump : "emp_tasks";
    };

    const catIconMap = {};
    for (const c of cats) catIconMap[c.key] = { icon: c.icon, label: c.label };

    return `
      <div class="page-header">
        <div>
          <h2>🚦 ${isEmp ? `${esc(state.viewerStaff)} · 有问题点这报备` : "全节点异常分类处置台"} ${qTip("gap_radar")}</h2>
        </div>
        <div class="op-btns">
          ${window.LedgerTutorials && window.LedgerTutorials.renderPageNodeTutorialChip ? window.LedgerTutorials.renderPageNodeTutorialChip("PAGE-ANOM-01", isEmp ? "🎬 怎么报备问题" : "🎬 异常分诊视频") : ""}
          ${isEmp
            ? `<button type="button" class="btn btn-outline btn-sm" data-jump-view="emp_tasks">↩ 回到今天任务</button>`
            : `<button type="button" class="btn btn-outline btn-sm" data-jump-view="${state.viewerRole === "supervisor" ? (state.viewerStaff === "周安" ? "platforms" : "gov_sup_published") : "platforms"}">↩ 返回总览</button>`}
        </div>
      </div>

      ${isEmp ? `
        <div class="quiet-notice-bar">
          <span>💡 手机卡欠费、网络断了、工作手机异常或开店卡住了？点对应卡片再点右侧「报备」告诉主管（敏感号段已自动打码）。</span>
          <span class="badge badge-gray">共 ${summary.total || 0} 条 · 我名下 ${summary.mine_total || 0}</span>
        </div>
      ` : ""}

      <div class="anom-cat-grid">
        <button type="button" class="anom-cat-card ${f.category === "all" ? "active" : ""}" data-anom-cat="all">
          <div class="anom-cat-head">
            <span>🚦 全部问题</span>
            ${summary.red ? `<span class="badge badge-red">🔴 ${summary.red}</span>` : `<span class="badge badge-green">0红灯</span>`}
          </div>
          <div class="anom-cat-count mono">${summary.total || 0}</div>
          <div class="cell-sub">${isEmp ? `我名下 ${summary.mine_total || 0} · 已报 ${summary.submitted_count || 0}` : `已提报 ${summary.submitted_count || 0} 条`}</div>
        </button>
        ${cats.map((c) => `
          <button type="button" class="anom-cat-card ${f.category === c.key ? "active" : ""} ${c.red > 0 ? "has-red" : ""}" data-anom-cat="${esc(c.key)}">
            <div class="anom-cat-head">
              <span>${esc(c.icon)} ${esc(c.label)}</span>
              ${c.red > 0 ? `<span class="badge badge-red">🔴 ${c.red}</span>` : `<span class="badge badge-amber">🟡 ${c.yellow || 0}</span>`}
            </div>
            <div class="anom-cat-count mono">${c.total}</div>
            <div class="cell-sub">${isEmp ? `我名下 ${c.mine_total} 条` : `红 ${c.red} / 黄 ${c.yellow || 0}`}</div>
          </button>
        `).join("")}
      </div>

      ${f.category !== "all" && subTypes.length > 0 ? `
        <div class="anom-subtype-bar">
          <span class="cell-sub" style="font-weight:700;">细分类别：</span>
          <button type="button" class="btn btn-xs ${f.sub_type === "all" ? "btn-primary" : "btn-outline"}" data-anom-sub="all">全部</button>
          ${subTypes.map((st) => `
            <button type="button" class="btn btn-xs ${f.sub_type === st.key ? "btn-primary" : "btn-outline"}" data-anom-sub="${esc(st.key)}">
              ${esc(st.label)} <span class="mono">(${st.count})</span>
            </button>
          `).join("")}
        </div>
      ` : ""}

      <div class="panel-card" style="margin-top:12px;">
        <div class="anom-filter-bar">
          <div class="op-btns">
            ${isEmp ? `
              <button type="button" class="btn btn-xs ${f.scope === "all" ? "btn-primary" : "btn-outline"}" data-anom-scope="all">全组脱敏节点 (${summary.total || 0})</button>
              <button type="button" class="btn btn-xs ${f.scope === "mine" ? "btn-primary" : "btn-outline"}" data-anom-scope="mine">只看我名下 (${summary.mine_total || 0})</button>
            ` : ""}
            <button type="button" class="btn btn-xs ${f.severity === "all" ? "btn-primary" : "btn-outline"}" data-anom-sev="all">全部紧急度</button>
            <button type="button" class="btn btn-xs ${f.severity === "red" ? "btn-danger" : "btn-outline"}" data-anom-sev="red">🔴 P0 立即处理</button>
            <button type="button" class="btn btn-xs ${f.severity === "yellow" ? "btn-amber" : "btn-outline"}" data-anom-sev="yellow">🟡 P1 提前预警</button>
            <button type="button" class="btn btn-xs ${f.ticket_state === "all" ? "btn-primary" : "btn-outline"}" data-anom-tstate="all">全部状态</button>
            <button type="button" class="btn btn-xs ${f.ticket_state === "open" ? "btn-primary" : "btn-outline"}" data-anom-tstate="open">待处置</button>
            <button type="button" class="btn btn-xs ${f.ticket_state === "submitted" ? "btn-primary" : "btn-outline"}" data-anom-tstate="submitted">已提报 (${summary.submitted_count || 0})</button>
          </div>
          <div class="op-btns">
            <input id="anom-search-input" class="input-control input-sm" style="width:220px;" placeholder="搜节点编号 / 店铺 / 人员 / 故障词…" value="${esc(f.q || "")}" />
            <button type="button" class="btn btn-primary btn-xs" id="btn-anom-search">🔍 搜索</button>
            <button type="button" class="btn btn-outline btn-xs" id="btn-anom-reset">重置筛选</button>
            <select id="anom-page-size" class="select-control select-sm" title="每页显示条数（支持千百节点分页）">
              <option value="20" ${Number(pSize) === 20 ? "selected" : ""}>每页 20 条</option>
              <option value="50" ${Number(pSize) === 50 ? "selected" : ""}>每页 50 条</option>
              <option value="100" ${Number(pSize) === 100 ? "selected" : ""}>每页 100 条</option>
            </select>
          </div>
        </div>

        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th style="width:125px;">紧急度与状态</th>
                <th style="width:155px;">故障分类与子类</th>
                <th style="width:170px;">节点编号（已脱敏）</th>
                <th style="width:105px;">责任归属</th>
                <th>异常原因与上下游影响链</th>
                <th style="width:210px;">处置动作 / 提报工单</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length === 0 ? `
                <tr><td colspan="6" style="text-align:center;padding:28px;color:var(--ink-secondary);">🟢 当前筛选条件下暂无匹配异常节点，可点击「重置筛选」查看全组节点。</td></tr>
              ` : pageItems.map((it) => {
                const cm = catIconMap[it.category] || { icon: "📌", label: it.category };
                const isSubmitted = it.ticket_status && it.ticket_status !== "open";
                return `
                  <tr class="${it.severity === "red" && !isSubmitted ? "row-danger" : it.severity === "yellow" && !isSubmitted ? "row-warn" : ""}">
                    <td>
                      <span class="badge ${it.severity === "red" ? "badge-red" : "badge-amber"}">${esc(it.priority_label || it.severity)}</span>
                      <div style="margin-top:4px;">
                        ${isSubmitted
                          ? `<span class="badge badge-green">✅ ${esc(it.ticket_action_label || "已提报")}</span>`
                          : `<span class="badge badge-gray">待提报/处理</span>`}
                      </div>
                    </td>
                    <td>
                      <strong>${esc(cm.icon)} ${esc(cm.label)}</strong>
                      <span class="cell-sub">${esc(it.sub_label)}</span>
                    </td>
                    <td>
                      <span class="badge badge-blue mono">${esc(it.node_code)}</span>
                      <span class="cell-sub">${esc(it.node_label)}</span>
                    </td>
                    <td>
                      <strong>${esc(it.assigned_staff)}</strong>
                      <span class="cell-sub">${it.scope === "mine" ? `<span class="badge badge-green">我名下</span>` : `<span class="badge badge-gray">组内节点</span>`}</span>
                    </td>
                    <td>
                      <div style="font-weight:700;color:var(--ink-primary);">${esc(it.title)}</div>
                      <div class="cell-sub">${esc(it.detail)}</div>
                      ${it.linked_summary ? `<div class="cell-sub" style="color:var(--blue-dark);">${esc(it.linked_summary)}</div>` : ""}
                      ${isSubmitted ? `<div class="cell-sub" style="color:#15803d;font-weight:600;">📝 回执：${esc(it.ticket_note)}（${esc(it.ticket_by)} · ${esc(it.ticket_at)}）</div>` : ""}
                    </td>
                    <td>
                      <div class="cell-sub" style="margin-bottom:6px;">${esc(it.recommended_action)}</div>
                      <div class="op-btns">
                        ${it.case_id
                          ? `<button type="button" class="btn btn-primary btn-xs" data-open-wizard="${esc(it.case_id)}">${esc(it.action_label || "👉 进入向导")}</button>`
                          : it.action_kind
                            ? `<button type="button" class="btn ${it.severity === "red" ? "btn-danger" : "btn-amber"} btn-xs"
                                data-anomaly-report="${esc(it.anomaly_key)}"
                                data-anom-r-cat="${esc(it.category)}"
                                data-anom-r-sub="${esc(it.sub_type)}"
                                data-anom-r-node="${esc(it.node_code)}"
                                data-anom-r-kind="${esc(it.action_kind)}"
                                data-anom-r-label="${esc(it.action_label || "提报处理")}">${isSubmitted ? "🔄 补充/更新工单" : esc(it.action_label || "提报处理")}</button>`
                            : `<button type="button" class="btn btn-outline btn-xs" data-jump-view="${esc(safeEmpJump(it.jump_view))}">${esc(it.action_label || "查看 ›")}</button>`}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div class="anom-pager">
          <span class="cell-sub mono">共 <strong>${totalFiltered}</strong> 条匹配节点 · 当前第 <strong>${curPage}</strong> / <strong>${totalPages}</strong> 页（每页 ${pSize} 条）</span>
          <div class="op-btns">
            <button type="button" class="btn btn-outline btn-xs" data-anom-page="${curPage - 1}" ${curPage <= 1 ? "disabled" : ""}>‹ 上一页</button>
            <button type="button" class="btn btn-outline btn-xs" data-anom-page="${curPage + 1}" ${curPage >= totalPages ? "disabled" : ""}>下一页 ›</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 10. 一步一屏开店教程大弹窗（支持15步企支↔18步闲鱼双轨跳切、locked只读预览、材料禁0、单向锁密、主管审核、双闸跳步） ====================
  async function openWizardModal(caseId, preferStepCode = null) {
    const { state, apiCall, toast, esc } = B();
    try {
      const res = await apiCall(`/api/onboarding/case?id=${encodeURIComponent(caseId)}`);
      const detail = res.data;
      state.activeWizardCaseId = caseId;
      state.activeWizardDetail = detail;

      const allSteps = [];
      for (const stg of detail.stages || []) {
        for (const stp of stg.steps || []) allSteps.push(stp);
      }
      const chosenCode = preferStepCode || detail.current_step_code || (allSteps[0] && allSteps[0].step_code);
      state.activeWizardStepCode = chosenCode;
      state.wizVideoSlug = null;
      state.questGuard = null;
      ensureCaseQuest(detail, allSteps);

      renderActiveWizardModal();
      document.getElementById("wizard-modal-backdrop").classList.remove("hidden");
      document.getElementById("wizard-modal").classList.remove("hidden");
    } catch (e) {
      toast("加载开店教程实例失败：" + e.message, "error");
    }
  }

  function closeWizardModal() {
    const { state } = B();
    const wizModal = document.getElementById("wizard-modal");
    if (wizModal) {
      wizModal.querySelectorAll("video, audio").forEach((m) => {
        try { m.pause(); } catch (_) {}
      });
    }
    state.activeWizardCaseId = null;
    state.activeWizardDetail = null;
    state.questGuard = null;
    document.getElementById("wizard-modal-backdrop").classList.add("hidden");
    document.getElementById("wizard-modal").classList.add("hidden");
  }

  function renderActiveWizardModal() {
    const { state, esc, qTip } = B();
    const d = state.activeWizardDetail;
    if (!d) return;

    const headLeft = document.getElementById("wizard-modal-head-left");
    const bodyEl = document.getElementById("wizard-modal-body");

    const allSteps = [];
    for (const stg of d.stages || []) {
      for (const stp of stg.steps || []) allSteps.push({ ...stp, stage_title: stg.title, stage_code: stg.stage_code });
    }
    const quest = getFast5Quest(d, allSteps);
    const fast5List = quest.steps;
    const fast5Done = quest.doneCount;
    const fast5Pct = Math.round((fast5Done / 5) * 100);
    const activeStep = fast5List.find((s) => s.num === quest.activeNum) || null;
    const guard = state.questGuard && state.questGuard.caseId === d.id ? state.questGuard : null;

    const focusStep = allSteps.find((s) => s.step_code === state.activeWizardStepCode) || allSteps[0];

    const allCasesList = (state.boot && state.boot.onboarding_cases) || [];
    const staffClearedCount = allCasesList.filter((c) => {
      if (c.assigned_staff !== d.assigned_staff) return false;
      const cq = ensureCaseQuest(c);
      return c.status === "completed" || FAST_5_STEPS.every((fs) => Boolean(cq.done[fs.id] || (cq.skipped && cq.skipped[fs.id])));
    }).length;
    const nextPendingCase = allCasesList.find((c) => {
      if (c.id === d.id) return false;
      const cq = ensureCaseQuest(c);
      return c.status !== "completed" && !FAST_5_STEPS.every((fs) => Boolean(cq.done[fs.id] || (cq.skipped && cq.skipped[fs.id])));
    });

    const soundOn = isQuestSoundEnabled();
    const xpPct = Math.round((quest.earnedXp / quest.totalXp) * 100);

    headLeft.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span class="badge ${quest.allFinished ? "badge-green" : "badge-blue"}">
          🎮 5 关边看视频边开店
        </span>
        <strong style="font-size:16px;">${esc(d.case_title)}</strong>
        <span class="quest-xp-pill">⚡ ${quest.earnedXp}/${quest.totalXp} 经验</span>
        <span class="cell-sub">负责：<strong>${esc(d.assigned_staff)}</strong> · 已通关 ${staffClearedCount} 家</span>
      </div>
    `;

    // 软提醒确认卡片（跳步或回溯时弹出，不硬拦截）
    let guardOverlayHtml = "";
    if (guard) {
      if (guard.mode === "backtrack") {
        const targetObj = FAST_5_STEPS.find((s) => s.num === guard.targetNum) || FAST_5_STEPS[0];
        const reasons = ["只是误点了，留在当前关", "发现前面资料漏填/填错，回去重做", "只想回去核对一下情况"];
        guardOverlayHtml = `
          <div class="quest-guard-overlay">
            <div class="quest-guard-card is-back">
              <div class="quest-guard-head">
                <span class="badge badge-amber">↩ 流程回溯确认</span>
                <strong>确认要退回到「第 ${guard.targetNum} 步：${esc(targetObj.shortTitle)}」吗？</strong>
              </div>
              <p class="quest-guard-desc">
                前面这关你已经走过了（无需重复勾选）。是因为发现信息漏了/错了要重做，还是只想回去看一眼？系统不硬拦截，按你的真实情况点下面就行：
              </p>
              <div class="quest-reason-row">
                ${reasons.map((r, i) => `
                  <button type="button" class="quest-reason-chip ${guard.selectedReason === r ? "on" : ""}" data-quest-guard-reason="${esc(r)}" ${i === 0 ? `data-reason-action="cancel"` : ""}>${esc(r)}</button>
                `).join("")}
              </div>
              <div class="quest-guard-actions">
                <button type="button" class="btn btn-outline btn-sm" data-quest-guard-cancel="1">取消，留在第 ${Math.min(5, guard.fromNum)} 步</button>
                <div class="op-btns">
                  <button type="button" class="btn btn-outline btn-sm" data-quest-guard-back-view="${esc(d.id)}" data-target="${guard.targetNum}">仅回去核对（保留已完成）</button>
                  <button type="button" class="btn btn-amber btn-sm" data-quest-guard-back-redo="${esc(d.id)}" data-target="${guard.targetNum}">回溯重做第 ${guard.targetNum} 步</button>
                </div>
              </div>
            </div>
          </div>
        `;
      } else {
        const skipText = guard.skippedNums.map((n) => `第 ${n} 步`).join("、");
        const skipReasons = [
          { label: "刚才忘记做了，先回去做前置步", act: "go_first_pending" },
          { label: "线下已经办完了，稍后补标", act: "select" },
          { label: "资料/审核暂时卡住，先做后面省时间", act: "select" },
          { label: "本次开店不需要这一步", act: "select" },
        ];
        guardOverlayHtml = `
          <div class="quest-guard-overlay">
            <div class="quest-guard-card is-skip">
              <div class="quest-guard-head">
                <span class="badge badge-red">⚠️ 跳步温馨提醒</span>
                <strong>你正准备跳过 ${esc(skipText)}，直接进入第 ${guard.targetNum <= 5 ? guard.targetNum : 5} 关</strong>
              </div>
              <p class="quest-guard-desc">
                系统检测到前面「${esc(skipText)}」还没标记完成——是不是<strong>刚才忘记做了</strong>，还是因为现场特殊情况需要先跳到后面？（<strong>不会硬拦截</strong>，选个原因就可以继续）
              </p>
              <div class="quest-reason-row">
                ${skipReasons.map((sr) => `
                  <button type="button" class="quest-reason-chip ${guard.selectedReason === sr.label ? "on" : ""}" data-quest-guard-reason="${esc(sr.label)}" data-reason-action="${sr.act}">${esc(sr.label)}</button>
                `).join("")}
              </div>
              <div class="quest-guard-actions">
                <button type="button" class="btn btn-primary btn-sm" data-quest-guard-cancel="1" data-jump-pending="${quest.firstPendingNum}">↩ 先回去做第 ${Math.min(5, quest.firstPendingNum)} 步（推荐）</button>
                <button type="button" class="btn btn-amber btn-sm" data-quest-guard-confirm-skip="${esc(d.id)}">不，我确认要跳过，直接去第 ${guard.targetNum <= 5 ? guard.targetNum : "完成总结"} 步 →</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    const rawQuest = ensureCaseQuest(d, allSteps);
    const activeVidSlug = activeStep
      ? (rawQuest.selectedVideoSlug || activeStep.videos[0] || "full.mp4")
      : "full.mp4";
    const activeVidObj = resolveTutorialVideo(activeVidSlug);
    const activeSeekSec = rawQuest.selectedVideoSlug === "full.mp4" && activeStep ? activeStep.fullSeekSec : 0;
    const isFullActive = activeVidSlug === "full.mp4";

    // 游戏化闯关主体（顶部街机 HUD + 3D 波浪路线图 + 左看 Claude 视频右打动作卡双栏）
    const fast5Html = `
      <div class="quest-shell" id="quest-shell-root">
        <div class="quest-arcade-hud">
          <div class="quest-hud-xp">
            <span class="quest-xp-icon">⚡</span>
            <div class="quest-xp-bar-wrap">
              <div class="quest-xp-bar-top">
                <strong>本局经验：${quest.earnedXp} / ${quest.totalXp}</strong>
                <span>已完成 ${fast5Done}/5 关 (${xpPct}%)</span>
              </div>
              <div class="quest-xp-track"><div class="quest-xp-fill" style="width:${xpPct}%"></div></div>
            </div>
          </div>
          <div class="quest-hud-right">
            <span class="quest-streak-chip">🔥 已通关 ${staffClearedCount} 家</span>
            ${activeStep ? `<span class="quest-time-chip">⏱ 本关约 ${esc(activeStep.estMin)}</span>` : ""}
            <button type="button" class="quest-sound-btn ${soundOn ? "on" : ""}" data-quest-sound-toggle="1" title="${soundOn ? "点击静音" : "点击开启闯关音效"}">
              ${soundOn ? "🔊 音效开" : "🔇 已静音"}
            </button>
          </div>
        </div>

        <!-- Duolingo 风格 3D 浮岛 S 形彩虹闯关赛道 -->
        <div class="quest-track quest-island-3d" role="navigation" aria-label="5步开店3D浮岛关卡进度">
          <svg class="quest-island-svg" viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="questIslandGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#22d3ee" />
                <stop offset="35%" stop-color="#58cc02" />
                <stop offset="70%" stop-color="#f59e0b" />
                <stop offset="100%" stop-color="#ec4899" />
              </linearGradient>
            </defs>
            <path d="M 90 42 C 180 42, 180 82, 270 82 C 360 82, 360 42, 450 42 C 540 42, 540 82, 630 82 C 720 82, 720 42, 810 42"
              fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="12" stroke-linecap="round" />
            <path d="M 90 42 C 180 42, 180 82, 270 82 C 360 82, 360 42, 450 42 C 540 42, 540 82, 630 82 C 720 82, 720 42, 810 42"
              fill="none" stroke="url(#questIslandGrad)" stroke-width="7" stroke-linecap="round"
              stroke-dasharray="920" stroke-dashoffset="${Math.max(0, Math.round(920 - (fast5Done / 5) * 920))}"
              style="transition:stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1);" />
          </svg>
          <div class="quest-island-nodes">
            ${fast5List.map((st, idx) => `
              <button type="button"
                class="quest-node is-${st.status} ${st.num === quest.activeNum ? "is-focused" : ""} ${idx % 2 === 1 ? "is-wave-down" : "is-wave-up"}"
                data-quest-nav="${esc(d.id)}"
                data-quest-target="${st.num}"
                title="点击切换到第 ${st.num} 关：${esc(st.title)}">
                ${st.num === quest.activeNum && !st.checked ? `<span class="quest-float-tag">👉 正在闯这关</span>` : ""}
                <span class="quest-node-circle">${st.checked ? "✓" : st.isSkipped ? "↷" : st.num}</span>
                <span class="quest-node-label">${st.num}. ${esc(st.shortTitle)}</span>
                <span class="quest-node-tag">${st.checked ? `已通关 +${st.xp}` : st.isSkipped ? "已跳过" : st.num === quest.activeNum ? `奖 +${st.xp} 经验` : "待解锁"}</span>
              </button>
            `).join("")}
          </div>
        </div>

        ${activeStep && quest.activeNum <= 5 ? `
          <div class="quest-focus-card quest-arena-card">
            <div class="quest-arena-grid">
              <!-- 左栏：Claude 16:27 开店全流程教学影院 -->
              <div class="quest-video-theatre">
                <div class="quest-theatre-head">
                  <div>
                    <span class="badge badge-blue">🎬 Claude 手把手实操片</span>
                    <strong style="margin-left:6px;">${esc(activeVidObj.title || activeVidSlug)}</strong>
                  </div>
                  <span class="badge badge-gray mono">${esc(activeVidObj.duration || "01:00")}</span>
                </div>

                <div class="quest-video-frame">
                  <video id="quest-stage-video"
                    controls
                    preload="metadata"
                    playsinline
                    data-seek-on-ready="${activeSeekSec}"
                    src="${esc(activeVidObj.stream_url || `/api/media/tutorial/${activeVidSlug}`)}"></video>
                </div>

                ${activeVidObj.correction_notice ? `
                  <div class="quest-correction-banner" role="alert">
                    <strong>⚠️ 现行口径勘误：</strong>${esc(activeVidObj.correction_notice)}
                  </div>
                ` : ""}

                <div class="quest-video-controls">
                  <div class="quest-chap-strip">
                    ${(activeStep.videos || []).map((vslug, idx) => {
                      const vo = resolveTutorialVideo(vslug);
                      return `
                        <button type="button"
                          class="quest-chap-pill ${activeVidSlug === vslug ? "active" : ""}"
                          data-quest-pick-vid="${esc(d.id)}"
                          data-vid-slug="${esc(vslug)}"
                          data-seek-sec="0">
                          ▶ 切片${idx + 1} · ${esc((vo.title || vslug).replace(/^分集短片 · /, "").replace(/^\d+:\d+\s*/, "").slice(0, 12))}
                        </button>
                      `;
                    }).join("")}
                    <button type="button"
                      class="quest-chap-pill is-full ${isFullActive ? "active" : ""}"
                      data-quest-pick-vid="${esc(d.id)}"
                      data-vid-slug="full.mp4"
                      data-seek-sec="${activeStep.fullSeekSec}">
                      🎥 16:27 全流程连播（跳本关）
                    </button>
                  </div>

                  ${(activeStep.supplements || []).length > 0 ? `
                    <div class="quest-sup-strip">
                      <span>🩹 卡壳急救：</span>
                      ${activeStep.supplements.map((ss) => {
                        const so = resolveTutorialVideo(ss);
                        return `
                          <button type="button"
                            class="quest-sup-pill ${activeVidSlug === ss ? "active" : ""}"
                            data-quest-pick-vid="${esc(d.id)}"
                            data-vid-slug="${esc(ss)}"
                            data-seek-sec="0">
                            ${esc((so.title || ss).replace(/^专项补充\s*[①②③④]：/, "").slice(0, 16))}
                          </button>
                        `;
                      }).join("")}
                    </div>
                  ` : ""}
                </div>
              </div>

              <!-- 右栏：当前关游戏打卡动作卡 -->
              <div class="quest-action-panel">
                <div class="quest-focus-top">
                  <div class="op-btns">
                    <span class="badge ${activeStep.checked ? "badge-green" : activeStep.isSkipped ? "badge-amber" : "badge-blue"}">
                      第 ${activeStep.num} / 5 关 · ${activeStep.checked ? "已通关" : activeStep.isSkipped ? `曾跳过：${esc(activeStep.skipReason)}` : "边看左片边打勾"}
                    </span>
                    ${qTip(activeStep.tipKey)}
                  </div>
                  <span class="quest-xp-pill">+${activeStep.xp} 经验</span>
                </div>

                <h3 class="quest-focus-title">${activeStep.num}. ${esc(activeStep.title)}</h3>
                <p class="quest-focus-goal">${esc(activeStep.goal)}</p>

                <div class="quest-subtask-list">
                  ${(activeStep.actions || []).map((act, i) => {
                    const key = `${activeStep.id}_${i}`;
                    const checked = activeStep.checked || Boolean(quest.subChecks[key]);
                    return `
                      <button type="button"
                        class="quest-subtask-card ${checked ? "is-checked" : ""}"
                        data-quest-subcheck="${esc(d.id)}"
                        data-sub-key="${esc(key)}">
                        <span class="quest-sub-box">${checked ? "✓" : i + 1}</span>
                        <span class="quest-sub-text">${esc(act)}</span>
                        <span class="quest-sub-xp">${checked ? "已打卡" : "+30"}</span>
                      </button>
                    `;
                  }).join("")}
                </div>

                <div class="quest-shortcut-row">
                  ${activeStep.num === 2 && d.linked_alipay_case ? `<button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(d.linked_alipay_case.id)}">💳 看关联企业支付宝 (${esc(d.linked_alipay_case.case_title)})</button>` : ""}
                  ${activeStep.num === 4 ? `<button type="button" class="btn btn-outline btn-xs" data-jump-view="${state.viewerRole === "employee" ? "emp_adspower" : "vault"}" data-close-wizard-jump="1">🔑 打开店铺专窗与 6 位验证码</button>` : ""}
                  ${activeStep.num === 5 && d.target_kind === "platform" ? `<button type="button" class="btn btn-outline btn-xs" data-quick-catalog="${esc(d.target_id)}" data-close-wizard-jump="1">🏷️ 登记本店卖什么 & 抓主页</button>` : ""}
                </div>

                <div class="quest-footer">
                  <div class="op-btns">
                    ${activeStep.num > 1 ? `<button type="button" class="btn btn-outline btn-sm" data-quest-back="${esc(d.id)}" data-quest-from="${activeStep.num}">← 回看上关</button>` : ""}
                    ${!activeStep.checked ? `<button type="button" class="btn btn-ghost btn-sm" data-quest-skip-req="${esc(d.id)}" data-quest-step="${activeStep.num}">先跳过 ↷</button>` : ""}
                  </div>
                  <button type="button" class="${activeStep.checked ? "btn-duo-blue" : "btn-duo-green"}" data-quest-complete="${esc(d.id)}" data-quest-step="${activeStep.num}">
                    ${activeStep.checked
                      ? (activeStep.num < 5 ? `本关已过 · 进第 ${activeStep.num + 1} 关 →` : "🏆 查看通关战绩 →")
                      : (activeStep.num < 5 ? `✅ 通关第 ${activeStep.num} 关 · 领 +${activeStep.xp} 经验 →` : `🎉 通关开卖 · 拿满 +${activeStep.xp} 经验`)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <div class="quest-focus-card is-victory quest-victory-stage">
            <div class="quest-focus-top">
              <span class="badge badge-green">🏆 5 关开店任务全通 · ${quest.totalXp}/${quest.totalXp} 经验</span>
              <span class="cell-sub">点击上方任意关卡勋章可随时回溯查看或补办跳过项</span>
            </div>
            <h3 class="quest-focus-title">恭喜通关！「${esc(d.case_title)}」已可直接挂网开卖</h3>
            <div class="quest-victory-grid">
              ${fast5List.map((st) => `
                <div class="quest-victory-item ${st.checked ? "ok" : "skip"}">
                  <span>${st.checked ? "✅" : "↷"} 第 ${st.num} 关 · ${esc(st.shortTitle)}</span>
                  <em>${st.checked ? `已通关 +${st.xp} 经验` : `已跳过（${esc(st.skipReason)}）`}</em>
                </div>
              `).join("")}
            </div>
            <div class="quest-footer">
              <button type="button" class="btn btn-outline btn-sm" data-quest-nav="${esc(d.id)}" data-quest-target="5">↩ 回看第 5 关</button>
              <div class="op-btns">
                ${d.target_kind === "platform" ? `<button type="button" class="btn-duo-blue btn-duo-sm" data-quick-catalog="${esc(d.target_id)}" data-close-wizard-jump="1">🏷️ 登记卖什么 & 抓主页</button>` : ""}
                ${nextPendingCase ? `<button type="button" class="btn-duo-green btn-duo-sm" data-quest-next-case="${esc(nextPendingCase.id)}">▶ 顺手开下一家（${esc(nextPendingCase.case_title)}）</button>` : ""}
                <button type="button" class="btn btn-outline btn-sm" id="btn-quest-finish-close">回到台账</button>
              </div>
            </div>
          </div>
        `}

        ${guardOverlayHtml}
      </div>
    `;

    // 历史详细核对清单（默认折叠，选看，不强制）
    let dualBarHtml = "";
    if (d.linked_alipay_case) {
      const ali = d.linked_alipay_case;
      const c10Ok = (ali.approved_codes || []).includes("C10");
      const d15Ok = (ali.approved_codes || []).includes("D15");
      dualBarHtml = `
        <div class="dual-track-bar">
          <div>
            <strong>🔗 关联企业支付宝参考状态（选看，不阻塞开店）：</strong>
            <span><b>${esc(ali.case_title)}</b></span>
            <span class="badge ${c10Ok ? "badge-green" : "badge-gray"}" style="margin-left:6px;">企业管家授权: ${c10Ok ? "✓ 已办" : "待核"}</span>
            <span class="badge ${d15Ok ? "badge-green" : "badge-gray"}" style="margin-left:6px;">对账测试: ${d15Ok ? "✓ 已办" : "待核"}</span>
          </div>
          <button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(ali.id)}">查看关联企支 (${ali.approved_codes.length}/${ali.total_steps || 15}) →</button>
        </div>
      `;
    } else if (d.target_kind === "alipay") {
      const downStores = ((state.boot && state.boot.onboarding_cases) || []).filter((x) => x.linked_alipay_case_id === d.id);
      if (downStores.length > 0) {
        dualBarHtml = `
          <div class="dual-track-bar">
            <div>
              <strong>🔗 关联店铺 (${downStores.length} 家)：</strong>
              <span class="cell-sub">可直接点右侧切换到对应店铺 5 步清单</span>
            </div>
            <div class="op-btns">
              ${downStores.map((ds) => `<button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(ds.id)}">🐟 看 ${esc(ds.case_title)} (${ds.done_steps}/${ds.total_steps})</button>`).join("")}
            </div>
          </div>
        `;
      }
    }

    const railHtml = `
      <div class="stage-rail-wrap">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:700;font-size:12.5px;">🧭 历史详细步骤节点（${d.done_steps}/${d.total_steps} 步 · 点击任意节点自由查看与提交）</span>
          ${d.current_step_code && focusStep && focusStep.step_code !== d.current_step_code
            ? `<button type="button" class="btn btn-outline btn-xs" data-wizard-focus="${esc(d.current_step_code)}">↩ 定位到当前节点 (${esc(d.current_step_code)})</button>`
            : ""}
        </div>
        <div class="step-rail">
          ${allSteps.map((s) => {
            const icon = s.step_state === "approved" ? "✓" : s.step_state === "active" ? "●" : s.step_state === "submitted" ? "⏳" : s.step_state === "rejected" ? "✕" : s.step_state === "skipped" ? "↷" : "○";
            return `
              <button type="button"
                class="step-pill-node st-${esc(s.step_state)} ${focusStep && focusStep.step_code === s.step_code ? "selected-focus" : ""}"
                data-wizard-focus="${esc(s.step_code)}"
                title="${esc(s.stage_title)} · ${esc(s.title)}">
                <span class="mono">${icon} ${esc(s.step_code)}</span>
                <span>${esc(s.title.length > 10 ? s.title.slice(0, 10) + "…" : s.title)}</span>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `;

    let legacyDetailHtml = dualBarHtml + railHtml;
    if (focusStep) {
      const latestMaterials = (focusStep.latest_submission && focusStep.latest_submission.materials) || {};
      const crossHint = focusStep.cross_gate && focusStep.cross_gate.locked ? focusStep.cross_gate : null;
      const canReviewNow = focusStep.step_state === "submitted" && (state.viewerRole === "supervisor" || state.viewerRole === "boss");

      legacyDetailHtml += `
        <div class="step-exec-card">
          <div class="wiz-two-col">
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <div class="op-btns" style="margin-bottom:4px;">
                  <span class="badge badge-gray mono">第 ${focusStep.sort_order}/${d.total_steps} 步</span>
                  ${stepStateBadge(focusStep.step_state)}
                  <span class="badge badge-gray">${focusStep.require_review ? "事后可抽查" : "交完直接记录"}</span>
                </div>
                <h3 style="margin:4px 0;font-size:17px;">${esc(focusStep.step_code)} · ${esc(focusStep.title)}</h3>
                <div class="cell-sub">做完标准：<strong>${esc(focusStep.deliver_note || "按要求填好凭证后点提交")}</strong></div>
              </div>

              ${focusStep.warn_text ? `
                <div class="warn-flat-box" style="margin:0;padding:8px 12px;font-size:12.5px;">
                  ⚠️ 注意：${esc(focusStep.warn_text)}
                </div>
              ` : ""}

              ${crossHint ? `
                <div class="quiet-notice-bar" style="margin:0;">
                  <span>💡 温和提醒（不锁死）：${esc(crossHint.reason)}</span>
                  ${crossHint.upstream_case_id
                    ? `<button type="button" class="btn btn-outline btn-xs" data-open-wizard="${esc(crossHint.upstream_case_id)}" data-wizard-step="${esc(crossHint.required_step_code)}">去看看 ${esc(crossHint.required_step_code)}</button>`
                    : ""}
                </div>
              ` : ""}

              <div>
                <div style="font-weight:700;font-size:13px;margin-bottom:5px;">📋 操作参考：</div>
                <div class="guide-pre-box">${esc(focusStep.guide)}</div>
              </div>

              ${focusStep.unlock_vault_lockin ? `
                <div class="panel-card" style="border-color:var(--blue-border);background:#f8fbff;padding:12px 14px;">
                  <div style="font-weight:700;color:var(--blue-dark);margin-bottom:8px;">
                    🔐 设置账号密码（填完自动加密存好，后面登录不用再记）
                  </div>
                  <div class="form-grid">
                    <div class="form-field">
                      <label>登录账号 / 邮箱</label>
                      <input id="wiz-lockin-acc" class="input-control mono" placeholder="如 wyq_sales02@qingchuan-ops.cn" />
                    </div>
                    <div class="form-field">
                      <label>新设登录密码 *</label>
                      <input id="wiz-lockin-pwd" type="password" class="input-control mono" placeholder="输入新密码自动加密存库" />
                    </div>
                    <div class="form-field">
                      <label>支付/二级密码（选填）</label>
                      <input id="wiz-lockin-sec" type="password" class="input-control mono" placeholder="选填" />
                    </div>
                    <div class="form-field" style="justify-content:flex-end;">
                      <button type="button" class="btn btn-primary btn-sm" id="btn-wiz-lockin-save" data-target-kind="${esc(d.target_kind)}" data-target-id="${esc(d.target_id)}" data-case-title="${esc(d.case_title)}">
                        🔒 存好密码到保险箱
                      </button>
                    </div>
                  </div>
                </div>
              ` : ""}

              <div class="panel-card" style="padding:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong>📝 留痕记录（选填或补录，不填数字 0）</strong>
                </div>

                <div class="form-grid">
                  ${(focusStep.materials || []).map((m) => `
                    <div class="form-field ${(focusStep.materials || []).length === 1 ? "span-2" : ""}">
                      <label>${esc(m.label)} ${m.required ? "*" : ""}</label>
                      <input class="input-control wiz-mat-input"
                        data-mat-key="${esc(m.field_key)}"
                        value="${esc(latestMaterials[m.field_key] || "")}"
                        placeholder="${esc(m.placeholder || "填凭证编号、截图名称或办理结果")}" />
                    </div>
                  `).join("")}

                  ${focusStep.require_confirm ? `
                    <div class="form-field span-2">
                      <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--red-ink);font-weight:700;">
                        <input type="checkbox" id="wiz-step-confirm" ${focusStep.step_state === "approved" ? "checked" : ""} />
                        我确认这一步已经按上面要求办好
                      </label>
                    </div>
                  ` : ""}
                </div>

                <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
                  <div>
                    ${focusStep.step_state === "approved"
                      ? `<span class="badge badge-green">✓ 这一步已经办完</span>`
                      : focusStep.step_state === "submitted"
                      ? `<span class="badge badge-amber">⏳ 已提交记录</span>`
                      : `<span class="cell-sub">可直接填写提交或通过上方 5 步清单直接标记完成</span>`}
                  </div>
                  <div class="op-btns">
                    ${focusStep.step_state !== "approved" ? `
                      <button type="button" class="btn btn-primary" id="btn-wiz-submit-step" data-case-id="${esc(d.id)}" data-step-code="${esc(focusStep.step_code)}">
                        ${focusStep.step_state === "rejected" ? "🔄 改好了，重新提交" : "✅ 保存本步留痕 →"}
                      </button>
                    ` : ""}
                  </div>
                </div>
              </div>

              ${canReviewNow ? `
                <div class="panel-card" style="border:2px solid var(--amber);background:#fffdf5;padding:14px;">
                  <div style="font-weight:800;color:var(--amber-ink);margin-bottom:8px;">
                    🧭 主管/老板事后抽查（v${focusStep.latest_submission ? focusStep.latest_submission.version_no : 1} · 提交人：${esc(focusStep.latest_submission ? focusStep.latest_submission.submitted_by : "")}）
                  </div>
                  <div class="op-btns" style="width:100%;">
                    <input id="wiz-review-note" class="input-control" style="flex:1;" placeholder="填写抽查意见..." />
                    <button type="button" class="btn btn-success" data-wiz-review="approve" data-case-id="${esc(d.id)}" data-step-code="${esc(focusStep.step_code)}">✓ 核对通过</button>
                    <button type="button" class="btn btn-danger" data-wiz-review="reject" data-case-id="${esc(d.id)}" data-step-code="${esc(focusStep.step_code)}">✕ 退回补充</button>
                  </div>
                </div>
              ` : ""}
            </div>

            <div style="display:flex;flex-direction:column;gap:12px;">
              ${(() => {
                const evs = focusStep.embedded_videos || [];
                if (!evs.length) return "";
                const chosen = evs.find((v) => v.slug === state.wizVideoSlug) || evs[0];
                const isNodeVid = chosen.kind === "node_tutorial";
                return `
                  <div class="wiz-video-box">
                    <div class="wiz-video-head">
                      <div>
                        <strong>🎬 看短片学这一步</strong>
                        <span class="badge badge-gray mono" style="margin-left:6px;">${esc(chosen.duration || "")}</span>
                      </div>
                      <span class="badge ${chosen.available ? "badge-green" : "badge-amber"}">${chosen.available ? "可播放" : "待补充"}</span>
                    </div>
                    ${evs.length > 1 ? `
                      <div class="wiz-video-tabs">
                        ${evs.map((v) => `
                          <button type="button" class="btn btn-xs ${v.slug === chosen.slug ? "btn-primary" : "btn-outline"}" data-wiz-video-slug="${esc(v.slug)}">
                            ▶ ${esc(v.title)}
                          </button>
                        `).join("")}
                      </div>
                    ` : ""}
                    <div class="wiz-video-grid">
                      <div>
                        <video id="wiz-step-video" controls preload="metadata" playsinline src="${esc(chosen.stream_url)}"></video>
                        ${chosen.audio_stream_url ? `<audio id="wiz-step-audio" controls preload="metadata" style="width:100%;height:32px;margin-top:6px;" src="${esc(chosen.audio_stream_url)}"></audio>` : ""}
                      </div>
                      <div class="wiz-video-meta">
                        <div style="font-weight:700;font-size:13px;color:var(--ink-primary);">${esc(chosen.title)}</div>
                        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.5;margin-top:4px;">${esc(chosen.summary || "")}</div>
                        ${isNodeVid ? `
                          <details class="inline-links-fold" style="margin-top:6px;">
                            <summary>📂 查看视频文件、源码与文字说明链接</summary>
                            <div class="op-btns" style="margin-top:6px;flex-wrap:wrap;">
                              ${chosen.node_id ? `<button type="button" class="btn btn-primary btn-xs" data-open-tut-node="${esc(chosen.node_id)}">📌 节点台账 (${esc(chosen.node_id)})</button>` : ""}
                              ${chosen.ding_video_url ? `<a class="btn btn-outline btn-xs" href="${esc(chosen.ding_video_url)}" target="_blank" rel="noopener">🎬 钉盘MP4</a>` : ""}
                              ${chosen.ding_audio_url ? `<a class="btn btn-outline btn-xs" href="${esc(chosen.ding_audio_url)}" target="_blank" rel="noopener">🔊 配音WAV</a>` : ""}
                              ${chosen.ding_source_url ? `<a class="btn btn-outline btn-xs" href="${esc(chosen.ding_source_url)}" target="_blank" rel="noopener">📦 源码ZIP</a>` : ""}
                              ${chosen.ding_wiki_url ? `<a class="btn btn-outline btn-xs" href="${esc(chosen.ding_wiki_url)}" target="_blank" rel="noopener">📖 文字说明</a>` : ""}
                            </div>
                          </details>
                        ` : ""}
                      </div>
                    </div>
                  </div>
                `;
              })()}

              <details class="panel-card">
                <summary style="padding:11px 14px;cursor:pointer;font-weight:700;font-size:12.5px;">
                  ❓ 详细规范与防呆表 (${(focusStep.guards || []).length} 条)
                </summary>
                <div style="padding:12px 14px;border-top:1px solid var(--border-light);background:#fafcff;">
                  <div class="kv-grid" style="margin-bottom:10px;">
                    <div class="kv-item"><label>何时办这一步</label><div>${esc(focusStep.when_to_use || "可按需直接办理")}</div></div>
                    <div class="kv-item"><label>什么时候要停手找主管</label><div>${esc(focusStep.stop_condition || "出现风控弹窗或实名异常立即停手找主管")}</div></div>
                    <div class="kv-item"><label>钉盘视频</label><div>${focusStep.video_url ? `<a href="${esc(focusStep.video_url)}" target="_blank" rel="noopener">打开终审视频</a>` : `上方可直接点播本步短片`}</div></div>
                    <div class="kv-item"><label>图文说明页</label><div>${focusStep.wiki_url && /^https?:\/\//.test(focusStep.wiki_url) ? `<a href="${esc(focusStep.wiki_url)}" target="_blank" rel="noopener">打开图文说明书</a>` : `<span class="mono">${esc(focusStep.wiki_url || "见上方")}</span>`}</div></div>
                  </div>
                  ${(focusStep.guards && focusStep.guards.length > 0) ? `
                    <table class="poka-table">
                      <thead><tr><th>容易犯的错</th><th>怎么补救</th><th>负责人</th></tr></thead>
                      <tbody>
                        ${focusStep.guards.map((g) => `
                          <tr>
                            <td style="color:var(--red-ink);font-weight:600;">${esc(g.mistake)}</td>
                            <td>${esc(g.recover)}</td>
                            <td>${esc(g.owner)}</td>
                          </tr>
                        `).join("")}
                      </tbody>
                    </table>
                  ` : ""}
                </div>
              </details>

              ${(focusStep.history && focusStep.history.length > 0) ? `
                <details class="panel-card">
                  <summary style="padding:11px 14px;cursor:pointer;font-weight:700;font-size:12.5px;">
                    📜 以前提交与审核记录 (${focusStep.history.length} 条)
                  </summary>
                  <div style="padding:10px 14px;border-top:1px solid var(--border-light);display:flex;flex-direction:column;gap:8px;">
                    ${focusStep.history.map((h) => `
                      <div class="sub-history-item ${h.status === "rejected" ? "rejected" : ""}" style="margin:0;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                          <div>
                            <span class="badge ${h.status === "approved" ? "badge-green" : h.status === "rejected" ? "badge-red" : "badge-amber"}">v${h.version_no}</span>
                            <strong>${esc(h.submitted_by)}</strong>
                          </div>
                          <span class="cell-sub mono">${esc(h.submitted_at)}</span>
                        </div>
                        <div class="cell-sub" style="margin-top:4px;color:var(--ink-primary);">提交凭证：${esc(Object.entries(h.materials || {}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(" · ") || "常规提交")}</div>
                        ${h.review_note ? `<div style="margin-top:4px;font-weight:700;color:${h.status === "rejected" ? "var(--red-ink)" : "var(--green)"};">💬 ${esc(h.review_note)}</div>` : ""}
                      </div>
                    `).join("")}
                  </div>
                </details>
              ` : ""}
            </div>
          </div>
        </div>
      `;
    }

    bodyEl.innerHTML = `
      ${fast5Html}
      <details class="panel-card" style="margin-top:14px;">
        <summary style="padding:12px 16px;cursor:pointer;font-weight:700;">
          查看历史详细核对清单（选看，不强制 · 原 ${d.total_steps} 步明细）
        </summary>
        <div style="padding:12px 16px;border-top:1px solid var(--border-light);">
          ${legacyDetailHtml}
        </div>
      </details>
    `;

    const stageVid = document.getElementById("quest-stage-video");
    if (stageVid) {
      const targetSeek = Number(stageVid.dataset.seekOnReady || 0);
      if (targetSeek > 0) {
        stageVid.addEventListener("loadedmetadata", () => {
          try {
            stageVid.currentTime = targetSeek;
          } catch (_) {}
        }, { once: true });
      }
    }
  }

  // ==================== 11. 只读模板预览抽屉 & 缺口派单抽屉 ====================
  async function openTemplatePreviewDrawer(tplId) {
    const { apiCall, openDrawer, esc, toast } = B();
    try {
      const res = await apiCall(`/api/tutorials/template?id=${encodeURIComponent(tplId)}`);
      const t = res.data;
      const html = `
        <div class="kv-grid">
          <div class="kv-item"><label>模板编码 / 版本</label><div class="mono">${esc(t.code)} · ${esc(t.version)}</div></div>
          <div class="kv-item"><label>状态 / 编写人</label><div><span class="badge badge-blue">${esc(t.status)}</span> · ${esc(t.author_staff)}</div></div>
          <div class="kv-item"><label>建店SLA / 奖励</label><div>${t.sla_days} 天 · ${t.reward_points} 积分 (¥${t.reward_yuan})</div></div>
          <div class="kv-item"><label>适用平台</label><div>${esc(t.platform || t.target_kind)}</div></div>
        </div>
        <p style="margin:6px 0;font-size:12.5px;color:var(--ink-secondary);">${esc(t.summary)}</p>
        ${(t.stages || []).map((stg) => `
          <div class="panel-card">
            <div class="panel-head">
              <h3>${esc(stg.stage_code)} · ${esc(stg.title)}</h3>
              <span class="badge badge-gray">${esc(stg.duration_note)}</span>
            </div>
            <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;">
              ${(stg.steps || []).map((s) => `
                <div style="border:1px solid var(--border-light);border-radius:8px;padding:10px 12px;background:#fafcff;">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">
                    <strong>${esc(s.step_code)} · ${esc(s.title)}</strong>
                    <div class="op-btns">
                      ${window.LedgerTutorials && window.LedgerTutorials.renderPageNodeTutorialChip ? window.LedgerTutorials.renderPageNodeTutorialChip(`STEP-${s.step_code}`, `🎬 ${s.step_code} 视频`) : ""}
                      ${s.require_review ? `<span class="badge badge-purple">需主管审</span>` : ""}
                      ${s.cross_gate_rule ? `<span class="badge badge-amber mono">锁:${esc(s.cross_gate_rule)}</span>` : ""}
                    </div>
                  </div>
                  ${s.warn_text ? `<div style="color:var(--red-ink);font-size:12px;font-weight:700;margin-top:4px;">🚨 ${esc(s.warn_text)}</div>` : ""}
                  <div style="font-size:12px;color:var(--ink-secondary);margin-top:4px;white-space:pre-line;">${esc(s.guide)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        `).join("")}
      `;
      openDrawer("标准开店教程预览", t.title, html);
    } catch (e) {
      toast(e.message, "error");
    }
  }

  function openDispatchDrawer(presetLpId = "lp-wyq", presetPlat = "xianyu") {
    const { state, openDrawer, closeDrawer, apiCall, reloadData, toast, esc } = B();
    const b = state.boot;
    const lps = b.legal_persons || [];
    const ents = b.business_entities || [];
    const alis = b.alipay_accounts || [];
    const platLabels = (b.meta && b.meta.platform_labels) || {};
    const covMap = {};
    for (const c of ((b.gap_overview && b.gap_overview.tutorial_coverage) || [])) {
      covMap[c.platform] = c.has_published;
    }

    const html = `
      <div id="dispatch-err" class="form-error-box hidden"></div>
      <form id="dispatch-form" class="form-grid">
        <div class="form-field">
          <label>开店任务类型 *</label>
          <select id="dp-kind" class="select-control">
            <option value="platform">🛍 新开业务平台店铺/账号（5 步极速开店）</option>
            <option value="alipay">💳 新开企业支付宝账户（5 步极速开户）</option>
          </select>
        </div>
        <div class="form-field">
          <label>指派开店执行员工 *</label>
          <select id="dp-staff" class="select-control">
            <option value="赵宇">赵宇</option>
            <option value="陈晓雯">陈晓雯</option>
            <option value="林婷">林婷</option>
            <option value="李航">李航</option>
          </select>
        </div>
        <div class="form-field">
          <label>所属委托客户 *</label>
          <select id="dp-lp" class="select-control">
            ${lps.map((lp) => `<option value="${esc(lp.id)}" ${lp.id === presetLpId ? "selected" : ""}>${esc(lp.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>归属营业执照主体 *</label>
          <select id="dp-ent" class="select-control">
            ${ents.map((e) => `<option value="${esc(e.id)}" ${e.legal_person_id === presetLpId ? "selected" : ""}>${esc(e.entity_code)} · ${esc(e.entity_name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field span-2" id="dp-plat-field">
          <label>目标业务平台（无需等教程审批，可直接挂单开卖）*</label>
          <select id="dp-plat" class="select-control">
            ${Object.entries(platLabels).map(([k, v]) => `
              <option value="${esc(k)}" ${k === presetPlat ? "selected" : ""}>
                ${covMap[k] ? "✅ [有参考教程]" : "⚡ [可直接开卖]"} ${esc(v)} (${esc(k)})
              </option>
            `).join("")}
          </select>
        </div>
        <div class="form-field span-2" id="dp-ali-field">
          <label>关联的企业支付宝（选填，不阻塞开店与上架）</label>
          <select id="dp-ali" class="select-control">
            <option value="">-- 暂不绑定或非企支直连通道 --</option>
            ${alis.filter((a) => a.trade_direction === "sales_only").map((a) => `<option value="${esc(a.id)}" ${a.id === "ali-18" ? "selected" : ""}>${esc(a.account_code)} · ${esc(a.account_name)} (${esc(a.entity_code)})</option>`).join("")}
          </select>
        </div>
        <div class="form-field span-2">
          <label>拟建店铺 / 账户展示名称 *</label>
          <input id="dp-name" class="input-control" value="" placeholder="如：山屿严选生活4店 / 星澜微信小店3店" required />
        </div>
      </form>
    `;

    const footer = `
      <button type="button" class="btn btn-outline" id="btn-dp-cancel">取消</button>
      <button type="button" class="btn btn-primary" id="btn-dp-submit">🚀 确认创建台账槽位并派发教程单</button>
    `;
    openDrawer("按缺口统筹派单", "新建开店/开户标准作业任务单", html, footer);

    document.getElementById("btn-dp-cancel").onclick = closeDrawer;
    document.getElementById("btn-dp-submit").onclick = async () => {
      const errEl = document.getElementById("dispatch-err");
      errEl.classList.add("hidden");
      try {
        const res = await apiCall("/api/gap/dispatch-case", "POST", {
          target_kind: document.getElementById("dp-kind").value,
          assigned_staff: document.getElementById("dp-staff").value,
          legal_person_id: document.getElementById("dp-lp").value,
          business_entity_id: document.getElementById("dp-ent").value,
          platform: document.getElementById("dp-plat").value,
          alipay_account_id: document.getElementById("dp-ali").value,
          display_name: document.getElementById("dp-name").value.trim(),
        });
        toast("已成功派发开店任务单并生成全流程节点实例！", "success");
        closeDrawer();
        await reloadData();
        if (res.case_id) openWizardModal(res.case_id);
      } catch (e) {
        errEl.textContent = "⛔ " + e.message;
        errEl.classList.remove("hidden");
      }
    };
  }

  // ==================== 12. 主管编排器 DOM 状态同步与保存 ====================
  function syncDraftFromInputs() {
    const d = B().state.authorDraft;
    if (!d || !document.getElementById("au-code")) return d;
    d.code = document.getElementById("au-code").value.trim();
    d.platform = document.getElementById("au-platform").value;
    d.target_kind = d.platform ? "platform" : (d.target_kind || "platform");
    d.title = document.getElementById("au-title").value.trim();
    d.version = document.getElementById("au-version").value.trim() || "v1.0";
    d.sla_days = Number(document.getElementById("au-sla").value || 14);
    d.reward_points = Number(document.getElementById("au-points").value || 8);
    d.summary = document.getElementById("au-summary").value.trim();

    document.querySelectorAll(".au-stg-code").forEach((el) => {
      const s = Number(el.dataset.sidx);
      if (d.stages[s]) d.stages[s].stage_code = el.value.trim();
    });
    document.querySelectorAll(".au-stg-title").forEach((el) => {
      const s = Number(el.dataset.sidx);
      if (d.stages[s]) d.stages[s].title = el.value.trim();
    });
    document.querySelectorAll(".au-stg-dur").forEach((el) => {
      const s = Number(el.dataset.sidx);
      if (d.stages[s]) d.stages[s].duration_note = el.value.trim();
    });

    document.querySelectorAll(".au-stp-code").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].step_code = el.value.trim();
    });
    document.querySelectorAll(".au-stp-title").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].title = el.value.trim();
    });
    document.querySelectorAll(".au-stp-guide").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].guide = el.value;
    });
    document.querySelectorAll(".au-stp-warn").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].warn_text = el.value;
    });
    document.querySelectorAll(".au-stp-gate").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].cross_gate_rule = el.value.trim();
    });
    document.querySelectorAll(".au-stp-rev").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].require_review = el.checked ? 1 : 0;
    });
    document.querySelectorAll(".au-stp-lockin").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      if (d.stages[s] && d.stages[s].steps[p]) d.stages[s].steps[p].unlock_vault_lockin = el.checked ? 1 : 0;
    });
    document.querySelectorAll(".au-stp-mat").forEach((el) => {
      const s = Number(el.dataset.sidx), p = Number(el.dataset.pidx);
      const lbl = el.value.trim();
      if (d.stages[s] && d.stages[s].steps[p]) {
        d.stages[s].steps[p].materials = lbl
          ? [{ field_key: el.dataset.matkey || `mat_${s}_${p}`, label: lbl, kind: "text", required: 1, placeholder: "请按要求填写留痕信息（禁填0）" }]
          : [];
      }
    });
    return d;
  }

  function startNewPlatformDraft(platformKey) {
    const { state, renderSidebar, renderCurrentView } = B();
    const platLabels = (state.boot && state.boot.meta && state.boot.meta.platform_labels) || {};
    const label = platLabels[platformKey] || platformKey;
    const upper = (platformKey || "NEW").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    state.authorDraft = {
      id: "",
      code: `TPL-${upper}-V1`,
      target_kind: "platform",
      platform: platformKey,
      title: `${label}标准入驻、防关联配置与财务清算绑定教程`,
      version: "v1.0",
      summary: `主管实操验证通过：涵盖${label}独立家宽IP核验、营业执照亮照认证、AdsPower免明文托管及专属结算账户映射。`,
      sla_days: 10,
      reward_points: 8,
      reward_yuan: 100,
      stages: [
        {
          stage_code: "P1",
          title: `阶段 1 · ${label}环境隔离与主体入驻实名`,
          duration_note: "第 1~2 天",
          steps: [
            {
              step_code: "P01",
              title: "锁定 1:1 独占家宽代理 IP 并配置唯一 AdsPower 专窗",
              guide: "1. 严格执行「1 条家宽返代 IP = 只绑定 1 个 AdsPower 浏览器窗口」（该窗口内可开不同平台各 1 店，严禁同平台多店或跨窗口共用）；\n2. 绑定专用手机号并初始化新密码单向锁入 Google 密码库。",
              warn_text: "严禁 2 个窗口共用 1 条家宽 IP，严禁同平台多店共 IP！严禁本机真实网络裸连登录！",
              require_review: 0,
              unlock_vault_lockin: 1,
              cross_gate_rule: "",
              materials: [{ field_key: "px_bind_code", label: "绑定的家宽编号与AdsPower窗口号", kind: "text", required: 1 }],
            },
            {
              step_code: "P02",
              title: "上传受托执照并预约委托客户法人完成实名扫脸认证",
              guide: "1. 上传清晰营业执照原件图；\n2. 全程录屏客户法人本人配合扫脸直至出现认证成功绿色回执页。",
              warn_text: "录像必须包含最终认证成功页面，严禁中途停止录制！",
              require_review: 1,
              unlock_vault_lockin: 0,
              cross_gate_rule: "",
              materials: [{ field_key: "cert_pass_proof", label: "主体实名通过截图与扫脸留痕文件名", kind: "text", required: 1 }],
            },
          ],
        },
        {
          stage_code: "P2",
          title: `阶段 2 · 保证金缴纳、财务槽映射与首单闭环`,
          duration_note: "第 3~5 天",
          steps: [
            {
              step_code: "P03",
              title: "绑定结算商户号/企业支付宝并缴纳类目保证金",
              guide: "1. 完成对应结算通道绑定并将商户号写入本账号财务预留槽；\n2. 登记保证金原路退回账户。",
              warn_text: "采购号与销售号严格互斥，严禁绑定因公采购支付宝收款！",
              require_review: 1,
              unlock_vault_lockin: 0,
              cross_gate_rule: "",
              materials: [{ field_key: "fin_mch_proof", label: "结算商户号及保证金出资户尾号", kind: "text", required: 1 }],
            },
          ],
        },
      ],
    };
    state.view = "sup_authoring";
    renderSidebar();
    renderCurrentView();
  }

  // ==================== 13. 全局点击事件代理（三端与教程引擎专用） ====================
  function bindPortalEvents() {
    document.getElementById("wizard-modal-close").addEventListener("click", closeWizardModal);
    document.getElementById("wizard-modal-backdrop").addEventListener("click", closeWizardModal);

    // 顶栏角色切换器
    const capBtn = document.getElementById("btn-dispatch-cap");
    if (capBtn) {
      capBtn.addEventListener("click", () => {
        openDispatchCapacityDrawer();
      });
    }
    document.getElementById("role-portal-switcher").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-portal-role]");
      if (!btn) return;
      const role = btn.dataset.portalRole;
      await switchPortalRole(role);
    });

    const supSelEl = document.getElementById("supervisor-staff-select");
    if (supSelEl) {
      supSelEl.addEventListener("change", async (e) => {
        const { state, reloadData } = B();
        state.supStaffChoice = e.target.value;
        if (state.viewerRole === "supervisor") {
          state.viewerStaff = state.supStaffChoice;
          state.anomalyData = null;
          ensureAnomalyState();
          state.anomalyFilter.category = "all";
          state.anomalyFilter.sub_type = "all";
          state.anomalyFilter.page = 1;
          state.view = state.viewerStaff === "周安" ? "platforms" : "gov_sup_published";
          updateTopbarPortalUI();
          await reloadData();
        }
      });
    }

    document.getElementById("employee-staff-select").addEventListener("change", async (e) => {
      const { state, reloadData } = B();
      state.empStaffChoice = e.target.value;
      if (state.viewerRole === "employee") {
        state.viewerStaff = state.empStaffChoice;
        state.empTotpCache = {};
        state.anomalyData = null;
        ensureAnomalyState();
        state.anomalyFilter.category = "all";
        state.anomalyFilter.sub_type = "all";
        state.anomalyFilter.page = 1;
        updateTopbarPortalUI();
        await reloadData();
      }
    });

    // 员工动态码倒计时每秒跳动并在归零时自动刷新
    setInterval(() => {
      const { state, renderCurrentView } = B();
      if (state.viewerRole !== "employee") return;
      let changed = false;
      for (const [cid, info] of Object.entries(state.empTotpCache || {})) {
        if (info && info.remaining_seconds > 0) {
          info.remaining_seconds -= 1;
          changed = true;
          if (info.remaining_seconds <= 0) {
            delete state.empTotpCache[cid];
          }
        }
      }
      if (changed && state.view === "emp_adspower") {
        renderCurrentView();
      }
    }, 1000);

    document.body.addEventListener("click", async (e) => {
      const { state, apiCall, toast, reloadData, renderSidebar, renderCurrentView } = B();

      // 游戏化闯关：单条小动作打卡
      const subBtn = e.target.closest("[data-quest-subcheck]");
      if (subBtn) {
        e.stopPropagation();
        const cid = subBtn.dataset.questSubcheck;
        const subKey = subBtn.dataset.subKey;
        const detail = state.activeWizardDetail;
        const q = detail && detail.id === cid ? ensureCaseQuest(detail) : ensureQuestStore()[cid];
        if (q) {
          if (!q.subChecks) q.subChecks = {};
          q.subChecks[subKey] = !q.subChecks[subKey];
          saveQuestStore();
          if (q.subChecks[subKey]) playQuestTone("tick");
          renderActiveWizardModal();
        }
        return;
      }

      // 游戏化闯关：切换本关内嵌 Claude 教学视频（或切到 16:27 全片自动寻址）
      const pickVidBtn = e.target.closest("[data-quest-pick-vid]");
      if (pickVidBtn) {
        e.stopPropagation();
        const cid = pickVidBtn.dataset.questPickVid;
        const vslug = pickVidBtn.dataset.vidSlug;
        const seekSec = Number(pickVidBtn.dataset.seekSec || 0);
        const detail = state.activeWizardDetail;
        const q = detail && detail.id === cid ? ensureCaseQuest(detail) : ensureQuestStore()[cid];
        if (q) {
          q.selectedVideoSlug = vslug;
          saveQuestStore();
        }
        renderActiveWizardModal();
        const vid = document.getElementById("quest-stage-video");
        if (vid) {
          if (seekSec > 0) {
            vid.addEventListener("loadedmetadata", () => {
              try {
                vid.currentTime = seekSec;
                vid.play().catch(() => {});
              } catch (_) {}
            }, { once: true });
          } else {
            vid.play().catch(() => {});
          }
        }
        return;
      }

      // 游戏化闯关：切换音效开关
      if (e.target.closest("[data-quest-sound-toggle]")) {
        e.stopPropagation();
        state.questSoundOn = !isQuestSoundEnabled();
        try {
          localStorage.setItem("quest_sound_on", state.questSoundOn ? "1" : "0");
        } catch (_) {}
        if (state.questSoundOn) playQuestTone("tick");
        renderActiveWizardModal();
        return;
      }

      // 通关后顺手开下一家待办店铺
      const nextCaseBtn = e.target.closest("[data-quest-next-case]");
      if (nextCaseBtn) {
        e.stopPropagation();
        await openWizardModal(nextCaseBtn.dataset.questNextCase, null);
        return;
      }

      // 切换极速开店卡片墙 / 表格视图
      const viewModeBtn = e.target.closest("[data-onboard-view-mode]");
      if (viewModeBtn) {
        e.stopPropagation();
        state.onboardBossViewMode = viewModeBtn.dataset.onboardViewMode;
        renderCurrentView();
        return;
      }

      // 任务式 5 步开店引导：1. 完成当前步并顺推进入下一关
      const questCompleteBtn = e.target.closest("[data-quest-complete]");
      if (questCompleteBtn) {
        e.stopPropagation();
        const cid = questCompleteBtn.dataset.questComplete;
        const stepNum = Number(questCompleteBtn.dataset.questStep || 1);
        const detail = state.activeWizardDetail;
        const allSteps = [];
        for (const stg of (detail && detail.stages) || []) {
          for (const stp of stg.steps || []) allSteps.push(stp);
        }
        const q = detail && detail.id === cid ? ensureCaseQuest(detail, allSteps) : ensureQuestStore()[cid];
        const stepObj = FAST_5_STEPS.find((s) => s.num === stepNum);
        const wasDone = Boolean(stepObj && q.done[stepObj.id]);
        if (stepObj) {
          q.done[stepObj.id] = true;
          if (!q.subChecks) q.subChecks = {};
          (stepObj.actions || []).forEach((_, idx) => { q.subChecks[`${stepObj.id}_${idx}`] = true; });
          if (q.skipped) delete q.skipped[stepObj.id];
          q.selectedVideoSlug = "";
        }
        q.activeNum = stepNum < 5 ? stepNum + 1 : 6;
        state.questGuard = null;
        saveQuestStore();
        renderActiveWizardModal();
        renderCurrentView();
        if (!wasDone) {
          playQuestTone(stepNum === 5 ? "victory" : "stage_clear");
          spawnQuestConfetti(document.getElementById("quest-shell-root"), stepNum === 5 ? 32 : 20);
        }
        toast(wasDone ? `已进入第 ${Math.min(5, q.activeNum)} 关` : (stepNum < 5 ? `✅ 第 ${stepNum} 关通关（+${stepObj ? stepObj.xp : 100} 经验），已解锁第 ${stepNum + 1} 关` : "🎉 5 关全部通关，可立即挂网开卖！"), "success");
        return;
      }

      // 2. 点击顶部进度节点（向前跳未完成关卡 -> 弹跳步提醒；向后回溯已完成 -> 弹回溯提醒）
      const questNavBtn = e.target.closest("[data-quest-nav]");
      if (questNavBtn) {
        e.stopPropagation();
        const cid = questNavBtn.dataset.questNav;
        const targetNum = Number(questNavBtn.dataset.questTarget || 1);
        const detail = state.activeWizardDetail;
        const allSteps = [];
        for (const stg of (detail && detail.stages) || []) {
          for (const stp of stg.steps || []) allSteps.push(stp);
        }
        const q = detail && detail.id === cid ? ensureCaseQuest(detail, allSteps) : ensureQuestStore()[cid];
        const fromNum = Number(q.activeNum || 1);
        if (targetNum === fromNum) return;

        if (targetNum > fromNum) {
          const unhandled = FAST_5_STEPS
            .filter((fs) => fs.num < targetNum && !q.done[fs.id] && !(q.skipped && q.skipped[fs.id]))
            .map((fs) => fs.num);
          if (unhandled.length > 0) {
            state.questGuard = {
              caseId: cid,
              mode: "skip_forward",
              fromNum,
              targetNum,
              skippedNums: unhandled,
              selectedReason: "",
            };
            renderActiveWizardModal();
            return;
          }
          q.activeNum = targetNum;
          state.questGuard = null;
          saveQuestStore();
          renderActiveWizardModal();
          return;
        }

        const targetFs = FAST_5_STEPS.find((fs) => fs.num === targetNum);
        if (targetFs && (q.done[targetFs.id] || (q.skipped && q.skipped[targetFs.id]))) {
          state.questGuard = {
            caseId: cid,
            mode: "backtrack",
            fromNum,
            targetNum,
            skippedNums: [],
            selectedReason: "",
          };
          renderActiveWizardModal();
          return;
        }
        q.activeNum = targetNum;
        state.questGuard = null;
        saveQuestStore();
        renderActiveWizardModal();
        return;
      }

      // 3. 点击「回看上一步」-> 触发回溯温馨确认
      const questBackBtn = e.target.closest("[data-quest-back]");
      if (questBackBtn) {
        e.stopPropagation();
        const cid = questBackBtn.dataset.questBack;
        const fromNum = Number(questBackBtn.dataset.questFrom || 2);
        state.questGuard = {
          caseId: cid,
          mode: "backtrack",
          fromNum,
          targetNum: Math.max(1, fromNum - 1),
          skippedNums: [],
          selectedReason: "",
        };
        renderActiveWizardModal();
        return;
      }

      // 4. 点击「暂时跳过这步」-> 触发跳步温馨确认
      const questSkipReqBtn = e.target.closest("[data-quest-skip-req]");
      if (questSkipReqBtn) {
        e.stopPropagation();
        const cid = questSkipReqBtn.dataset.questSkipReq;
        const stepNum = Number(questSkipReqBtn.dataset.questStep || 1);
        state.questGuard = {
          caseId: cid,
          mode: "skip_current",
          fromNum: stepNum,
          targetNum: Math.min(6, stepNum + 1),
          skippedNums: [stepNum],
          selectedReason: "",
        };
        renderActiveWizardModal();
        return;
      }

      // 5. 警告卡片内的原因选项点击
      const reasonChip = e.target.closest("[data-quest-guard-reason]");
      if (reasonChip && state.questGuard) {
        e.stopPropagation();
        const act = reasonChip.dataset.reasonAction || "select";
        const g = state.questGuard;
        if (act === "cancel") {
          state.questGuard = null;
          renderActiveWizardModal();
          return;
        }
        if (act === "go_first_pending") {
          const detail = state.activeWizardDetail;
          const q = detail ? ensureCaseQuest(detail) : null;
          const firstNum = (g.skippedNums && g.skippedNums[0]) || 1;
          if (q) q.activeNum = firstNum;
          state.questGuard = null;
          saveQuestStore();
          renderActiveWizardModal();
          toast(`已回到第 ${firstNum} 步继续办理`, "info");
          return;
        }
        g.selectedReason = reasonChip.dataset.questGuardReason;
        renderActiveWizardModal();
        return;
      }

      // 6. 警告卡片：取消 / 优先回做前置步
      const guardCancel = e.target.closest("[data-quest-guard-cancel]");
      if (guardCancel) {
        e.stopPropagation();
        const jumpPending = Number(guardCancel.dataset.jumpPending || 0);
        if (jumpPending > 0 && jumpPending <= 5 && state.activeWizardDetail) {
          const q = ensureCaseQuest(state.activeWizardDetail);
          q.activeNum = jumpPending;
          saveQuestStore();
        }
        state.questGuard = null;
        renderActiveWizardModal();
        return;
      }

      // 7. 警告卡片：确认跳步（软放行，记录跳过原因）
      const guardConfirmSkip = e.target.closest("[data-quest-guard-confirm-skip]");
      if (guardConfirmSkip && state.questGuard) {
        e.stopPropagation();
        const cid = guardConfirmSkip.dataset.questGuardConfirmSkip;
        const g = state.questGuard;
        const q = ensureQuestStore()[cid] || ensureCaseQuest(state.activeWizardDetail);
        const reason = g.selectedReason || "现场灵活跳步（稍后补办）";
        if (!q.skipped) q.skipped = {};
        for (const n of g.skippedNums || []) {
          const fs = FAST_5_STEPS.find((s) => s.num === n);
          if (fs && !q.done[fs.id]) q.skipped[fs.id] = reason;
        }
        q.activeNum = Math.min(6, g.targetNum);
        state.questGuard = null;
        saveQuestStore();
        renderActiveWizardModal();
        renderCurrentView();
        toast(`↷ 已跳过前置步骤（${reason}），当前进入第 ${Math.min(5, q.activeNum)} 步`, "info");
        return;
      }

      // 8. 警告卡片：仅回溯查看（保留完成状态）
      const guardBackView = e.target.closest("[data-quest-guard-back-view]");
      if (guardBackView) {
        e.stopPropagation();
        const cid = guardBackView.dataset.questGuardBackView;
        const targetNum = Number(guardBackView.dataset.target || 1);
        const q = ensureQuestStore()[cid] || ensureCaseQuest(state.activeWizardDetail);
        q.activeNum = targetNum;
        state.questGuard = null;
        saveQuestStore();
        renderActiveWizardModal();
        return;
      }

      // 9. 警告卡片：回溯重做（清除该步已完成状态）
      const guardBackRedo = e.target.closest("[data-quest-guard-back-redo]");
      if (guardBackRedo) {
        e.stopPropagation();
        const cid = guardBackRedo.dataset.questGuardBackRedo;
        const targetNum = Number(guardBackRedo.dataset.target || 1);
        const q = ensureQuestStore()[cid] || ensureCaseQuest(state.activeWizardDetail);
        const fs = FAST_5_STEPS.find((s) => s.num === targetNum);
        if (fs) {
          delete q.done[fs.id];
          if (q.skipped) delete q.skipped[fs.id];
        }
        q.activeNum = targetNum;
        state.questGuard = null;
        saveQuestStore();
        renderActiveWizardModal();
        renderCurrentView();
        toast(`↩ 已回溯到第 ${targetNum} 步准备重做`, "info");
        return;
      }

      const finishClose = e.target.closest("#btn-quest-finish-close");
      if (finishClose) {
        e.stopPropagation();
        closeWizardModal();
        return;
      }

      // 弹窗内快捷跳转到专窗/密码页
      const closeWizJump = e.target.closest("[data-close-wizard-jump]");
      if (closeWizJump) {
        closeWizardModal();
      }

      // 打开一步一屏向导大弹窗
      const openWiz = e.target.closest("[data-open-wizard]");
      if (openWiz) {
        e.stopPropagation();
        await openWizardModal(openWiz.dataset.openWizard, openWiz.dataset.wizardStep || null);
        return;
      }

      // 切换向导内的步骤节点（含 locked 只读预览）
      const focusNode = e.target.closest("[data-wizard-focus]");
      if (focusNode) {
        e.stopPropagation();
        state.activeWizardStepCode = focusNode.dataset.wizardFocus;
        state.wizVideoSlug = null;
        renderActiveWizardModal();
        return;
      }

      // 切换向导内的配套教学短片
      const wizVidBtn = e.target.closest("[data-wiz-video-slug]");
      if (wizVidBtn) {
        e.stopPropagation();
        state.wizVideoSlug = wizVidBtn.dataset.wizVideoSlug;
        renderActiveWizardModal();
        return;
      }

      // 员工视频课堂：折叠/切换页签/点选分集/全片按章节秒跳
      if (e.target.closest("[data-toggle-video-classroom]")) {
        e.stopPropagation();
        state.empVideoCollapsed = !(state.empVideoCollapsed === true);
        renderCurrentView();
        return;
      }
      const vidTabBtn = e.target.closest("[data-video-tab]");
      if (vidTabBtn) {
        e.stopPropagation();
        state.empVideoTab = vidTabBtn.dataset.videoTab;
        const vlib = (state.boot && state.boot.tutorial_video_library) || {};
        if (state.empVideoTab === "chapters" && (vlib.chapters || []).length) {
          state.empVideoSlug = vlib.chapters[0].slug;
        } else if (state.empVideoTab === "supplements" && (vlib.supplements || []).length) {
          state.empVideoSlug = vlib.supplements[0].slug;
        }
        renderCurrentView();
        return;
      }
      const vidSlugBtn = e.target.closest("[data-video-slug]");
      if (vidSlugBtn) {
        e.stopPropagation();
        state.empVideoSlug = vidSlugBtn.dataset.videoSlug;
        renderCurrentView();
        const vid = document.getElementById("emp-classroom-video");
        if (vid) vid.play().catch(() => {});
        return;
      }
      const seekBtn = e.target.closest("[data-video-seek]");
      if (seekBtn) {
        e.stopPropagation();
        const vid = document.getElementById("emp-classroom-video");
        if (vid) {
          const sec = Number(seekBtn.dataset.videoSeek || 0);
          vid.currentTime = sec;
          vid.play().catch(() => {});
        }
        return;
      }

      // 跳转到异常分类处置台并预选分类
      const jumpAnomCat = e.target.closest("[data-jump-anomaly-cat]");
      if (jumpAnomCat) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.category = jumpAnomCat.dataset.jumpAnomalyCat || "all";
        f.sub_type = "all";
        f.page = 1;
        state.view = "emp_anomalies";
        renderSidebar();
        renderCurrentView();
        await fetchAnomaliesData();
        return;
      }

      // 异常分类处置台：分类 / 子类 / 范围 / 紧急度 / 工单状态 / 搜索 / 分页 / 一键提报
      const anomCatBtn = e.target.closest("[data-anom-cat]");
      if (anomCatBtn) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.category = anomCatBtn.dataset.anomCat || "all";
        f.sub_type = "all";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      const anomSubBtn = e.target.closest("[data-anom-sub]");
      if (anomSubBtn) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.sub_type = anomSubBtn.dataset.anomSub || "all";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      const anomScopeBtn = e.target.closest("[data-anom-scope]");
      if (anomScopeBtn) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.scope = anomScopeBtn.dataset.anomScope || "all";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      const anomSevBtn = e.target.closest("[data-anom-sev]");
      if (anomSevBtn) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.severity = anomSevBtn.dataset.anomSev || "all";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      const anomTsBtn = e.target.closest("[data-anom-tstate]");
      if (anomTsBtn) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.ticket_state = anomTsBtn.dataset.anomTstate || "all";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      const anomPageBtn = e.target.closest("[data-anom-page]");
      if (anomPageBtn && !anomPageBtn.disabled) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        f.page = Math.max(1, Number(anomPageBtn.dataset.anomPage || 1));
        await fetchAnomaliesData();
        return;
      }
      if (e.target.closest("#btn-anom-search")) {
        e.stopPropagation();
        const f = ensureAnomalyState();
        const inp = document.getElementById("anom-search-input");
        f.q = inp ? inp.value.trim() : "";
        f.page = 1;
        await fetchAnomaliesData();
        return;
      }
      if (e.target.closest("#btn-anom-reset")) {
        e.stopPropagation();
        state.anomalyFilter = {
          category: "all",
          sub_type: "all",
          severity: "all",
          scope: "all",
          ticket_state: "all",
          q: "",
          page: 1,
          page_size: 20,
        };
        await fetchAnomaliesData();
        return;
      }
      const anomRepBtn = e.target.closest("[data-anomaly-report]");
      if (anomRepBtn) {
        e.stopPropagation();
        const node = anomRepBtn.dataset.anomRNode || "";
        const label = anomRepBtn.dataset.anomRLabel || "提报处置";
        const defaultNote = `${node} 已现场核实异常情况，请主管/行政协同处理`;
        const note = window.prompt(`【${label}】请输入处置确认/情况说明（严禁留空或填 0）：`, defaultNote);
        if (note === null) return;
        const cleanNote = note.trim();
        if (!cleanNote || cleanNote === "0") {
          toast("⛔ 异常处置说明不能为空且严禁填 0 敷衍过关", "error");
          return;
        }
        try {
          const r = await apiCall("/api/anomalies/report-action", "POST", {
            anomaly_key: anomRepBtn.dataset.anomalyReport,
            category: anomRepBtn.dataset.anomRCat,
            sub_type: anomRepBtn.dataset.anomRSub,
            node_code: node,
            action_kind: anomRepBtn.dataset.anomRKind || "shop_escalate",
            note: cleanNote,
          });
          toast(`✅ 已登记工单：${(r.ticket && r.ticket.action_label) || label}`, "success");
          await reloadData();
          await fetchAnomaliesData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 员工/操作员在向导内单向锁入密码 & 同步 AdsPower
      const lockInBtn = e.target.closest("#btn-wiz-lockin-save");
      if (lockInBtn) {
        e.stopPropagation();
        const pwd = (document.getElementById("wiz-lockin-pwd").value || "").trim();
        const acc = (document.getElementById("wiz-lockin-acc").value || "").trim();
        const sec = (document.getElementById("wiz-lockin-sec").value || "").trim();
        if (pwd.length < 6) {
          toast("新设密码长度至少 6 位", "error");
          return;
        }
        try {
          const r = await apiCall("/api/vault/employee-lock-in", "POST", {
            target_table: lockInBtn.dataset.targetKind === "alipay" ? "alipay_accounts" : "platform_accounts",
            target_id: lockInBtn.dataset.targetId,
            title: lockInBtn.dataset.caseTitle,
            login_account: acc,
            login_password: pwd,
            secondary_password: sec,
          });
          document.getElementById("wiz-lockin-pwd").value = "";
          document.getElementById("wiz-lockin-sec").value = "";
          toast(r.message || "密码已单向加密锁库并注入 AdsPower！", "success");
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 提交当前步骤材料
      const subStepBtn = e.target.closest("#btn-wiz-submit-step");
      if (subStepBtn) {
        e.stopPropagation();
        const materials = {};
        document.querySelectorAll(".wiz-mat-input").forEach((inp) => {
          materials[inp.dataset.matKey] = inp.value.trim();
          if (inp.value.trim() === "0") {
            toast("⛔ 严禁填纯数字 0！若暂无数据请如实填写『待核』", "error");
          }
        });
        const confirmEl = document.getElementById("wiz-step-confirm");
        const confirmed = confirmEl ? confirmEl.checked : true;
        try {
          const r = await apiCall("/api/onboarding/submit-step", "POST", {
            case_id: subStepBtn.dataset.caseId,
            step_code: subStepBtn.dataset.stepCode,
            materials,
            confirmed,
          });
          toast(r.status === "approved" ? "✅ 本步已完成并自动进入下一步！" : "📤 材料已提交 (v" + r.version_no + ")，等待主管审核！", "success");
          state.activeWizardDetail = r.case_detail;
          state.activeWizardStepCode = r.case_detail.current_step_code || subStepBtn.dataset.stepCode;
          renderActiveWizardModal();
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 主管/老板审核步骤材料（通过 / 打回）
      const revBtn = e.target.closest("[data-wiz-review]");
      if (revBtn) {
        e.stopPropagation();
        const verdict = revBtn.dataset.wizReview;
        const note = (document.getElementById("wiz-review-note").value || "").trim();
        try {
          const r = await apiCall("/api/onboarding/review-step", "POST", {
            case_id: revBtn.dataset.caseId,
            step_code: revBtn.dataset.stepCode,
            verdict,
            review_note: note,
          });
          toast(verdict === "approve" ? "✅ 审核通过！下游关联限制已同步刷新" : "已打回员工重交（历史意见已保留）", "success");
          state.activeWizardDetail = r.case_detail;
          state.activeWizardStepCode = r.case_detail.current_step_code || revBtn.dataset.stepCode;
          renderActiveWizardModal();
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 员工提交双闸跳步申请
      const reqSkipBtn = e.target.closest("#btn-wiz-req-skip");
      if (reqSkipBtn) {
        e.stopPropagation();
        const reason = (document.getElementById("wiz-skip-reason").value || "").trim();
        try {
          const r = await apiCall("/api/onboarding/skip-request", "POST", {
            case_id: reqSkipBtn.dataset.caseId,
            step_code: reqSkipBtn.dataset.stepCode,
            reason,
          });
          toast("已提交跳步申请，待老板终审裁决", "info");
          state.activeWizardDetail = r.case_detail;
          renderActiveWizardModal();
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 老板裁决跳步申请
      const bossSkipBtn = e.target.closest("[data-boss-skip-verdict]");
      if (bossSkipBtn) {
        e.stopPropagation();
        const verdict = bossSkipBtn.dataset.verdict;
        const note = window.prompt(verdict === "approve" ? "请输入老板特批放行备注：" : "请输入驳回跳步申请的意见：", verdict === "approve" ? "特殊采购号场景特批放行" : "违反企业店合规铁律，严禁跳步，必须补齐企业管家授权！");
        if (note === null) return;
        try {
          const r = await apiCall("/api/onboarding/skip-verdict", "POST", {
            skip_id: bossSkipBtn.dataset.bossSkipVerdict,
            verdict,
            boss_note: note,
          });
          toast(verdict === "approve" ? "已特批跳过该步" : "已驳回违规跳步申请", "success");
          if (state.activeWizardCaseId && r.case_detail && r.case_detail.id === state.activeWizardCaseId) {
            state.activeWizardDetail = r.case_detail;
            renderActiveWizardModal();
          }
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 预览模板
      const prevTpl = e.target.closest("[data-preview-tpl]");
      if (prevTpl) {
        e.stopPropagation();
        await openTemplatePreviewDrawer(prevTpl.dataset.previewTpl);
        return;
      }

      // 老板终审新编教程上线
      const bossTplBtn = e.target.closest("[data-boss-tpl-verdict]");
      if (bossTplBtn) {
        e.stopPropagation();
        const verdict = bossTplBtn.dataset.verdict;
        try {
          await apiCall("/api/tutorials/publish-verdict", "POST", {
            template_id: bossTplBtn.dataset.bossTplVerdict,
            verdict,
            boss_note: verdict === "approve" ? "老板终审通过，准予正式上线派单" : "请补充防呆红字后再提审",
          });
          toast(verdict === "approve" ? "🎉 教程已正式上线！对应平台缺口现已开放派单" : "已退回主管草稿修订", "success");
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 主管打开/新建平台教程
      const startAu = e.target.closest("[data-start-author-plat]");
      if (startAu) {
        e.stopPropagation();
        if (state.viewerRole === "boss") {
          await switchPortalRole("supervisor");
        }
        startNewPlatformDraft(startAu.dataset.startAuthorPlat);
        return;
      }

      const editTpl = e.target.closest("[data-edit-tpl]");
      if (editTpl) {
        e.stopPropagation();
        try {
          const res = await apiCall(`/api/tutorials/template?id=${encodeURIComponent(editTpl.dataset.editTpl)}`);
          state.authorDraft = res.data;
          state.view = "sup_authoring";
          renderSidebar();
          renderCurrentView();
        } catch (err) {
          toast(err.message, "error");
        }
        return;
      }

      if (e.target.closest("#btn-close-author")) {
        state.authorDraft = null;
        renderCurrentView();
        return;
      }

      if (e.target.closest("#btn-au-add-stage")) {
        syncDraftFromInputs();
        state.authorDraft.stages.push({
          stage_code: `P${state.authorDraft.stages.length + 1}`,
          title: "新增阶段标题",
          duration_note: "1~2 天",
          steps: [{ step_code: `N0${state.authorDraft.stages.length + 1}`, title: "新原子步骤", guide: "", warn_text: "", require_review: 0, materials: [] }],
        });
        renderCurrentView();
        return;
      }

      const addStp = e.target.closest("[data-au-add-step]");
      if (addStp) {
        syncDraftFromInputs();
        const sIdx = Number(addStp.dataset.auAddStep);
        const stg = state.authorDraft.stages[sIdx];
        stg.steps.push({
          step_code: `P${sIdx + 1}S${stg.steps.length + 1}`,
          title: "新增原子操作步骤",
          guide: "填写明确的操作路径与核验点",
          warn_text: "",
          require_review: 0,
          materials: [{ field_key: `m_${Date.now()}`, label: "步骤执行回执说明", kind: "text", required: 1 }],
        });
        renderCurrentView();
        return;
      }

      const delStg = e.target.closest("[data-au-del-stage]");
      if (delStg) {
        syncDraftFromInputs();
        state.authorDraft.stages.splice(Number(delStg.dataset.auDelStage), 1);
        renderCurrentView();
        return;
      }

      const delStp = e.target.closest("[data-au-del-step]");
      if (delStp) {
        syncDraftFromInputs();
        const [sIdx, pIdx] = delStp.dataset.auDelStep.split(":").map(Number);
        state.authorDraft.stages[sIdx].steps.splice(pIdx, 1);
        renderCurrentView();
        return;
      }

      const saveAu = e.target.closest("[data-save-author]");
      if (saveAu) {
        const d = syncDraftFromInputs();
        const submitBoss = saveAu.dataset.saveAuthor === "1";
        try {
          await apiCall("/api/tutorials/save-template", "POST", {
            ...d,
            submit_for_boss: submitBoss,
          });
          toast(submitBoss ? "🚀 已保存并提交老板终审！" : "💾 教程草稿已保存", "success");
          state.authorDraft = null;
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 缺口派单抽屉
      const openDp = e.target.closest("[data-open-dispatch-modal]");
      if (openDp) {
        e.stopPropagation();
        openDispatchDrawer(openDp.dataset.openDispatchModal || "lp-wyq", "xianyu");
        return;
      }

      const quickDp = e.target.closest("[data-quick-dispatch-lp]");
      if (quickDp) {
        e.stopPropagation();
        openDispatchDrawer(quickDp.dataset.quickDispatchLp, quickDp.dataset.quickDispatchPlat);
        return;
      }

      // 员工领用 6 位 Authenticator 动态码
      const empTotpBtn = e.target.closest("[data-emp-fetch-totp]");
      if (empTotpBtn) {
        e.stopPropagation();
        const cid = empTotpBtn.dataset.empFetchTotp;
        try {
          const r = await apiCall("/api/vault/employee-totp", "POST", { credential_id: cid });
          state.empTotpCache[cid] = r.data;
          toast("已拿到 6 位实时动态数字验证码（自动填写登录）", "success");
          renderCurrentView();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 一键推送密码+fakey 同步至 AdsPower Authenticator
      const syncAdsBtn = e.target.closest("[data-sync-adspower-cred]");
      if (syncAdsBtn) {
        e.stopPropagation();
        try {
          const r = await apiCall("/api/adspower/sync-credential", "POST", {
            credential_id: syncAdsBtn.dataset.syncAdspowerCred,
            adspower_profile_id: syncAdsBtn.dataset.adsProfileId || "",
          });
          toast(r.data && r.data.message ? r.data.message : "已同步账号登录凭证至店铺专窗！", "success");
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      // 一键拉起 AdsPower 隔离专窗
      const openAdsWin = e.target.closest("[data-open-adspower-win]");
      if (openAdsWin) {
        e.stopPropagation();
        try {
          const r = await apiCall("/api/adspower/open-window", "POST", {
            adspower_profile_id: openAdsWin.dataset.openAdspowerWin,
          });
          toast(r.data && r.data.message ? r.data.message : "已发送打开店铺专窗指令", "success");
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }
    });

    document.body.addEventListener("change", async (e) => {
      if (e.target && e.target.id === "anom-page-size") {
        const f = ensureAnomalyState();
        f.page_size = Number(e.target.value || 20);
        f.page = 1;
        await fetchAnomaliesData();
      }
    });

    document.body.addEventListener("keydown", async (e) => {
      if (e.target && e.target.id === "anom-search-input" && e.key === "Enter") {
        e.preventDefault();
        const f = ensureAnomalyState();
        f.q = e.target.value.trim();
        f.page = 1;
        await fetchAnomaliesData();
      }
    });
  }

  function updateTopbarPortalUI() {
    const { state } = B();
    const role = state.viewerRole;
    document.querySelectorAll("#role-portal-switcher [data-portal-role]").forEach((b) => {
      b.classList.toggle("active", b.dataset.portalRole === role);
    });

    const supSel = document.getElementById("supervisor-staff-select");
    const empSel = document.getElementById("employee-staff-select");
    const vaultBtn = document.getElementById("btn-vault-status");
    const capBtn = document.getElementById("btn-dispatch-cap");
    const quickWrap = document.getElementById("boss-quick-create-wrap");
    const exportWrap = document.getElementById("boss-export-wrap");
    const lpWrap = document.getElementById("lp-switcher-wrap");
    const roleBadge = document.getElementById("role-scope-badge");
    const brandTitle = document.getElementById("sidebar-brand-title");
    const brandSub = document.getElementById("sidebar-brand-sub");
    const groupLbl = document.getElementById("sidebar-group-label");

    if (role === "boss") {
      if (supSel) supSel.classList.add("hidden");
      empSel.classList.add("hidden");
      vaultBtn.classList.remove("hidden");
      if (capBtn) capBtn.classList.remove("hidden");
      quickWrap.classList.remove("hidden");
      exportWrap.classList.remove("hidden");
      lpWrap.classList.remove("hidden");
      roleBadge.classList.add("hidden");
      brandTitle.textContent = "老板台账";
      brandSub.textContent = "BOSS";
      groupLbl.textContent = "高频工作区";
    } else if (role === "gm_office") {
      if (supSel) supSel.classList.add("hidden");
      empSel.classList.add("hidden");
      vaultBtn.classList.add("hidden");
      if (capBtn) capBtn.classList.add("hidden");
      quickWrap.classList.add("hidden");
      exportWrap.classList.add("hidden");
      lpWrap.classList.add("hidden");
      roleBadge.classList.add("hidden");
      brandTitle.textContent = "总经办";
      brandSub.textContent = "GM";
      groupLbl.textContent = "高频工作区";
    } else if (role === "supervisor") {
      if (supSel) {
        supSel.classList.remove("hidden");
        supSel.value = state.viewerStaff || "周安";
      }
      empSel.classList.add("hidden");
      vaultBtn.classList.add("hidden");
      if (capBtn) capBtn.classList.add("hidden");
      quickWrap.classList.add("hidden");
      exportWrap.classList.add("hidden");
      if (state.viewerStaff === "周安") lpWrap.classList.remove("hidden");
      else lpWrap.classList.add("hidden");
      roleBadge.classList.add("hidden");
      brandTitle.textContent = "主管工作台";
      brandSub.textContent = state.viewerStaff;
      groupLbl.textContent = "高频工作区";
    } else {
      if (supSel) supSel.classList.add("hidden");
      empSel.classList.remove("hidden");
      empSel.value = state.viewerStaff;
      vaultBtn.classList.add("hidden");
      if (capBtn) capBtn.classList.add("hidden");
      quickWrap.classList.add("hidden");
      exportWrap.classList.add("hidden");
      lpWrap.classList.add("hidden");
      roleBadge.classList.add("hidden");
      brandTitle.textContent = "员工工作台";
      brandSub.textContent = state.viewerStaff;
      groupLbl.textContent = "高频工作区";
    }
  }

  async function switchPortalRole(role) {
    const { state, reloadData } = B();
    state.viewerRole = role;
    state.authorDraft = null;
    state.anomalyData = null;
    ensureAnomalyState();
    state.anomalyFilter.category = "all";
    state.anomalyFilter.sub_type = "all";
    state.anomalyFilter.page = 1;
    if (role === "boss") {
      state.viewerStaff = "老板";
      state.view = "platforms";
    } else if (role === "gm_office") {
      state.viewerStaff = "沈悦";
      state.lpFilter = "ALL";
      state.vaultToken = null;
      state.vaultTimerSec = 0;
      state.revealedSecrets = {};
      state.view = "gov_hub";
    } else if (role === "supervisor") {
      state.viewerStaff = state.supStaffChoice || "周安";
      state.lpFilter = "ALL";
      state.vaultToken = null;
      state.vaultTimerSec = 0;
      state.revealedSecrets = {};
      state.view = state.viewerStaff === "周安" ? "platforms" : "gov_sup_published";
    } else {
      state.viewerStaff = state.empStaffChoice || "赵宇";
      state.lpFilter = "ALL";
      state.vaultToken = null;
      state.vaultTimerSec = 0;
      state.revealedSecrets = {};
      state.view = "emp_tasks";
    }
    updateTopbarPortalUI();
    await reloadData();
  }

  async function openDispatchCapacityDrawer() {
    const { state, openDrawer, closeDrawer, apiCall, reloadData, toast, esc } = B();
    if (state.viewerRole !== "boss") {
      toast("⛔ 仅老板管理端可查看与配置店铺分组月度派单容量策略", "error");
      return;
    }
    try {
      const res = await apiCall("/api/dispatch-capacity-policies", "GET");
      const items = (res && res.data) || [];
      const html = `
        <div id="dcp-err" class="form-error-box hidden"></div>
        <div class="panel-card" style="padding:12px 14px;margin-bottom:12px;background:#f8fafc;border:1px solid var(--border-light);flex-shrink:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="font-weight:700;font-size:13px;color:var(--ink-primary);">🔒 一次性后台静默配置 · 业务端脱敏联动说明</div>
            ${window.LedgerTutorials && window.LedgerTutorials.renderPageNodeTutorialChip ? window.LedgerTutorials.renderPageNodeTutorialChip("PAGE-CAP-01", "🎬 派单容量教程 · PAGE-CAP-01") : ""}
          </div>
          <div style="font-size:12px;color:var(--ink-secondary);margin-top:4px;line-height:1.6;">
            本表仅在老板管理端开放读写。保存后实时同步至销售工作台（5341/5342）：一线销售人员<strong>看不到任何金额、阈值或主体名称</strong>，仅接收中性派单状态（<code>正常接单</code> / <code>负荷偏高·优先派空闲号</code> / <code>本月排期已满·暂停派新</code>）。
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${items.map((it, idx) => `
            <div class="panel-card dcp-row-card" data-dcp-id="${esc(it.id)}" data-dcp-code="${esc(it.group_code)}" style="padding:12px 14px;border:1px solid var(--border-light);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <div>
                  <span class="badge badge-blue mono">${esc(it.group_code)}</span>
                  <strong style="margin-left:6px;">${esc(it.group_name)}</strong>
                </div>
                <span class="badge ${it.dispatch_tone === "red" ? "badge-red" : it.dispatch_tone === "amb" ? "badge-amber" : "badge-green"}">${esc(it.dispatch_badge)}</span>
              </div>
              <div class="form-grid">
                <div class="form-field span-2">
                  <label>绑定销售店铺名称（逗号分隔）</label>
                  <input class="input-control dcp-shops" value="${esc((it.bound_shops || []).join(", "))}" />
                </div>
                <div class="form-field">
                  <label>均衡提醒阈值（元/月）</label>
                  <input type="number" step="1000" class="input-control mono dcp-soft" value="${Number(it.soft_balance_cap_yuan || 80000)}" />
                </div>
                <div class="form-field">
                  <label>排期暂停上限（元/月）</label>
                  <input type="number" step="1000" class="input-control mono dcp-hard" value="${Number(it.hard_pause_cap_yuan || 100000)}" />
                </div>
                <div class="form-field">
                  <label>当月已占用额度（元）</label>
                  <input type="number" step="100" class="input-control mono dcp-used" value="${Number(it.current_month_used_yuan || 0)}" />
                </div>
                <div class="form-field">
                  <label>策略启用开关</label>
                  <select class="select-control dcp-enabled">
                    <option value="1" ${it.enabled ? "selected" : ""}>启用自动均衡派单</option>
                    <option value="0" ${!it.enabled ? "selected" : ""}>暂停限制（全部放行）</option>
                  </select>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      const footer = `
        <button type="button" class="btn btn-outline" id="btn-dcp-cancel">取消</button>
        <button type="button" class="btn btn-primary" id="btn-dcp-save">💾 保存一次性派单容量配置</button>
      `;
      openDrawer("管理端专属配置", "店铺分组月度派单容量与负荷均衡上限", html, footer);
      document.getElementById("btn-dcp-cancel").onclick = closeDrawer;
      document.getElementById("btn-dcp-save").onclick = async () => {
        const errEl = document.getElementById("dcp-err");
        errEl.classList.add("hidden");
        const cards = Array.from(document.querySelectorAll(".dcp-row-card"));
        const payloadItems = cards.map((el) => ({
          id: el.dataset.dcpId,
          group_code: el.dataset.dcpCode,
          bound_shops: el.querySelector(".dcp-shops").value,
          soft_balance_cap_yuan: Number(el.querySelector(".dcp-soft").value || 80000),
          hard_pause_cap_yuan: Number(el.querySelector(".dcp-hard").value || 100000),
          current_month_used_yuan: Number(el.querySelector(".dcp-used").value || 0),
          enabled: el.querySelector(".dcp-enabled").value === "1",
        }));
        try {
          await apiCall("/api/dispatch-capacity-policies/save", "POST", { items: payloadItems });
          toast("✅ 店铺派单容量策略已持久化保存，销售端脱敏状态实时生效", "success");
          closeDrawer();
          await reloadData();
        } catch (err) {
          errEl.textContent = "⛔ " + err.message;
          errEl.classList.remove("hidden");
        }
      };
    } catch (e) {
      toast("⛔ " + e.message, "error");
    }
  }

  window.LedgerPortals = {
    bindPortalEvents,
    openDispatchCapacityDrawer,
    updateTopbarPortalUI,
    switchPortalRole,
    caseSummaryBadge,
    getCaseForTarget,
    renderBossGapTopSection,
    renderBossOnboardingHub,
    renderSupervisorReviewsView,
    renderSupervisorAuthoringView,
    renderSupervisorDispatchView,
    renderEmployeeTasksView,
    renderEmployeeAnomaliesView,
    renderEmployeeAdsPowerView,
    openWizardModal,
  };
})();
