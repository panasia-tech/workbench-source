/* 锚点中控 · 全工作台视觉画廊引擎 (Gallery View Engine)
 * 采用真实硬件实物照片、12 套无字子品类实景图与 50 个官方品牌/平台矢量 Logo，保留充足留白。
 */
(function () {
  "use strict";

  function B() {
    return window.LedgerBridge;
  }

  function assetUrl(path) {
    const map = typeof window !== "undefined" && window.__GALLERY_DATA_URIS__;
    return map && map[path] ? map[path] : path;
  }

  // ==================== 1. 12+ 子品类配置 + 65+ 官方品牌/影院/餐饮 Logo 词典 ====================
  const SUBCAT_VISUAL_MAP = {
    "综合餐饮卡券": { major: "virtual", photo: "/assets/gallery/cat_coffee_tea.webp", brands: ["starbucks", "luckin", "chagee", "heytea", "cotti", "mixue", "kfc", "mcdonalds", "meituan", "dianping"] },
    "餐饮茶饮券": { major: "virtual", photo: "/assets/gallery/cat_coffee_tea.webp", brands: ["starbucks", "luckin", "kfc", "mcdonalds", "heytea", "chagee"] },
    "连锁餐饮单店代付": { major: "virtual", photo: "/assets/gallery/cat_dining_pay.webp", brands: ["diandoude", "lvcha", "haidilao", "kfc", "mcdonalds", "pizzahut", "burgerking", "dominos"] },
    "电影票与演出票": { major: "virtual", photo: "/assets/gallery/cat_movie_tickets.webp", brands: ["wanda", "yintai_cinema", "cgv_cinema", "jinyi_cinema", "hengdian_cinema", "bona_cinema", "zhongying", "lumiere", "maoyan", "taopiaopiao", "damai"] },
    "景区与乐园门票": { major: "virtual", photo: "/assets/gallery/cat_theme_park.webp", brands: ["disney_sh", "disney_tk", "universal", "chimelong"] },
    "影音与数字会员": { major: "virtual", photo: "/assets/gallery/cat_movie_vip.webp", brands: ["tencent_video", "iqiyi", "bilibili", "netease_music", "qq_music", "baidu"] },
    "扫地机器人与智能清洁": { major: "physical", photo: "/assets/gallery/cat_robot_vacuum.webp", brands: ["narwal", "roborock", "ecovacs", "dreame"] },
    "电脑显示器": { major: "physical", photo: "/assets/gallery/cat_monitor.webp", brands: ["lg", "hkc", "aoc", "dell", "samsung"] },
    "音箱与桌面喇叭": { major: "physical", photo: "/assets/gallery/cat_speaker.webp", brands: ["harman_kardon", "jbl", "marshall", "bose"] },
    "耳机与穿戴音频": { major: "physical", photo: "/assets/gallery/cat_headphones.webp", brands: ["apple", "sony", "bose", "sennheiser", "beats"] },
    "3C外设与快充配件": { major: "physical", photo: "/assets/gallery/cat_3c_digital.webp", brands: ["anker", "ugreen", "logitech", "xiaomi"] },
    "CAD描图与工程制图": { major: "service", photo: "/assets/gallery/cat_cad_ai.webp", brands: ["autocad", "sketchup", "solidworks"] },
    "AI商业生图与视觉设计": { major: "service", photo: "/assets/gallery/cat_ai_design.webp", brands: ["photoshop", "midjourney", "figma"] },
    "远程刷机与游戏排障": { major: "service", photo: "/assets/gallery/cat_android_tech.webp", brands: ["android", "steam", "windows"] },
  };

  const BRAND_CATALOG = [
    // 显示器
    { id: "lg", name: "LG", logo: "/assets/brands/lg.svg", re: /\bLG\b|UltraFine/i },
    { id: "hkc", name: "HKC 惠科", logo: "/assets/brands/hkc.webp", re: /\bHKC\b|惠科|猎鹰/i },
    { id: "aoc", name: "AOC", logo: "/assets/brands/aoc.webp", re: /\bAOC\b|爱攻/i },
    { id: "dell", name: "Dell 戴尔", logo: "/assets/brands/dell.svg", re: /\bDell\b|戴尔/i },
    { id: "samsung", name: "Samsung 三星", logo: "/assets/brands/samsung.svg", re: /Samsung|三星|玄龙/i },
    // 音箱与桌面喇叭
    { id: "harman_kardon", name: "哈曼卡顿", logo: "/assets/brands/harman_kardon.svg", re: /哈曼卡顿|Harman\s*Kardon|琉璃|水晶4/i },
    { id: "jbl", name: "JBL", logo: "/assets/brands/jbl.svg", re: /\bJBL\b/i },
    { id: "marshall", name: "Marshall", logo: "/assets/brands/marshall.svg", re: /\bMarshall\b|马歇尔/i },
    { id: "bose", name: "Bose", logo: "/assets/brands/bose.svg", re: /\bBose\b/i },
    // 耳机与穿戴音频
    { id: "apple", name: "Apple AirPods", logo: "/assets/brands/apple.svg", re: /Apple|AirPods/i },
    { id: "sony", name: "Sony 索尼", logo: "/assets/brands/sony.svg", re: /Sony|索尼|WH-1000XM|WF-1000XM/i },
    { id: "sennheiser", name: "森海塞尔", logo: "/assets/brands/sennheiser.svg", re: /森海塞尔|Sennheiser|MOMENTUM/i },
    { id: "beats", name: "Beats", logo: "/assets/brands/beats.svg", re: /\bBeats\b/i },
    // 扫地机器人
    { id: "narwal", name: "云鲸 Narwal", logo: "/assets/brands/narwal.webp", re: /云鲸|Narwal|逍遥001/i },
    { id: "roborock", name: "石头 Roborock", logo: "/assets/brands/roborock.webp", re: /石头|Roborock|G20S|P20\s*Pro/i },
    { id: "ecovacs", name: "科沃斯 Ecovacs", logo: "/assets/brands/ecovacs.webp", re: /科沃斯|Ecovacs|X8\s*Pro/i },
    { id: "dreame", name: "追觅 Dreame", logo: "/assets/brands/dreame.webp", re: /追觅|Dreame|X40\s*Pro/i },
    // 3C外设
    { id: "anker", name: "Anker 安克", logo: "/assets/brands/anker.svg", re: /Anker|安克/i },
    { id: "ugreen", name: "绿联 UGREEN", logo: "/assets/brands/ugreen.webp", re: /绿联|UGREEN/i },
    { id: "logitech", name: "罗技 Logitech", logo: "/assets/brands/logitech.svg", re: /罗技|Logitech|GPW/i },
    { id: "xiaomi", name: "小米 Xiaomi", logo: "/assets/brands/xiaomi.svg", re: /小米|Xiaomi|米家/i },
    // 电影院线与演出票
    { id: "wanda", name: "万达影城", logo: "/assets/brands/wanda.svg", re: /万达/i },
    { id: "yintai_cinema", name: "银泰影城", logo: "/assets/brands/yintai_cinema.webp", re: /银泰/i },
    { id: "cgv_cinema", name: "CGV 影城", logo: "/assets/brands/cgv_cinema.webp", re: /\bCGV\b/i },
    { id: "jinyi_cinema", name: "金逸影城", logo: "/assets/brands/jinyi_cinema.webp", re: /金逸/i },
    { id: "hengdian_cinema", name: "横店电影城", logo: "/assets/brands/hengdian_cinema.webp", re: /横店/i },
    { id: "bona_cinema", name: "博纳影城", logo: "/assets/brands/bona_cinema.webp", re: /博纳/i },
    { id: "zhongying", name: "中影国际", logo: "/assets/brands/zhongying.webp", re: /中影/i },
    { id: "lumiere", name: "卢米埃影城", logo: "/assets/brands/lumiere.webp", re: /卢米埃/i },
    { id: "maoyan", name: "猫眼电影", logo: "/assets/brands/maoyan.webp", re: /猫眼/i },
    { id: "taopiaopiao", name: "淘票票", logo: "/assets/brands/taopiaopiao.webp", re: /淘票票/i },
    { id: "damai", name: "大麦演出", logo: "/assets/brands/damai.webp", re: /大麦|演出票|话剧/i },
    // 景区乐园
    { id: "disney_sh", name: "上海迪士尼", logo: "/assets/brands/disney_sh.webp", re: /上海迪士尼/i },
    { id: "disney_tk", name: "东京迪士尼(东迪)", logo: "/assets/brands/disney_tk.webp", re: /东京迪士尼|东迪/i },
    { id: "universal", name: "北京环球影城", logo: "/assets/brands/universal.webp", re: /环球影城|环球度假/i },
    { id: "chimelong", name: "长隆度假区", logo: "/assets/brands/chimelong.webp", re: /长隆/i },
    // 餐饮、茶饮综合卡券 & 单店代付品牌
    { id: "diandoude", name: "点都德", logo: "/assets/brands/diandoude.webp", re: /点都德/i },
    { id: "lvcha", name: "绿茶餐厅", logo: "/assets/brands/lvcha.webp", re: /绿茶/i },
    { id: "haidilao", name: "海底捞", logo: "/assets/brands/haidilao.webp", re: /海底捞/i },
    { id: "kfc", name: "肯德基 KFC", logo: "/assets/brands/kfc_cn.webp", re: /肯德基|KFC/i },
    { id: "mcdonalds", name: "麦当劳", logo: "/assets/brands/mcdonalds.svg", re: /麦当劳|麦乐送/i },
    { id: "pizzahut", name: "必胜客", logo: "/assets/brands/pizzahut.webp", re: /必胜客/i },
    { id: "burgerking", name: "汉堡王", logo: "/assets/brands/burgerking_cn.webp", re: /汉堡王/i },
    { id: "dominos", name: "达美乐", logo: "/assets/brands/dominos.webp", re: /达美乐/i },
    { id: "starbucks", name: "星巴克", logo: "/assets/brands/starbucks.svg", re: /星巴克/i },
    { id: "luckin", name: "瑞幸咖啡", logo: "/assets/brands/luckin.webp", re: /瑞幸/i },
    { id: "cotti", name: "库迪咖啡", logo: "/assets/brands/cotti.webp", re: /库迪/i },
    { id: "heytea", name: "喜茶", logo: "/assets/brands/heytea.webp", re: /喜茶/i },
    { id: "chagee", name: "霸王茶姬", logo: "/assets/brands/chagee.webp", re: /霸王茶姬/i },
    { id: "mixue", name: "蜜雪冰城", logo: "/assets/brands/mixue.webp", re: /蜜雪/i },
    { id: "meituan", name: "美团", logo: "/assets/brands/meituan.webp", re: /美团/i },
    { id: "dianping", name: "大众点评", logo: "/assets/brands/dianping.webp", re: /点评/i },
    // 影音会员
    { id: "tencent_video", name: "腾讯视频", logo: "/assets/brands/tencent_video.webp", re: /腾讯视频/i },
    { id: "iqiyi", name: "爱奇艺", logo: "/assets/brands/iqiyi.webp", re: /爱奇艺/i },
    { id: "bilibili", name: "哔哩哔哩", logo: "/assets/brands/bilibili.svg", re: /哔哩哔哩|B站|大会员/i },
    { id: "netease_music", name: "网易云音乐", logo: "/assets/brands/netease_music.svg", re: /网易云/i },
    { id: "qq_music", name: "QQ音乐", logo: "/assets/brands/qq_music.webp", re: /QQ音乐/i },
    { id: "baidu", name: "百度网盘", logo: "/assets/brands/baidu.svg", re: /百度网盘/i },
    // 服务
    { id: "autocad", name: "AutoCAD", logo: "/assets/brands/autocad.svg", re: /CAD|DWG/i },
    { id: "sketchup", name: "SketchUp", logo: "/assets/brands/sketchup.svg", re: /SketchUp|效果图/i },
    { id: "solidworks", name: "SolidWorks", logo: "/assets/brands/solidworks.svg", re: /机械|SolidWorks|施工图/i },
    { id: "photoshop", name: "Photoshop", logo: "/assets/brands/photoshop.svg", re: /Photoshop|PS|精修|海报|主图/i },
    { id: "midjourney", name: "Midjourney", logo: "/assets/brands/midjourney.webp", re: /Midjourney|AI|生图|模特/i },
    { id: "figma", name: "Figma", logo: "/assets/brands/figma.svg", re: /Figma|UI|SaaS/i },
    { id: "android", name: "Android 刷机", logo: "/assets/brands/android.svg", re: /安卓|Android|刷机|BL解锁|Root/i },
    { id: "steam", name: "Steam / 游戏", logo: "/assets/brands/steam.svg", re: /三角洲|游戏|Steam/i },
    { id: "windows", name: "Windows 系统", logo: "/assets/brands/windows.svg", re: /Windows|虚拟化|报错|系统/i },
  ];

  const BRAND_BY_ID = Object.fromEntries(BRAND_CATALOG.map((b) => [b.id, b]));

  function detectStoreBrands(p) {
    const txt = `${p.display_name || ""} ${p.selling_items || ""} ${p.virtual_biz_usage || ""}`;
    const hits = [];
    for (const b of BRAND_CATALOG) {
      if (b.re.test(txt)) hits.push(b);
    }
    return hits;
  }

  function storeCategoryPhotoPath(p) {
    const role = p.account_role || "";
    const maj = p.biz_major_type || "";
    const cat = p.selling_category || "";
    const txt = `${cat} ${p.selling_items || ""} ${p.virtual_biz_usage || ""} ${p.display_name || ""}`;
    if (role === "purchase_only" || maj === "procurement") {
      if (/电影|猫眼|淘票票|万达|银泰|CGV|金逸/.test(txt)) return "/assets/gallery/cat_movie_tickets.webp";
      if (/餐饮|星巴克|瑞幸|喜茶|海底捞|肯德基|麦当劳/.test(txt)) return "/assets/gallery/cat_coffee_tea.webp";
      return "/assets/gallery/cat_voucher_buy.webp";
    }
    if (role === "media_traffic" || maj === "marketing") {
      if (/电影|探店|影院/.test(txt)) return "/assets/gallery/cat_movie_tickets.webp";
      if (/咖啡|火锅|茶饮/.test(txt)) return "/assets/gallery/cat_coffee_tea.webp";
      return "/assets/gallery/cat_social_mkt.webp";
    }
    if (SUBCAT_VISUAL_MAP[cat]) return SUBCAT_VISUAL_MAP[cat].photo;
    if (/点都德|绿茶|海底捞|肯德基|麦当劳|必胜客|汉堡王|达美乐|代付/.test(txt) && /代付|买单|代下单/.test(txt)) return "/assets/gallery/cat_dining_pay.webp";
    if (/扫地机|云鲸|石头|科沃斯|追觅/.test(txt)) return "/assets/gallery/cat_robot_vacuum.webp";
    if (/显示器|LG|HKC|AOC|Dell|玄龙/.test(txt)) return "/assets/gallery/cat_monitor.webp";
    if (/音箱|喇叭|哈曼|JBL|Marshall|Bose/.test(txt)) return "/assets/gallery/cat_speaker.webp";
    if (/耳机|AirPods|Sony|森海塞尔|Beats/.test(txt)) return "/assets/gallery/cat_headphones.webp";
    if (/电影|猫眼|淘票票|万达|银泰|CGV|金逸|横店|博纳|中影|卢米埃|大麦|演出/.test(txt)) return "/assets/gallery/cat_movie_tickets.webp";
    if (/迪士尼|东迪|环球|长隆|乐园|景区/.test(txt)) return "/assets/gallery/cat_theme_park.webp";
    if (/AI商业生图|Midjourney|Photoshop|Figma|精修/.test(txt)) return "/assets/gallery/cat_ai_design.webp";
    if (/CAD|设计|描图/.test(txt)) return "/assets/gallery/cat_cad_ai.webp";
    if (/刷机|排障|游戏|三角洲|远程|安卓/.test(txt)) return "/assets/gallery/cat_android_tech.webp";
    if (maj === "physical" || /3C|外设|快充|充电|键鼠|Anker|绿联|罗技/.test(txt)) return "/assets/gallery/cat_3c_digital.webp";
    if (/影音|会员|腾讯|爱奇艺|哔哩|网盘/.test(txt)) return "/assets/gallery/cat_movie_vip.webp";
    if (/餐饮|茶饮|咖啡|奶茶|星巴克|瑞幸|喜茶|霸王茶姬|蜜雪|库迪/.test(txt)) return "/assets/gallery/cat_coffee_tea.webp";
    if (maj === "service") return "/assets/gallery/cat_cad_ai.webp";
    return "/assets/gallery/cat_coffee_tea.webp";
  }

  function resolveStoreVisual(accRef) {
    const pas = (B().state.boot && B().state.boot.platform_accounts) || [];
    const targetId = accRef && (accRef.id || accRef.platform_account_id);
    const full = (targetId && pas.find((a) => a.id === targetId)) || accRef || {};
    const coverPath = storeCategoryPhotoPath(full);
    const brands = detectStoreBrands(full);
    const fallbackBrands = (SUBCAT_VISUAL_MAP[full.selling_category] || {}).brands || [];
    const brandList = brands.length ? brands : fallbackBrands.map((id) => BRAND_BY_ID[id]).filter(Boolean);
    const catLabel = full.selling_category || (full.account_role === "purchase_only" ? "采购买券" : full.account_role === "marketing_only" ? "社媒引流" : "主营铺货");
    return {
      full,
      coverPath,
      coverUrl: assetUrl(coverPath),
      brands: brandList,
      catLabel,
    };
  }

  function renderProxyBoundStoresChips(accounts) {
    const { esc } = B();
    const list = accounts || [];
    if (!list.length) return `<span class="badge badge-gray">空闲备用</span>`;
    return `
      <div class="px-visual-stack">
        ${list.slice(0, 3).map((r) => {
          const vis = resolveStoreVisual(r);
          const subLogos = vis.brands.slice(0, 4);
          return `
            <span class="px-store-visual-chip" title="${esc(r.platform_label)} · ${esc(r.display_name)} (${esc(vis.catLabel)})">
              <img src="${esc(vis.coverUrl)}" alt="${esc(vis.catLabel)}" class="px-chip-cover" loading="lazy" />
              <span class="px-chip-text">${esc(r.platform_label)}·${esc(r.display_name)}</span>
              ${subLogos.length ? `<span class="px-chip-brands">${subLogos.map((br) => `<img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" title="${esc(br.name)}" loading="lazy" />`).join("")}</span>` : ""}
            </span>
          `;
        }).join("")}
        ${list.length > 3 ? `<span class="badge badge-gray">+${list.length - 3}</span>` : ""}
      </div>
    `;
  }

  function hardwarePhotoPath(brandModel, deviceKind) {
    const m = String(brandModel || "");
    if (/Mac\s*Pro/i.test(m)) return "/assets/gallery/hw_mac_pro_2013.webp";
    if (/Dell|T7610/i.test(m)) return "/assets/gallery/hw_dell_t7610.webp";
    if (/HP|Z820/i.test(m)) return "/assets/gallery/hw_hp_z820.webp";
    if (/IBM|x3650/i.test(m)) return "/assets/gallery/hw_ibm_x3650.webp";
    if (/Mate\s*40|华为/i.test(m)) return "/assets/gallery/hw_huawei_mate40.webp";
    if (/小米|Xiaomi|12\s*Pro/i.test(m)) return "/assets/gallery/hw_xiaomi_12pro.webp";
    if (deviceKind && deviceKind !== "adspower_pc_host") return "/assets/gallery/hw_xiaomi_12pro.webp";
    return "/assets/gallery/hw_mac_pro_2013.webp";
  }

  function hostMiniThumb(brandModel) {
    const { esc } = B();
    const src = assetUrl(hardwarePhotoPath(brandModel, "adspower_pc_host"));
    return `<img src="${esc(src)}" alt="${esc(brandModel || "主机")}" class="host-mini-thumb" loading="lazy" />`;
  }

  function carrierLogoInfo(carrier) {
    const c = String(carrier || "");
    if (c.includes("联通")) {
      return { logo: assetUrl("/assets/gallery/carrier_cucc.svg"), cls: "brand-cucc", name: "中国联通" };
    }
    if (c.includes("电信")) {
      return { logo: assetUrl("/assets/gallery/carrier_ctcc.svg"), cls: "brand-ctcc", name: "中国电信" };
    }
    return { logo: assetUrl("/assets/gallery/carrier_cmcc.svg"), cls: "brand-cmcc", name: "中国移动" };
  }

  // ==================== 1B. 店铺大全：L1 子品类实景卡片 & L2 官方品牌 Logo 墙 ====================
  function renderCategoryShowcase(subcatCards, activeSubCat) {
    const { esc } = B();
    if (!subcatCards || subcatCards.length === 0) return "";
    return `
      <div class="dir-subcat-grid">
        ${subcatCards.map((sc) => {
          const meta = SUBCAT_VISUAL_MAP[sc.name] || { major: sc.major, photo: "/assets/gallery/cat_coffee_tea.webp", brands: [] };
          const brandLogos = (sc.brands && sc.brands.length ? sc.brands : meta.brands.map((id) => BRAND_BY_ID[id]).filter(Boolean)).slice(0, 5);
          return `
            <button type="button"
              class="dir-subcat-card ${activeSubCat === sc.name ? "active" : ""}"
              data-dir-subcat="${esc(sc.name)}"
              data-dir-submajor="${esc(meta.major || sc.major || "virtual")}">
              <div class="dir-subcat-photo">
                <img src="${esc(assetUrl(meta.photo))}" alt="${esc(sc.name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim"></div>
                <div class="dir-subcat-badge mono">${sc.count} 店</div>
              </div>
              <div class="dir-subcat-info">
                <div class="dir-subcat-name">${esc(sc.name)}</div>
                <div class="dir-mini-logos">
                  ${brandLogos.map((br) => `
                    <span class="dir-mini-logo-chip" title="${esc(br.name)}">
                      <img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" loading="lazy" />
                    </span>
                  `).join("")}
                </div>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderBrandLogoWall(brandItems, activeBrandId) {
    const { esc } = B();
    if (!brandItems || brandItems.length === 0) return "";
    return `
      <div class="dir-brand-wall">
        ${brandItems.map((it) => `
          <button type="button"
            class="dir-brand-tile ${activeBrandId === it.brand.id ? "active" : ""}"
            data-dir-brand="${esc(it.brand.id)}">
            <div class="dir-brand-tile-logo">
              <img src="${esc(assetUrl(it.brand.logo))}" alt="${esc(it.brand.name)}" class="dir-brand-img" loading="lazy" />
            </div>
            <div class="dir-brand-tile-name">${esc(it.brand.name)}</div>
            <div class="dir-brand-tile-cnt mono">${it.count} 家店</div>
          </button>
        `).join("")}
      </div>
    `;
  }

  // ==================== 2. 账号矩阵 & 店铺大全 实景图画廊 ====================
  function renderPlatformGallery(rows, opts) {
    const { esc, fenToShortYuan, renderRowActions } = B();
    const compactDir = Boolean(opts && opts.compactDirectory);
    const gridCls = compactDir ? "gal-grid dir-gal-grid" : "gal-grid";

    return `
      <div class="${gridCls}">
        ${rows.map((p) => {
          const platCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("platform", p.id) : null;
          const isAlert = (p.proxy_days_left !== null && p.proxy_days_left <= 7) || (platCase && platCase.has_rejected);
          const fallbackPath = storeCategoryPhotoPath(p);
          const fallbackUrl = assetUrl(fallbackPath);
          const hasRemoteCover = p.homepage_cover_url && /^https?:\/\//i.test(p.homepage_cover_url);
          // 统一以主营项目实景图为封面（支持远程封面仅在无主营配置时回落）
          const imgSrc = fallbackUrl;
          const roleZh = p.account_role === "sales_only" ? "销售店" : p.account_role === "purchase_only" ? "采购号" : "引流号";
          const catLabel = p.selling_category || (p.biz_major_label ? `${p.biz_major_label}` : roleZh);
          const rawTags = (p.selling_items && p.selling_items.trim())
            ? p.selling_items.split(/[、,，/;\n]+/).map((s) => s.trim()).filter(Boolean)
            : (p.selling_item_tags && p.selling_item_tags.length)
              ? p.selling_item_tags
              : (p.virtual_biz_usage || "").split(/[、,，/;\n]+/).map((s) => s.trim()).filter(Boolean);
          const topGoods = rawTags.slice(0, 2).join(" · ") || "待记主卖商品";
          const detected = detectStoreBrands(p);
          const fallbackBrandIds = (SUBCAT_VISUAL_MAP[catLabel] || {}).brands || [];
          const brands = (detected.length ? detected : fallbackBrandIds.map((id) => BRAND_BY_ID[id]).filter(Boolean)).slice(0, 6);
          const subLine = compactDir
            ? `${p.entity_code || "独立"} · ${p.legal_person_name || p.operator_staff || "-"} · ${topGoods}`
            : `${p.entity_code || "独立"} · 负责:${p.operator_staff || "-"} · ${topGoods}`;

          const priBtn = platCase && platCase.status !== "completed"
            ? `<button type="button" class="btn btn-primary btn-xs" data-open-wizard="${esc(platCase.id)}">继续开店</button>`
            : `<button type="button" class="btn btn-outline btn-xs" data-detail-plat="${esc(p.id)}">详情</button>`;

          return `
            <article class="gal-card ${isAlert ? "is-alert" : ""}">
              <div class="gal-cover gal-cover-click" data-detail-plat="${esc(p.id)}">
                <img src="${esc(imgSrc)}" alt="${esc(catLabel)}" class="gal-cover-img" loading="lazy" ${hasRemoteCover ? `data-remote-cover="${esc(p.homepage_cover_url)}"` : ""} />
                <div class="gal-cover-scrim"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark">${esc(p.platform_label)}</span>
                  <span class="gal-pill dark">${esc(catLabel)}</span>
                </div>
                <div class="gal-cover-bottom">
                  <span class="gal-cover-caption">${esc(topGoods)}</span>
                  <div class="gal-cover-right">
                    ${brands.length ? `<div class="gal-card-brands">${brands.map((br) => `<span class="gal-card-brand-dot" title="${esc(br.name)}"><img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" loading="lazy" /></span>`).join("")}</div>` : ""}
                    ${p.month_gmv_fen ? `<span class="gal-pill dark mono">月 ${fenToShortYuan(p.month_gmv_fen)}</span>` : ""}
                  </div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row">
                  <strong class="gal-title link-title" data-detail-plat="${esc(p.id)}" title="${esc(p.display_name)}">${esc(p.display_name)}</strong>
                  ${p.store_url ? `<a class="gal-ext-link" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer" title="打开店铺主页">主页↗</a>` : ""}
                </div>
                <div class="gal-sub" title="${esc(subLine)}">${esc(subLine)}</div>
              </div>
              <div class="gal-foot">
                <button type="button" class="btn btn-ghost btn-xs" data-quick-catalog="${esc(p.id)}">🏷 卖什么</button>
                ${renderRowActions(priBtn, [
                  `<button type="button" data-quick-catalog="${esc(p.id)}">🏷️ 记卖什么 / 抓主页</button>`,
                  p.store_url ? `<a class="row-menu-link" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer">🌐 打开店铺主页 ↗</a>` : "",
                  `<button type="button" data-detail-plat="${esc(p.id)}">🔍 查看完整详情</button>`,
                  `<button type="button" data-edit-table="platform_accounts" data-edit-id="${esc(p.id)}">✏️ 编辑账号</button>`,
                ])}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 3. 设备号卡 真实硬件实物画廊 ====================
  function renderDevicesGallery(rows) {
    const { esc, fenToYuan, maskStr, renderRowActions } = B();
    return `
      <div class="gal-grid">
        ${rows.map((d) => {
          const lvl = d.loc_net_compliance_level || "green";
          const hot = d.device_kind === "adspower_pc_host" ? d.temp_c >= 75 : d.temp_c >= 40;
          const isAlert = lvl === "red" || hot;
          const photo = assetUrl(hardwarePhotoPath(d.brand_model, d.device_kind));
          const kindBadge = d.device_kind === "adspower_pc_host" ? "DDR3 主机" : d.device_kind === "procurement_phone" ? "采购机" : (d.brand_model || "").includes("Mate 40") ? "群控机" : "业务手机";
          const statusCls = lvl === "red" ? "badge-red" : lvl === "amber" ? "badge-amber" : "badge-green";
          return `
            <article class="gal-card ${isAlert ? "is-alert" : ""}">
              <div class="gal-cover gal-cover-click" data-detail-device="${esc(d.id)}">
                <img src="${esc(photo)}" alt="${esc(d.brand_model)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(d.device_code)}</span>
                  <span class="badge ${statusCls}">${esc(d.loc_net_compliance_label || "在司·公司网")}</span>
                </div>
                <div class="gal-cover-bottom">
                  <span class="gal-cover-caption">${kindBadge} · ${esc(d.geo_location_label || d.workstation_loc || "机位")}</span>
                  <span class="gal-pill dark mono">${d.temp_c ?? 34}℃</span>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row">
                  <strong class="gal-title link-title" data-detail-device="${esc(d.id)}" title="${esc(d.brand_model)}">${esc(d.brand_model)}</strong>
                </div>
                <div class="gal-sub mono">保管:${esc(d.custodian_staff)} · 原值 ${fenToYuan(d.purchase_cost_fen || 0)}${d.sim_slot_1_id ? ` · ${maskStr(d.slot_1_phone, "phone")}` : ""}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub mono">${esc(d.asset_no || d.ram_summary_text || "-")}</span>
                ${renderRowActions(
                  `<button type="button" class="btn btn-outline btn-xs" data-detail-device="${esc(d.id)}">详情</button>`,
                  [`<button type="button" data-edit-table="physical_devices" data-edit-id="${esc(d.id)}">✏️ 编辑设备</button>`]
                )}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 4. 资金账户（官方支付宝 Logo 卡片）& 单号财务槽画廊 ====================
  function renderAlipayGallery(rows) {
    const { esc, fenToYuan, maskStr, renderRowActions, roleBadge, state } = B();
    const aliLogo = assetUrl("/assets/gallery/alipay_logo.svg");
    return `
      <div class="gal-grid">
        ${rows.map((a) => {
          const isPersonal = a.account_ownership === "personal_procurement";
          const aliCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("alipay", a.id) : null;
          const poolTxt = a.pooling_mode === "api_transfer" ? "有限公司·API直连" : "个体户·资金管家";
          const quotaTxt = isPersonal
            ? `${esc(a.legal_person_name)} ${a.legal_person_age}岁 (${a.legal_person_personal_used}/${a.legal_person_personal_quota})`
            : poolTxt;
          const subLine = `${esc(a.login_email)}${a.bound_sim_id ? ` · ${maskStr(a.bound_phone, "phone")}` : ""}`;
          const priBtn = aliCase && aliCase.status !== "completed"
            ? `<button class="btn btn-primary btn-xs" data-open-wizard="${esc(aliCase.id)}">开户步骤</button>`
            : `<button class="btn btn-outline btn-xs" data-detail-alipay="${esc(a.id)}">详情</button>`;
          return `
            <article class="gal-card">
              <div class="gal-cover gal-cover-brand brand-alipay gal-cover-click" data-detail-alipay="${esc(a.id)}">
                <div class="gal-brand-top">
                  <img src="${esc(aliLogo)}" alt="支付宝" class="gal-brand-logo sm" loading="lazy" />
                  <span class="gal-brand-chip ${isPersonal ? "warm" : a.is_entity_master_fund ? "indigo" : ""}">${isPersonal ? "个人采购" : a.is_entity_master_fund ? "汇集主账户" : "企业店铺户"}</span>
                </div>
                <div class="gal-brand-center">
                  <div class="gal-brand-amt mono">${fenToYuan(a.balance_fen)}</div>
                  <div class="gal-brand-meta">${esc(a.entity_code || "-")} · ${quotaTxt}</div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row">
                  <strong class="gal-title link-title" data-detail-alipay="${esc(a.id)}">${esc(a.account_name)}</strong>
                  ${roleBadge(a.trade_direction)}
                </div>
                <div class="gal-sub mono" title="${esc(subLine)}">${esc(subLine)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub mono">${esc(a.account_code)}</span>
                ${renderRowActions(priBtn, [
                  aliCase ? `<button type="button" data-open-wizard="${esc(aliCase.id)}">📖 查看开户清单</button>` : "",
                  state.viewerRole === "boss" ? `<button type="button" data-edit-table="alipay_accounts" data-edit-id="${esc(a.id)}">✏️ 编辑账户</button>` : "",
                ])}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  function renderFinanceSlotGallery(rows) {
    const { esc, fenToYuan, fenToShortYuan, settlementBadge, roleBadge } = B();
    return `
      <div class="gal-grid">
        ${rows.map((p) => {
          const gmv = Number(p.month_gmv_fen || 0);
          const cost = Number(p.month_cost_fen || 0);
          const ratio = gmv > 0 ? Math.min(100, Math.round((cost / gmv) * 100)) : 0;
          const coverUrl = assetUrl(storeCategoryPhotoPath(p));
          return `
            <article class="gal-card">
              <div class="gal-cover gal-cover-click" data-detail-plat="${esc(p.id)}">
                <img src="${esc(coverUrl)}" alt="${esc(p.display_name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark">${esc(p.platform_label)}</span>
                  ${roleBadge(p.account_role)}
                </div>
                <div class="gal-wallet-center">
                  <div class="gal-wallet-label">${p.account_role === "sales_only" ? "月预估净毛利" : p.account_role === "purchase_only" ? "月采购支出" : "引流隔离通道"}</div>
                  <div class="gal-wallet-amt mono">${p.account_role === "sales_only" ? fenToYuan(p.net_margin_fen) : p.account_role === "purchase_only" ? fenToShortYuan(p.month_cost_fen) : "零收付"}</div>
                </div>
                <div class="gal-cover-bottom" style="padding-top:2px;">
                  <div class="gal-meter-track"><div class="gal-meter-fill" style="width:${100 - ratio}%"></div></div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row">
                  <strong class="gal-title link-title" data-detail-plat="${esc(p.id)}">${esc(p.display_name)}</strong>
                </div>
                <div class="gal-sub mono">费率 ${p.commission_rate_bps ? `${(p.commission_rate_bps / 100).toFixed(2)}%` : "0%"} · 保证金 ${p.deposit_fen ? fenToShortYuan(p.deposit_fen) : "¥0"}</div>
              </div>
              <div class="gal-foot">
                ${settlementBadge(p)}
                <button type="button" class="btn btn-outline btn-xs" data-detail-plat="${esc(p.id)}">详情</button>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 5. 执照税务 真实商务影像卡片画廊 ====================
  function renderEntitiesGallery(rows) {
    const { esc, majorBadgeHtml, renderRowActions } = B();
    const bgLicense = assetUrl("/assets/gallery/bg_license.webp");
    return `
      <div class="gal-grid">
        ${rows.map((e) => {
          const isCorp = e.entity_type === "company";
          const pct = e.tax_registration ? Number(e.tax_registration.quota_usage_pct || 0) : 0;
          return `
            <article class="gal-card">
              <div class="gal-cover gal-cover-click" data-detail-entity="${esc(e.id)}">
                <img src="${esc(bgLicense)}" alt="${esc(e.entity_name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(e.entity_code)}</span>
                  ${majorBadgeHtml(e.biz_major_type)}
                </div>
                <div class="gal-cert-emblem">
                  <div class="gal-cert-tag">${isCorp ? "🏢 有限责任公司" : "🧾 个体工商户"} · ${e.sales_store_count}店/${e.alipay_count}户</div>
                  <div class="gal-cert-uscc mono">${esc(e.uscc)}</div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row">
                  <strong class="gal-title link-title" data-detail-entity="${esc(e.id)}" title="${esc(e.entity_name)}">${esc(e.entity_name)}</strong>
                </div>
                <div class="gal-sub">${esc(e.legal_person_name)} · 主营:${esc(e.biz_sub_category || "-")} · 季税 ${pct}%</div>
              </div>
              <div class="gal-foot">
                <span class="badge badge-green">${esc(e.license_status)}</span>
                ${renderRowActions(`<button type="button" class="btn btn-outline btn-xs" data-detail-entity="${esc(e.id)}">穿透</button>`, [`<button type="button" data-edit-table="business_entities" data-edit-id="${esc(e.id)}">✏️ 编辑主体</button>`])}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  function renderTaxGallery(rows) {
    const { esc, fenToShortYuan } = B();
    const bgLicense = assetUrl("/assets/gallery/bg_license.webp");
    return `
      <div class="gal-grid">
        ${rows.map((t) => {
          const pct = Number(t.quota_usage_pct || 0);
          return `
            <article class="gal-card ${pct >= 80 ? "is-alert" : ""}">
              <div class="gal-cover">
                <img src="${esc(bgLicense)}" alt="${esc(t.tax_bureau_name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(t.entity_code)}</span>
                  <span class="badge ${pct >= 80 ? "badge-amber" : "badge-green"}">${pct >= 80 ? "关注 80%+" : "正常"}</span>
                </div>
                <div class="gal-wallet-center">
                  <div class="gal-wallet-label">${esc(t.current_period)} 已申报额度</div>
                  <div class="gal-wallet-amt mono">${fenToShortYuan(t.quarter_sales_fen)} <small style="font-size:12px;opacity:.8">/ ${fenToShortYuan(t.quarter_exempt_limit_fen)}</small></div>
                </div>
                <div class="gal-cover-bottom" style="padding-top:2px;">
                  <div class="gal-meter-track"><div class="gal-meter-fill ${pct >= 80 ? "warn" : ""}" style="width:${Math.min(100, pct)}%"></div></div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title">${esc(t.tax_bureau_name)}</strong></div>
                <div class="gal-sub">${esc(t.taxpayer_type)} · 办税:${esc(t.tax_officer_name)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub mono">截止 ${esc(t.next_due_date)}</span>
                <button type="button" class="btn btn-outline btn-xs" data-edit-table="tax_registrations" data-edit-id="${esc(t.id)}">编辑</button>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  function renderAnnualGallery(rows) {
    const { esc, maskStr } = B();
    const bgLicense = assetUrl("/assets/gallery/bg_license.webp");
    return `
      <div class="gal-grid">
        ${rows.map((ar) => {
          const ok = ar.report_status === "publicized";
          return `
            <article class="gal-card">
              <div class="gal-cover">
                <img src="${esc(bgLicense)}" alt="${esc(ar.aic_bureau_name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(ar.entity_code)}</span>
                  <span class="badge ${ok ? "badge-green" : "badge-amber"}">${ok ? "已公示" : "待填报"}</span>
                </div>
                <div class="gal-wallet-center">
                  <div class="gal-wallet-label">工商年度报告公示</div>
                  <div class="gal-wallet-amt mono">${ar.report_year} 年度</div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title">${esc(ar.aic_bureau_name)}</strong></div>
                <div class="gal-sub mono">联络员 ${esc(ar.liaison_name)} · ${ar.liaison_sim_id ? maskStr(ar.liaison_phone, "phone") : "未绑手机"}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub">${esc(ar.window_period || "1月~6月")}</span>
                <button type="button" class="btn btn-outline btn-xs" data-edit-table="annual_reports" data-edit-id="${esc(ar.id)}">编辑</button>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  function renderClientsGallery(rows) {
    const { esc, maskStr } = B();
    const bgLicense = assetUrl("/assets/gallery/bg_license.webp");
    return `
      <div class="gal-grid">
        ${rows.map((lp) => {
          const used = Number(lp.personal_alipay_used_count || 0);
          const quota = Number(lp.personal_alipay_quota || 2);
          return `
            <article class="gal-card">
              <div class="gal-cover">
                <img src="${esc(bgLicense)}" alt="${esc(lp.name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark">${lp.client_age || "-"}岁 · 个支 ${used}/${quota}</span>
                  <span class="badge badge-green">${esc(lp.face_verify_sla)}</span>
                </div>
                <div class="gal-client-center">
                  <div class="gal-avatar">${esc((lp.name || "客").slice(0, 1))}</div>
                  <div>
                    <div class="gal-client-name">${esc(lp.name)}</div>
                    <div class="gal-client-id mono">${maskStr(lp.id_card_no, "idcard")}</div>
                  </div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title">委托编号 ${esc(lp.agency_contract_no)}</strong></div>
                <div class="gal-sub mono">手机 ${maskStr(lp.primary_phone, "phone")} · 合同至 ${esc(lp.contract_expires_at)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub">${lp.is_senior_60_plus ? "≥60岁 3个支槽位" : "<60岁 2个支槽位"}</span>
                <button type="button" class="btn btn-outline btn-xs" data-edit-table="legal_persons" data-edit-id="${esc(lp.id)}">编辑</button>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 6. 家宽代理节点（以主绑店铺主营项目为封面 + 子品牌Logo）& 专窗 ====================
  function renderProxiesGallery(rows) {
    const { esc, fenToYuan, proxyCountdownBadge, renderRowActions } = B();
    const bgNet = assetUrl("/assets/gallery/bg_network.webp");
    return `
      <div class="gal-grid">
        ${rows.map((px) => {
          const dLeft = px.days_left;
          const isAlert = dLeft !== null && dLeft <= 7;
          const accs = px.reused_accounts || [];
          const primaryAcc = accs[0] || null;
          const vis = primaryAcc ? resolveStoreVisual(primaryAcc) : null;
          const coverUrl = vis ? vis.coverUrl : bgNet;
          const mainCat = vis ? vis.catLabel : "空闲待绑";
          const allBrands = [];
          const seenBr = new Set();
          for (const ac of accs) {
            for (const br of resolveStoreVisual(ac).brands) {
              if (!seenBr.has(br.id)) {
                seenBr.add(br.id);
                allBrands.push(br);
              }
            }
          }
          const brandIcons = allBrands.slice(0, 6);
          const firstAcc = primaryAcc ? `${primaryAcc.platform_label}:${primaryAcc.display_name}` : "空闲备用家宽";
          return `
            <article class="gal-card ${isAlert ? "is-alert" : ""}">
              <div class="gal-cover gal-cover-click" data-detail-proxy="${esc(px.id)}">
                <img src="${esc(coverUrl)}" alt="${esc(mainCat)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(px.proxy_code)} · ${esc(px.isp_region.replace(/浙江/, ""))}</span>
                  ${proxyCountdownBadge(px.days_left, px.expires_at)}
                </div>
                <div class="gal-cover-bottom">
                  <span class="gal-cover-caption">${esc(mainCat)} · <span class="mono">${esc(px.exit_ip)}</span></span>
                  ${brandIcons.length ? `<div class="gal-card-brands">${brandIcons.map((br) => `<span class="gal-card-brand-dot" title="${esc(br.name)}"><img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" loading="lazy" /></span>`).join("")}</div>` : ""}
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title link-title" data-detail-proxy="${esc(px.id)}">${esc(firstAcc)}${accs.length > 1 ? ` +${accs.length - 1}` : ""}</strong></div>
                <div class="gal-sub mono">${fenToYuan(px.monthly_cost_fen)}/月 · ${px.bound_window_count} 专窗 · 到期 ${esc(px.expires_at)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub">${accs.length ? `已跑 ${accs.length} 平台` : "未绑账号"}</span>
                ${renderRowActions(
                  isAlert ? `<button class="btn btn-success btn-xs" data-renew-proxy="${esc(px.id)}">+续1月</button>` : `<button class="btn btn-outline btn-xs" data-detail-proxy="${esc(px.id)}">穿透</button>`,
                  [
                    `<button type="button" data-detail-proxy="${esc(px.id)}">🔍 查看详情</button>`,
                    `<button type="button" data-renew-proxy="${esc(px.id)}">➕ 续费 1 个月</button>`,
                    `<button type="button" data-edit-table="proxy_ips" data-edit-id="${esc(px.id)}">✏️ 编辑代理</button>`,
                    `<button type="button" class="kebab-danger" data-del-table="proxy_ips" data-del-id="${esc(px.id)}">🗑 删除代理</button>`,
                  ]
                )}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  function renderAdsWindowsGallery(rows) {
    const { esc, roleBadge, renderRowActions } = B();
    const bgNet = assetUrl("/assets/gallery/bg_network.webp");
    return `
      <div class="gal-grid">
        ${rows.map((w) => {
          const accs = w.bound_accounts || [];
          const primaryAcc = accs[0] || null;
          const vis = primaryAcc ? resolveStoreVisual(primaryAcc) : null;
          const coverUrl = vis ? vis.coverUrl : bgNet;
          const brandIcons = (vis ? vis.brands : []).slice(0, 5);
          const accSummary = accs.map((a) => `${a.platform_label}:${a.display_name}`).join("、") || "空窗待绑账号";
          return `
            <article class="gal-card">
              <div class="gal-cover">
                <img src="${esc(coverUrl)}" alt="${esc(w.window_name)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark mono">${esc(w.profile_code)} #${esc(w.ads_serial_no || "")}</span>
                  ${roleBadge(w.role_isolation)}
                </div>
                <div class="gal-cover-bottom">
                  <span class="gal-cover-caption mono">${esc(vis ? vis.catLabel : w.proxy_code)} · ${esc(w.proxy_exit_ip || "-")}</span>
                  ${brandIcons.length ? `<div class="gal-card-brands">${brandIcons.map((br) => `<span class="gal-card-brand-dot" title="${esc(br.name)}"><img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" loading="lazy" /></span>`).join("")}</div>` : ""}
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title" title="${esc(w.window_name)}">${esc(w.window_name)}</strong></div>
                <div class="gal-sub" title="${esc(accSummary)}">${esc(accSummary)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub mono">${esc(w.ads_user_id || "-")}</span>
                ${renderRowActions(`<button type="button" class="btn btn-primary btn-xs" data-open-adspower-win="${esc(w.id)}">🚀 启动</button>`, [`<button type="button" data-edit-table="adspower_profiles" data-edit-id="${esc(w.id)}">✏️ 编辑窗口</button>`])}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 7. 号卡话费（一主4副 · 只充主号话费池卡片） ====================
  function renderSimsGallery(rows) {
    const { esc, fenToYuan, maskStr, simCategoryBadge, renderRowActions } = B();
    return `
      <div class="gal-grid">
        ${rows.map((s) => {
          const isMaster = s.card_category === "company_master";
          const isSub = !s.needs_direct_recharge;
          const isAlert = s.is_low_balance || s.is_contract_expiring;
          const bal = s.billing_mode === "shared_master" ? s.effective_balance_fen : s.balance_fen;
          const logoInfo = carrierLogoInfo(s.carrier);
          const groupRent = s.group_monthly_rent_fen || s.monthly_rent_fen || 0;
          let topBadge = simCategoryBadge(s.card_category);
          let balLine = "";
          let subLine = "";
          let planFoot = "";
          let primaryAction = "";

          if (isMaster) {
            const subN = s.sub_count || 0;
            topBadge = `<span class="badge badge-blue">主卡 · 带 ${subN}/4 副</span>`;
            balLine = `主号池 <strong class="mono" style="color:${s.is_low_balance ? "#dc2626" : "#059669"};">${fenToYuan(bal)}</strong> · 合计月租 ${fenToYuan(groupRent)}`;
            const tails = (s.sub_sims || []).map((x) => String(x.phone_number || "").slice(-4)).filter(Boolean);
            subLine = tails.length
              ? `只需充此主号 · 副卡尾号 ${tails.join(" / ")} · ${esc(s.device_slot_label)}`
              : `只充此主号即可共享话费 · ${esc(s.device_slot_label)}`;
            planFoot = `保管:${esc(s.custodian_staff || "-")} · 主号统付`;
            primaryAction = `<button type="button" class="btn ${s.is_low_balance ? "btn-red" : "btn-primary"} btn-xs" data-detail-sim="${esc(s.id)}">${s.is_low_balance ? "⚡ 充主号" : "充主号 / 详情"}</button>`;
          } else if (isSub) {
            const mTail = s.recharge_target_phone ? maskStr(s.recharge_target_phone, "phone") : "所属主号";
            topBadge = `<span class="badge badge-gray">副卡 · 免单独充</span>`;
            balLine = `随主号 ${esc(mTail)} <strong class="mono" style="color:${s.master_is_low_balance ? "#d97706" : "#059669"};">(${fenToYuan(bal)})</strong>`;
            subLine = `月租 ${fenToYuan(s.monthly_rent_fen)} 从主号自动扣 · ${esc(s.device_slot_label)}`;
            planFoot = `保管:${esc(s.custodian_staff || "-")} · 免充值`;
            primaryAction = `<button type="button" class="btn ${s.master_is_low_balance ? "btn-amber" : "btn-outline"} btn-xs" data-detail-sim="${esc(s.recharge_target_sim_id)}">去充主号</button>`;
          } else {
            balLine = `余额 <strong class="mono" style="color:${s.is_low_balance ? "#dc2626" : "#059669"};">${fenToYuan(bal)}</strong> · ${s.is_external ? `剩 ${s.contract_days_left} 天` : "独立充值"}`;
            subLine = `${esc(s.device_slot_label)} · 保管:${esc(s.custodian_staff || "-")} · 月租 ${fenToYuan(s.monthly_rent_fen)}`;
            planFoot = esc(s.plan_name || "-");
            primaryAction = `<button type="button" class="btn btn-outline btn-xs" data-detail-sim="${esc(s.id)}">详情</button>`;
          }

          return `
            <article class="gal-card ${isAlert ? "is-alert" : ""}">
              <div class="gal-cover gal-cover-brand ${logoInfo.cls} gal-cover-click" data-detail-sim="${esc(s.id)}">
                <div class="gal-brand-top">
                  <img src="${esc(logoInfo.logo)}" alt="${esc(logoInfo.name)}" class="gal-brand-logo" loading="lazy" />
                  ${topBadge}
                </div>
                <div class="gal-brand-center">
                  <div class="gal-brand-amt mono" style="font-size:18px;">${maskStr(s.phone_number, "phone")}</div>
                  <div class="gal-brand-meta">${balLine}</div>
                </div>
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title">实名: ${esc(s.real_name_holder)}</strong></div>
                <div class="gal-sub" title="${esc(subLine)}">${esc(subLine)}</div>
              </div>
              <div class="gal-foot">
                <span class="cell-sub mono">${planFoot}</span>
                ${renderRowActions(primaryAction, [
                  isSub ? `<button type="button" data-detail-sim="${esc(s.id)}">🔍 查看副卡详情</button>` : "",
                  `<button type="button" data-edit-table="sim_cards" data-edit-id="${esc(s.id)}">✏️ 编辑号卡</button>`,
                ])}
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  // ==================== 8. 密码专窗（Google Authenticator 视觉识别 + 关联店铺主营封面） ====================
  function renderVaultGallery(rows) {
    const { esc, isVaultUnlocked, renderVaultSecretRowActions, state } = B();
    const unlocked = isVaultUnlocked();
    const bgVault = assetUrl("/assets/gallery/bg_vault.webp");
    const gAuthLogo = assetUrl("/assets/brands/google_authenticator.webp");
    return `
      <div class="gal-grid">
        ${rows.map((v) => {
          const sec = unlocked ? state.revealedSecrets[v.id] : null;
          const vis = v.platform_account_id ? resolveStoreVisual({ platform_account_id: v.platform_account_id }) : null;
          const coverUrl = vis ? vis.coverUrl : bgVault;
          const brandIcons = (vis ? vis.brands : []).slice(0, 4);
          return `
            <article class="gal-card">
              <div class="gal-cover">
                <img src="${esc(coverUrl)}" alt="${esc(v.title)}" class="gal-cover-img" loading="lazy" />
                <div class="gal-cover-scrim heavy"></div>
                <div class="gal-cover-top">
                  <span class="gal-pill dark gauth-badge"><img src="${esc(gAuthLogo)}" alt="Google Authenticator" class="gauth-icon-xs" /><span>${sec ? "已解密" : "Google 验证"}</span></span>
                  ${v.adspower_sync_status === "synced" ? `<span class="badge badge-green">已同步专窗</span>` : `<span class="badge badge-gray">未同步</span>`}
                </div>
                <div class="gal-wallet-center">
                  <div class="gal-wallet-label mono">${esc(v.login_account)}</div>
                  <div class="gal-vault-pass mono">${sec ? `<code>${esc(sec.login_password || "-")}</code>` : "••••••••••••"}</div>
                </div>
                ${brandIcons.length ? `<div class="gal-cover-bottom" style="justify-content:flex-end;"><div class="gal-card-brands">${brandIcons.map((br) => `<span class="gal-card-brand-dot" title="${esc(br.name)}"><img src="${esc(assetUrl(br.logo))}" alt="${esc(br.name)}" loading="lazy" /></span>`).join("")}</div></div>` : ""}
              </div>
              <div class="gal-body">
                <div class="gal-title-row"><strong class="gal-title" title="${esc(v.title)}">${esc(v.title)}</strong></div>
                <div class="gal-sub mono">${esc(v.assigned_staff ? `授权:${v.assigned_staff}` : "仅老板可见")} · 轮换 ${esc(v.password_rotated_at)}</div>
              </div>
              <div class="gal-foot">
                <button type="button" class="btn btn-ghost btn-xs" data-copy-raw="${esc(v.login_account)}">复制账号</button>
                <div>${renderVaultSecretRowActions(v)}</div>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }

  window.LedgerGallery = {
    assetUrl,
    SUBCAT_VISUAL_MAP,
    BRAND_CATALOG,
    BRAND_BY_ID,
    detectStoreBrands,
    resolveStoreVisual,
    renderProxyBoundStoresChips,
    hostMiniThumb,
    hostMiniSvg: hostMiniThumb,
    renderCategoryShowcase,
    renderBrandLogoWall,
    renderPlatformGallery,
    renderDevicesGallery,
    renderAlipayGallery,
    renderFinanceSlotGallery,
    renderEntitiesGallery,
    renderTaxGallery,
    renderAnnualGallery,
    renderClientsGallery,
    renderProxiesGallery,
    renderAdsWindowsGallery,
    renderSimsGallery,
    renderVaultGallery,
  };
})();
