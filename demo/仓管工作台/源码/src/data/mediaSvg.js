// 仓内实物高清矢量实拍与证据图生成器（离线零外链、永不裂图、严格区分实拍/库位/瑕疵/开箱/切帧）

function toDataUri(svg) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.trim())
}

const PALETTES = {
  monitor:   { bg1: '#f1f5f9', bg2: '#e2e8f0', accent: '#1d4ed8', screen1: '#0f172a', screen2: '#1e3a8a' },
  phone:     { bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#334155', screen1: '#111827', screen2: '#312e81' },
  fold:      { bg1: '#eef2ff', bg2: '#c7d2fe', accent: '#4338ca', screen1: '#1e1b4b', screen2: '#312e81' },
  tablet:    { bg1: '#f0f9ff', bg2: '#bae6fd', accent: '#0369a1', screen1: '#0c4a6e', screen2: '#1d4ed8' },
  laptop:    { bg1: '#f8fafc', bg2: '#cbd5e1', accent: '#0f172a', screen1: '#0f172a', screen2: '#334155' },
  desktop:   { bg1: '#f8fafc', bg2: '#cbd5e1', accent: '#0f172a', screen1: '#334155', screen2: '#64748b' },
  mac:       { bg1: '#f8fafc', bg2: '#cbd5e1', accent: '#0f172a', screen1: '#334155', screen2: '#64748b' },
  camera:    { bg1: '#f4f4f5', bg2: '#d4d4d8', accent: '#ea580c', screen1: '#18181b', screen2: '#27272a' },
  lens:      { bg1: '#f4f4f5', bg2: '#e4e4e7', accent: '#dc2626', screen1: '#18181b', screen2: '#0f172a' },
  drone:     { bg1: '#ecfeff', bg2: '#cffafe', accent: '#0891b2', screen1: '#164e63', screen2: '#0e7490' },
  action:    { bg1: '#fff7ed', bg2: '#fed7aa', accent: '#ea580c', screen1: '#1c1917', screen2: '#431407' },
  console:   { bg1: '#fef2f2', bg2: '#dbeafe', accent: '#e11d48', screen1: '#0f172a', screen2: '#1e293b' },
  watch:     { bg1: '#f0fdf4', bg2: '#dcfce7', accent: '#15803d', screen1: '#052e16', screen2: '#14532d' },
  band:      { bg1: '#f0fdfa', bg2: '#ccfbf1', accent: '#0d9488', screen1: '#134e4a', screen2: '#0f766e' },
  earphone:  { bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#2563eb', screen1: '#1e293b', screen2: '#334155' },
  audio:     { bg1: '#fafaf9', bg2: '#e7e5e4', accent: '#92400e', screen1: '#1c1917', screen2: '#44403c' },
  gpu:       { bg1: '#f5f3ff', bg2: '#ddd6fe', accent: '#6d28d9', screen1: '#1e1b4b', screen2: '#4c1d95' },
  cpu:       { bg1: '#eff6ff', bg2: '#bfdbfe', accent: '#1d4ed8', screen1: '#1e3a8a', screen2: '#1d4ed8' },
  projector: { bg1: '#fefce8', bg2: '#fef08a', accent: '#b45309', screen1: '#18181b', screen2: '#3f3f46' },
  stylus:    { bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#475569', screen1: '#334155', screen2: '#64748b' },
  dryer:     { bg1: '#fdf4ff', bg2: '#f3e8ff', accent: '#7e22ce', screen1: '#3b0764', screen2: '#6b21a8' },
  ereader:   { bg1: '#fafaf9', bg2: '#d6d3d1', accent: '#44403c', screen1: '#f5f5f4', screen2: '#e7e5e4' }
}

export function makeRealPhoto({ kind = 'monitor', code = 'SKU', model = '', badge = '本件实拍', defect = '' }) {
  const p = PALETTES[kind] || PALETTES.monitor
  let deviceSvg = ''
  if (kind === 'monitor') {
    deviceSvg = `
      <rect x="86" y="34" width="228" height="130" rx="7" fill="#0f172a" stroke="#334155" stroke-width="2"/>
      <rect x="93" y="41" width="214" height="114" rx="3" fill="url(#scr)"/>
      <circle cx="290" cy="70" r="24" fill="#38bdf8" opacity="0.22"/>
      <path d="M93 135 L155 96 L210 124 L262 84 L307 118 L307 155 L93 155 Z" fill="#3b82f6" opacity="0.32"/>
      <rect x="186" y="164" width="28" height="26" fill="#475569"/>
      <rect x="148" y="188" width="104" height="8" rx="4" fill="#334155"/>
    `
  } else if (kind === 'phone') {
    deviceSvg = `
      <rect x="152" y="26" width="96" height="172" rx="16" fill="#1e293b" stroke="#64748b" stroke-width="2.5"/>
      <rect x="158" y="33" width="84" height="158" rx="12" fill="url(#scr)"/>
      <rect x="186" y="38" width="28" height="7" rx="3.5" fill="#020617"/>
      ${defect ? '<path d="M214 35 L196 68 L226 82 L188 118" stroke="#fca5a5" stroke-width="2.2" fill="none"/>' : ''}
    `
  } else if (kind === 'fold') {
    deviceSvg = `
      <rect x="114" y="30" width="172" height="164" rx="14" fill="#1e293b" stroke="#6366f1" stroke-width="2.5"/>
      <rect x="121" y="37" width="158" height="150" rx="10" fill="url(#scr)"/>
      <line x1="200" y1="37" x2="200" y2="187" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3" opacity="0.65"/>
      ${defect ? '<path d="M188 76 L212 96 L194 128" stroke="#fca5a5" stroke-width="2.5" fill="none"/>' : ''}
    `
  } else if (kind === 'tablet') {
    deviceSvg = `
      <rect x="106" y="32" width="188" height="154" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="2.2"/>
      <rect x="114" y="40" width="172" height="138" rx="9" fill="url(#scr)"/>
      <circle cx="200" cy="36" r="2.2" fill="#94a3b8"/>
    `
  } else if (kind === 'laptop') {
    deviceSvg = `
      <rect x="114" y="36" width="172" height="114" rx="8" fill="#0f172a" stroke="#475569" stroke-width="2"/>
      <rect x="121" y="43" width="158" height="98" rx="4" fill="url(#scr)"/>
      <path d="M92 150 L308 150 L328 182 L72 182 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <rect x="172" y="164" width="56" height="12" rx="3" fill="#94a3b8"/>
    `
  } else if (kind === 'audio') {
    deviceSvg = `
      <rect x="98" y="54" width="204" height="118" rx="12" fill="#1c1917" stroke="#78716c" stroke-width="3"/>
      <rect x="110" y="68" width="180" height="92" rx="6" fill="#292524" stroke="#a8a29e" stroke-width="1"/>
      <text x="200" y="118" text-anchor="middle" fill="#f59e0b" font-family="Georgia,serif" font-size="18" font-weight="bold">AUDIO</text>
      ${defect ? '<ellipse cx="248" cy="126" rx="18" ry="12" fill="#dc2626" opacity="0.35" stroke="#fca5a5" stroke-dasharray="3 2"/>' : ''}
    `
  } else if (kind === 'dryer') {
    deviceSvg = `
      <rect x="120" y="52" width="160" height="36" rx="18" fill="#6b21a8"/>
      <rect x="182" y="84" width="34" height="104" rx="10" fill="#a855f7"/>
      <circle cx="152" cy="70" r="10" fill="#f0abfc" opacity="0.6"/>
    `
  } else if (kind === 'camera') {
    deviceSvg = `
      <rect x="118" y="66" width="164" height="106" rx="12" fill="#18181b" stroke="#52525b" stroke-width="2"/>
      <rect x="148" y="48" width="56" height="22" rx="5" fill="#27272a"/>
      <circle cx="204" cy="120" r="38" fill="#09090b" stroke="#ea580c" stroke-width="3"/>
      <circle cx="204" cy="120" r="22" fill="#1e293b"/>
    `
  } else if (kind === 'lens') {
    deviceSvg = `
      <rect x="148" y="34" width="104" height="154" rx="12" fill="#18181b" stroke="#52525b" stroke-width="2.5"/>
      <rect x="148" y="62" width="104" height="8" fill="#ea580c"/>
      <rect x="148" y="86" width="104" height="44" fill="#27272a" stroke="#71717a"/>
      <ellipse cx="200" cy="40" rx="44" ry="10" fill="#0284c7" opacity="0.48"/>
    `
  } else if (kind === 'drone') {
    deviceSvg = `
      <line x1="110" y1="68" x2="290" y2="162" stroke="#475569" stroke-width="7" stroke-linecap="round"/>
      <line x1="290" y1="68" x2="110" y2="162" stroke="#475569" stroke-width="7" stroke-linecap="round"/>
      <circle cx="110" cy="68" r="24" fill="none" stroke="#0891b2" stroke-width="2.5" stroke-dasharray="6 4"/>
      <circle cx="290" cy="68" r="24" fill="none" stroke="#0891b2" stroke-width="2.5" stroke-dasharray="6 4"/>
      <circle cx="110" cy="162" r="24" fill="none" stroke="#0891b2" stroke-width="2.5" stroke-dasharray="6 4"/>
      <circle cx="290" cy="162" r="24" fill="none" stroke="#0891b2" stroke-width="2.5" stroke-dasharray="6 4"/>
      <rect x="174" y="82" width="52" height="66" rx="14" fill="#e2e8f0" stroke="#334155" stroke-width="2.5"/>
      <circle cx="200" cy="146" r="11" fill="#0f172a" stroke="#22d3ee" stroke-width="2"/>
    `
  } else if (kind === 'action') {
    deviceSvg = `
      <rect x="178" y="76" width="44" height="114" rx="10" fill="#18181b" stroke="#52525b" stroke-width="2"/>
      <rect x="170" y="34" width="60" height="46" rx="10" fill="#27272a" stroke="#ea580c" stroke-width="2"/>
      <circle cx="200" cy="56" r="15" fill="#09090b" stroke="#38bdf8" stroke-width="2"/>
      <rect x="186" y="96" width="28" height="36" rx="4" fill="#38bdf8" opacity="0.8"/>
    `
  } else if (kind === 'console') {
    deviceSvg = `
      <rect x="88" y="64" width="36" height="106" rx="16" fill="#06b6d4"/>
      <rect x="276" y="64" width="36" height="106" rx="16" fill="#f43f5e"/>
      <rect x="122" y="62" width="156" height="110" rx="4" fill="#0f172a"/>
      <rect x="130" y="70" width="140" height="94" rx="2" fill="url(#scr)"/>
      <circle cx="106" cy="96" r="8" fill="#1e293b"/>
      <circle cx="294" cy="134" r="8" fill="#1e293b"/>
    `
  } else if (kind === 'watch') {
    deviceSvg = `
      <rect x="172" y="24" width="56" height="186" rx="14" fill="#334155"/>
      <rect x="150" y="60" width="100" height="114" rx="24" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
      <rect x="158" y="68" width="84" height="98" rx="18" fill="url(#scr)"/>
      <rect x="250" y="94" width="8" height="22" rx="3" fill="#94a3b8"/>
    `
  } else if (kind === 'band') {
    deviceSvg = `
      <rect x="176" y="20" width="48" height="194" rx="22" fill="#0f172a"/>
      <rect x="180" y="54" width="40" height="124" rx="18" fill="#1e293b" stroke="#14b8a6" stroke-width="2.5"/>
      <text x="200" y="114" text-anchor="middle" fill="#2dd4bf" font-family="monospace" font-size="16" font-weight="800">09:41</text>
    `
  } else if (kind === 'earphone') {
    deviceSvg = `
      <rect x="142" y="62" width="116" height="108" rx="28" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5"/>
      <line x1="142" y1="100" x2="258" y2="100" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="200" cy="116" r="5" fill="#22c55e"/>
    `
  } else if (kind === 'gpu') {
    deviceSvg = `
      <rect x="76" y="64" width="248" height="96" rx="8" fill="#1e1b4b" stroke="#6d28d9" stroke-width="2.5"/>
      <circle cx="130" cy="112" r="28" fill="#312e81" stroke="#a78bfa" stroke-width="2"/>
      <circle cx="200" cy="112" r="28" fill="#312e81" stroke="#a78bfa" stroke-width="2"/>
      <circle cx="270" cy="112" r="28" fill="#312e81" stroke="#a78bfa" stroke-width="2"/>
      <rect x="116" y="160" width="128" height="12" rx="2" fill="#eab308"/>
    `
  } else if (kind === 'cpu') {
    deviceSvg = `
      <rect x="132" y="50" width="136" height="136" rx="10" fill="#1d4ed8" stroke="#60a5fa" stroke-width="3"/>
      <rect x="150" y="68" width="100" height="100" rx="8" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <text x="200" y="122" text-anchor="middle" fill="#0f172a" font-family="monospace" font-size="15" font-weight="800">CPU i7</text>
    `
  } else if (kind === 'projector') {
    deviceSvg = `
      <rect x="122" y="58" width="156" height="118" rx="16" fill="#27272a" stroke="#71717a" stroke-width="2.5"/>
      <circle cx="174" cy="108" r="30" fill="#09090b" stroke="#f59e0b" stroke-width="3"/>
      <circle cx="174" cy="108" r="16" fill="#38bdf8" opacity="0.65"/>
      <rect x="218" y="84" width="40" height="60" rx="4" fill="#3f3f46"/>
    `
  } else if (kind === 'stylus') {
    deviceSvg = `
      <rect x="78" y="106" width="236" height="18" rx="9" fill="#ffffff" stroke="#64748b" stroke-width="2"/>
      <polygon points="314,106 338,115 314,124" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/>
    `
  } else if (kind === 'ereader') {
    deviceSvg = `
      <rect x="126" y="34" width="148" height="168" rx="12" fill="#292524" stroke="#57534e" stroke-width="2"/>
      <rect x="136" y="44" width="110" height="148" rx="4" fill="#f5f5f4"/>
      <line x1="148" y1="68" x2="232" y2="68" stroke="#78716c" stroke-width="2.5"/>
      <line x1="148" y1="88" x2="226" y2="88" stroke="#a8a29e" stroke-width="2"/>
      <line x1="148" y1="106" x2="218" y2="106" stroke="#a8a29e" stroke-width="2"/>
      <line x1="148" y1="124" x2="228" y2="124" stroke="#a8a29e" stroke-width="2"/>
    `
  } else {
    deviceSvg = `
      <rect x="112" y="78" width="176" height="68" rx="14" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <circle cx="200" cy="112" r="12" fill="#334155"/>
      <rect x="138" y="152" width="124" height="8" rx="4" fill="#94a3b8"/>
    `
  }

  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.bg1}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </linearGradient>
        <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p.screen1}"/>
          <stop offset="100%" stop-color="${p.screen2}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#bg)"/>
      <path d="M0 198 L400 198 L400 240 L0 240 Z" fill="#cbd5e1" opacity="0.45"/>
      ${deviceSvg}
    </svg>
  `)
}

export function makeLocationPhoto({ loc = 'A-02', code = 'SKU', bag = '' }) {
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" fill="#f1f5f9"/>
      <rect x="24" y="24" width="352" height="14" fill="#64748b"/>
      <rect x="24" y="168" width="352" height="16" fill="#475569"/>
      <rect x="34" y="24" width="12" height="196" fill="#334155"/>
      <rect x="354" y="24" width="12" height="196" fill="#334155"/>
      <rect x="64" y="62" width="136" height="106" rx="6" fill="#d97706" opacity="0.22" stroke="#b45309" stroke-width="2"/>
      <text x="132" y="112" text-anchor="middle" fill="#78350f" font-family="monospace" font-size="12" font-weight="700">${code}</text>
      <text x="132" y="132" text-anchor="middle" fill="#92400e" font-family="sans-serif" font-size="11">主机箱体 · 感应贴已绑</text>
      ${bag ? `
      <rect x="218" y="88" width="118" height="80" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
      <text x="277" y="122" text-anchor="middle" fill="#1e3a8a" font-family="monospace" font-size="12" font-weight="700">${String(bag).replace(/#BAG/g, " 配件袋").replace(/#BOX/g, " 原盒")}</text>
      <text x="277" y="142" text-anchor="middle" fill="#1d4ed8" font-family="sans-serif" font-size="11">专用编号附件袋</text>
      ` : ''}
      <rect x="130" y="170" width="140" height="36" rx="5" fill="#1d4ed8"/>
      <text x="200" y="193" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="15" font-weight="700">库位 ${loc}</text>
    </svg>
  `)
}

export function makeDefectPhoto({ title = '实测瑕疵特写', ts = '00:01:38', code = 'SKU', detail = '与卖家声明不一致' }) {
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <rect width="400" height="240" fill="#18181b"/>
      <rect x="32" y="28" width="336" height="164" rx="10" fill="#27272a" stroke="#52525b" stroke-width="1.5"/>
      <circle cx="200" cy="108" r="46" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="6 4"/>
      <path d="M174 84 L204 112 L228 92 M186 128 L218 104" stroke="#fca5a5" stroke-width="3" stroke-linecap="round"/>
      <rect x="44" y="38" width="114" height="22" rx="4" fill="#dc2626"/>
      <text x="101" y="53" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="11" font-weight="700">● 证据帧 ${ts}</text>
      <text x="200" y="176" text-anchor="middle" fill="#fecaca" font-family="sans-serif" font-size="12.5" font-weight="600">${title} · ${detail}</text>
      <text x="36" y="220" fill="#a1a1aa" font-family="monospace" font-size="11">单件 #${code} · 原片防篡改哈希已存证</text>
    </svg>
  `)
}

export function makeUnboxFrame({ code = 'SKU', waybill = 'SF1420998123', recording = true, stage = '拆封前外包装与打码面单核验' }) {
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 260">
      <rect width="480" height="260" fill="#0f172a"/>
      <rect x="24" y="22" width="432" height="216" rx="10" fill="#1e293b" stroke="${recording ? '#ef4444' : '#475569'}" stroke-width="2"/>
      <path d="M46 44 L72 44 M46 44 L46 70 M434 44 L408 44 M434 44 L434 70 M46 216 L72 216 M46 216 L46 190 M434 216 L408 216 M434 216 L434 190" stroke="#22c55e" stroke-width="2.5" fill="none"/>
      <rect x="136" y="64" width="208" height="124" rx="8" fill="#b45309" opacity="0.48" stroke="#f59e0b" stroke-width="2"/>
      <rect x="158" y="82" width="96" height="52" rx="4" fill="#f8fafc"/>
      <text x="166" y="99" fill="#0f172a" font-family="monospace" font-size="10" font-weight="700">${waybill}</text>
      <rect x="166" y="106" width="76" height="10" fill="#cbd5e1"/>
      <text x="166" y="127" fill="#64748b" font-family="sans-serif" font-size="9">客户隐私面单已受控遮蔽</text>
      <rect x="38" y="34" width="136" height="24" rx="5" fill="${recording ? '#dc2626' : '#334155'}"/>
      <text x="106" y="50" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="11.5" font-weight="700">${recording ? '● REC 工位高拍仪录制中' : '⏸ 待开启拆封前录像'}</text>
      <text x="240" y="212" text-anchor="middle" fill="#e2e8f0" font-family="sans-serif" font-size="12.5" font-weight="600">${stage} · #${code}</text>
    </svg>
  `)
}

export function makeSliceFrame({ idx = 1, ts = '01.2s', theme = 'aurora', quality = 'ok' }) {
  const themes = {
    aurora: ['#0f172a', '#1d4ed8', '#22d3ee'],
    sunset: ['#1e1b4b', '#be185d', '#fb923c'],
    forest: ['#052e16', '#15803d', '#86efac'],
    pure:   ['#f8fafc', '#e2e8f0', '#94a3b8'],
    blur:   ['#475569', '#64748b', '#94a3b8']
  }
  const [c1, c2, c3] = themes[theme] || themes.aurora
  const warnLabel = quality === 'blur' ? '模糊抖动' : quality === 'glare' ? '反光过曝' : quality === 'dup' ? '近重复帧' : quality === 'switch' ? '切换残影' : '清晰可用'
  const pillBg = quality === 'ok' ? '#059669' : '#dc2626'
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="g${idx}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="60%" stop-color="${c2}"/>
          <stop offset="100%" stop-color="${c3}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="#e2e8f0"/>
      <rect x="34" y="20" width="252" height="142" rx="6" fill="#0f172a" stroke="#334155" stroke-width="3"/>
      <rect x="41" y="27" width="238" height="128" fill="url(#g${idx})" opacity="${quality === 'blur' ? '0.55' : '1'}"/>
      ${quality === 'glare' ? '<circle cx="210" cy="70" r="38" fill="#ffffff" opacity="0.72"/>' : ''}
      ${quality === 'switch' ? '<rect x="130" y="27" width="40" height="128" fill="#ffffff" opacity="0.38"/>' : ''}
      <rect x="144" y="162" width="32" height="16" fill="#475569"/>
      <rect x="112" y="178" width="96" height="6" rx="3" fill="#334155"/>
      <rect x="10" y="10" width="76" height="20" rx="4" fill="#0f172a" opacity="0.82"/>
      <text x="48" y="24" text-anchor="middle" fill="#fff" font-family="monospace" font-size="10.5">帧#${idx} ${ts}</text>
      <rect x="230" y="10" width="80" height="20" rx="4" fill="${pillBg}"/>
      <text x="270" y="24" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="10.5" font-weight="700">${warnLabel}</text>
    </svg>
  `)
}
