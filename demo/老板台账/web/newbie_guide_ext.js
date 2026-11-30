(() => {
  'use strict';

  const TOUR_STEPS = [
    {
      sel: 'aside.sidebar',
      title: '1. 左侧完整业务模块导航',
      desc: '所有经营、开店、店铺大全、账号矩阵、设备号卡和教程台账都在这里，点哪个模块就切到哪一块，没有隐藏套路。',
      side: 'right'
    },
    {
      sel: '#role-portal-switcher',
      title: '2. 切换老板 / 总经办 / 主管 / 员工视角',
      desc: '不同岗位进来看到的界面不一样。员工端直接进「5 关边看视频边开店」和待办任务，不会被管理表格淹没。',
      side: 'bottom'
    },
    {
      sel: '#global-search',
      title: '3. 一秒搜店铺、卖什么或手机号',
      desc: '遇到客户或店铺问题，直接敲店铺名、手机号或卖什么关键词，马上定位到对应账号与专窗。',
      side: 'bottom'
    },
    {
      sel: '#btn-vault-status',
      title: '4. Google 密码库与 6 位动态码解锁',
      desc: '平时密码库保持锁定防泄露，真正要登录店铺时点这里用 Google Authenticator 扫码或输入 6 位动态码解锁即可。',
      side: 'bottom'
    },
    {
      sel: '#view-container',
      title: '5. 主工作区与 3D 浮岛 5 关开店',
      desc: '开新店不卡 33 步死锁！点进具体开店单后，跟着顶部的 3D 浮岛彩虹赛道一关关边看视频边打勾就行。',
      side: 'left'
    }
  ];

  const QUIZ_QUESTIONS = [
    {
      q: '帮客户托管开新店时，对外口径和主体规则应该怎么写？',
      ok: '写「帮客户托管店铺、我们是管理运营公司」，按营业执照独立建档',
      bad: '写成个人私下挂靠或隐瞒委托托管关系'
    },
    {
      q: '关于家宽返代 IP 与浏览器窗口的绑定，现行铁律是哪一条？',
      ok: '1 条家宽 IP 只绑 1 个浏览器窗口；窗内可放淘宝、小红书、闲鱼等不同平台各 1 店，严禁同平台多店或跨窗口共用',
      bad: '1 条家宽可以同时给 2 个浏览器窗口用，或给 3 家闲鱼店共用'
    },
    {
      q: '现在开店如果某一步卡住了，需要走 33 步死锁吗？',
      ok: '不用，已取消前置死锁，按 5 关极速清单推进即可',
      bad: '必须先找主管逐单审批解锁才能往下走'
    },
    {
      q: '在老板台账里登记新店铺，优先填齐哪几项就能跑起来？',
      ok: '店铺卖什么 + 店铺网址 + 自动抓主页 + Google 密码库',
      bad: '先写 20 页长篇复盘报告再开店'
    }
  ];

  let overlayRoot = null;
  let activeTab = 'tour';
  let tourIdx = 0;
  let quizIdx = 0;
  let hearts = 3;
  let timeLeft = 15;
  let timerId = null;
  let rafId = 0;

  function destroyGuide() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    window.removeEventListener('keydown', onEsc);
    window.removeEventListener('resize', positionTourBox);
    if (overlayRoot) { overlayRoot.remove(); overlayRoot = null; }
  }

  function onEsc(e) {
    if (e.key === 'Escape') destroyGuide();
  }

  function getTargetRect(sel) {
    const el = document.querySelector(sel);
    if (!el) return { left: 260, top: 80, width: 420, height: 180 };
    const r = el.getBoundingClientRect();
    return {
      left: Math.max(8, r.left - 6),
      top: Math.max(8, r.top - 6),
      width: Math.min(window.innerWidth - 16, r.width + 12),
      height: Math.min(window.innerHeight - 16, r.height + 12)
    };
  }

  function positionTourBox() {
    if (!overlayRoot || activeTab !== 'tour') return;
    const step = TOUR_STEPS[tourIdx];
    const hole = overlayRoot.querySelector('#nbg-mask-hole');
    const ring = overlayRoot.querySelector('#nbg-reticle');
    const pop = overlayRoot.querySelector('#nbg-tour-pop');
    if (!hole || !ring || !pop) return;

    const r = getTargetRect(step.sel);
    hole.setAttribute('x', r.left);
    hole.setAttribute('y', r.top);
    hole.setAttribute('width', r.width);
    hole.setAttribute('height', r.height);

    ring.style.left = r.left + 'px';
    ring.style.top = r.top + 'px';
    ring.style.width = r.width + 'px';
    ring.style.height = r.height + 'px';

    const pw = 360, ph = 210;
    let px = r.left + r.width + 18;
    let py = r.top;
    if (step.side === 'bottom') { px = r.left; py = r.top + r.height + 16; }
    else if (step.side === 'left') { px = Math.max(18, r.left + 28); py = Math.max(84, r.top + 28); }
    if (px + pw > window.innerWidth - 18) px = window.innerWidth - pw - 18;
    if (py + ph > window.innerHeight - 18) py = window.innerHeight - ph - 18;
    pop.style.left = Math.max(16, px) + 'px';
    pop.style.top = Math.max(66, py) + 'px';
  }

  function renderTourBody() {
    if (timerId) { clearInterval(timerId); timerId = null; }
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    const step = TOUR_STEPS[tourIdx];
    const stage = overlayRoot.querySelector('#nbg-stage');
    stage.innerHTML = `
      <svg class="nbg-svg" width="100%" height="100%">
        <defs>
          <mask id="nbgMask">
            <rect width="100%" height="100%" fill="white"/>
            <rect id="nbg-mask-hole" x="0" y="0" width="0" height="0" rx="12" fill="black"/>
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(15, 23, 42, 0.62)" mask="url(#nbgMask)"/>
      </svg>
      <div class="nbg-reticle" id="nbg-reticle"></div>
      <div class="nbg-tour-pop" id="nbg-tour-pop">
        <div class="nbg-pop-head">
          <span class="badge badge-blue">🔦 界面导览 ${tourIdx + 1} / ${TOUR_STEPS.length}</span>
          <button type="button" class="nbg-close-x" id="nbg-close-btn" title="关闭 (Esc)">✕</button>
        </div>
        <h4>${step.title}</h4>
        <p>${step.desc}</p>
        <div class="nbg-pop-foot">
          <button type="button" class="btn btn-outline btn-sm" id="nbg-to-quiz">🍬 切换：糖果 3 心快答</button>
          <div class="op-btns">
            ${tourIdx > 0 ? '<button type="button" class="btn btn-outline btn-sm" id="nbg-prev">上一步</button>' : ''}
            <button type="button" class="btn btn-primary btn-sm" id="nbg-next">${tourIdx < TOUR_STEPS.length - 1 ? '下一步 →' : '完成导览 ✔'}</button>
          </div>
        </div>
      </div>
    `;
    stage.querySelector('#nbg-close-btn').addEventListener('click', destroyGuide);
    stage.querySelector('#nbg-to-quiz').addEventListener('click', () => {
      activeTab = 'quiz';
      quizIdx = 0; hearts = 3; timeLeft = 15;
      renderQuizBody();
    });
    const prev = stage.querySelector('#nbg-prev');
    if (prev) prev.addEventListener('click', () => { tourIdx--; renderTourBody(); });
    stage.querySelector('#nbg-next').addEventListener('click', () => {
      if (tourIdx < TOUR_STEPS.length - 1) { tourIdx++; renderTourBody(); }
      else destroyGuide();
    });
    requestAnimationFrame(positionTourBox);
  }

  function renderQuizBody() {
    if (timerId) clearInterval(timerId);
    if (rafId) cancelAnimationFrame(rafId);
    const stage = overlayRoot.querySelector('#nbg-stage');
    stage.innerHTML = `
      <div class="nbg-candy-backdrop">
        <canvas id="nbg-candy-canvas"></canvas>
        <div class="nbg-candy-card">
          <div class="nbg-candy-head">
            <div class="op-btns">
              <span class="nbg-hearts" id="nbg-hearts">❤️❤️❤️</span>
              <span class="badge badge-blue" id="nbg-qprog">第 1 / ${QUIZ_QUESTIONS.length} 关</span>
            </div>
            <div class="op-btns">
              <span class="nbg-timer" id="nbg-timer">⏱ 15s</span>
              <button type="button" class="btn btn-outline btn-xs" id="nbg-back-tour">🔦 切回界面导览</button>
              <button type="button" class="nbg-close-x" id="nbg-close-quiz" title="关闭 (Esc)">✕</button>
            </div>
          </div>
          <h3 id="nbg-qtitle" class="nbg-qtitle"></h3>
          <div id="nbg-qopts" class="nbg-qopts"></div>
          <div id="nbg-qtip" class="nbg-qtip">答对全部 4 题即熟悉台账核心规矩，答错扣 1 颗红心</div>
        </div>
      </div>
    `;

    const canvas = stage.querySelector('#nbg-candy-canvas');
    const c2d = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const cols = ['#58cc02', '#1cb0f6', '#fbbf24', '#f43f5e', '#a855f7'];
    const dots = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 1.4,
      vy: -0.6 - Math.random() * 1.2,
      r: 4 + Math.random() * 6,
      c: cols[i % cols.length]
    }));

    function tickParticles() {
      c2d.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach((d) => {
        d.x += d.vx; d.y += d.vy;
        if (d.y < -10) { d.y = canvas.height + 10; d.x = Math.random() * canvas.width; }
        c2d.beginPath();
        c2d.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        c2d.fillStyle = d.c;
        c2d.globalAlpha = 0.55;
        c2d.fill();
      });
      c2d.globalAlpha = 1;
      rafId = requestAnimationFrame(tickParticles);
    }
    tickParticles();

    function drawQ() {
      const hEl = stage.querySelector('#nbg-hearts');
      const pEl = stage.querySelector('#nbg-qprog');
      const qEl = stage.querySelector('#nbg-qtitle');
      const oEl = stage.querySelector('#nbg-qopts');
      const tipEl = stage.querySelector('#nbg-qtip');
      if (!qEl) return;

      hEl.textContent = '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(Math.max(0, 3 - hearts));
      if (quizIdx >= QUIZ_QUESTIONS.length) {
        if (timerId) { clearInterval(timerId); timerId = null; }
        pEl.textContent = '✔ 全部通关';
        qEl.textContent = '🎉 恭喜！你已掌握「老板全量台账」全部新手核心要点！';
        oEl.innerHTML = `<button type="button" class="btn btn-primary" id="nbg-done-ok" style="width:100%;padding:12px;">返回工作台开始实操 →</button>`;
        tipEl.textContent = '随时可再次点击右上角「🎓 新手教程」复习。';
        oEl.querySelector('#nbg-done-ok').addEventListener('click', destroyGuide);
        return;
      }

      const cur = QUIZ_QUESTIONS[quizIdx];
      pEl.textContent = `第 ${quizIdx + 1} / ${QUIZ_QUESTIONS.length} 关`;
      qEl.textContent = cur.q;
      oEl.innerHTML = '';
      const arr = [{ txt: cur.ok, ok: true }, { txt: cur.bad, ok: false }];
      if (quizIdx % 2 === 1) arr.reverse();
      arr.forEach((item) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nbg-choice-btn';
        b.textContent = item.txt;
        b.addEventListener('click', () => {
          if (item.ok) {
            quizIdx++;
            timeLeft = 15;
            tipEl.textContent = '✔ 答对了！继续下一关！';
            tipEl.style.color = '#16a34a';
            drawQ();
          } else {
            hearts--;
            tipEl.textContent = '⚠ 选错了！再看清楚规矩（红心 -1）';
            tipEl.style.color = '#dc2626';
            if (hearts <= 0) {
              hearts = 3; quizIdx = 0; timeLeft = 15;
              tipEl.textContent = '💔 红心用完了，已重置回第 1 题再试一次！';
            }
            drawQ();
          }
        });
        oEl.appendChild(b);
      });
    }

    timerId = setInterval(() => {
      if (quizIdx >= QUIZ_QUESTIONS.length) return;
      timeLeft--;
      const tEl = stage.querySelector('#nbg-timer');
      if (tEl) tEl.textContent = `⏱ ${Math.max(0, timeLeft)}s`;
      if (timeLeft <= 0) {
        timeLeft = 15;
        hearts = Math.max(1, hearts - 1);
        drawQ();
      }
    }, 1000);

    stage.querySelector('#nbg-close-quiz').addEventListener('click', destroyGuide);
    stage.querySelector('#nbg-back-tour').addEventListener('click', () => {
      activeTab = 'tour';
      renderTourBody();
    });
    drawQ();
  }

  window.openLedgerNewbieGuide = function openLedgerNewbieGuide(initialTab = 'tour') {
    destroyGuide();
    activeTab = initialTab === 'quiz' ? 'quiz' : 'tour';
    tourIdx = 0;
    quizIdx = 0;
    hearts = 3;
    timeLeft = 15;

    overlayRoot = document.createElement('div');
    overlayRoot.className = 'nbg-root';
    overlayRoot.innerHTML = '<div id="nbg-stage" class="nbg-stage"></div>';
    document.body.appendChild(overlayRoot);

    window.addEventListener('keydown', onEsc);
    window.addEventListener('resize', positionTourBox);
    if (activeTab === 'quiz') renderQuizBody();
    else renderTourBody();
  };

  // Bind topbar button click (strictly manual; never auto-pops on open)
  function bindHeaderBtn() {
    const btn = document.getElementById('btn-newbie-guide');
    if (btn && !btn.dataset.nbgBound) {
      btn.dataset.nbgBound = '1';
      btn.addEventListener('click', () => window.openLedgerNewbieGuide('tour'));
    }
  }

  // Smooth 3D hover parallax for the 5-step store-opening Floating Island
  document.addEventListener('mousemove', (e) => {
    const island = e.target && e.target.closest ? e.target.closest('.quest-island-3d') : null;
    if (!island) return;
    const r = island.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    island.style.transform = `perspective(1000px) rotateY(${(nx * 6).toFixed(2)}deg) rotateX(${(-ny * 5).toFixed(2)}deg)`;
  });
  document.addEventListener('mouseleave', () => {
    document.querySelectorAll('.quest-island-3d').forEach((el) => { el.style.transform = ''; });
  }, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindHeaderBtn);
  } else {
    bindHeaderBtn();
  }
})();
