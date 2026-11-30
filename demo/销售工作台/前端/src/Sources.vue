<template>
  <div class="page sc" @click="toolsOpen = false">
    <!-- 顶部单行聚焦页头 -->
    <header class="sc-head">
      <div class="sc-title">
        <h1>来源大台账<Q k="sel-src" /></h1>
        <span class="sc-count">{{ domains.length }} 板块 · {{ categories.length }} 大类 · {{ totalSubcategories }} 子类 · {{ totalVerticalSites }} 垂类站 · {{ sites.length }} 宏观站</span>
      </div>

      <div class="sc-controls" @click.stop>
        <label class="sc-search" v-if="tab === 'vertical' || tab === 'sites'">
          <Icon name="search" />
          <input
            v-if="tab === 'vertical'"
            v-model="vqs"
            placeholder="搜100大类、子类、佳明、二奢、销量榜..."
            aria-label="搜索垂类与大类"
          />
          <input
            v-else
            v-model="qs"
            placeholder="搜宏观100站（BookOff、爱回收...）"
            aria-label="搜索宏观站"
          />
        </label>

        <!-- Tab 1 视图切换：粗视角 12 板块 / 细视角 100 大类 / 全部 118 站 / 总表 -->
        <div v-if="tab === 'vertical'" class="sc-seg" role="group" aria-label="垂类浏览视角">
          <button :class="{ on: vLevel === 'coarse' && !activeCatId && !hasVerticalFilter }" @click="setVLevel('coarse')">
            粗视角 ({{ domains.length }}板块)
          </button>
          <button :class="{ on: vLevel === 'fine' || Boolean(activeCatId) }" @click="setVLevel('fine')">
            细视角 ({{ categories.length }}大类)
          </button>
          <button :class="{ on: vLevel === 'sites' && !activeCatId }" @click="setVLevel('sites')">
            全部大站 ({{ totalVerticalSites }})
          </button>
          <button :class="{ on: vLevel === 'table' }" @click="setVLevel('table')">表格</button>
        </div>

        <!-- Tab 2 宏观 100 站视图切换：粗视角 6 大源站群 / 全部 100 站 Gallery / 表格 -->
        <div v-else-if="tab === 'sites'" class="sc-seg" role="group" aria-label="宏观站浏览视角">
          <button :class="{ on: mView === 'groups' && !hasMacroFilter }" @click="goMacroGroups">
            6 大源站群
          </button>
          <button :class="{ on: mView === 'gallery' || (mView === 'groups' && hasMacroFilter) }" @click="mView = 'gallery'">
            全部 {{ sites.length }} 站
          </button>
          <button :class="{ on: mView === 'table' }" @click="mView = 'table'">表格</button>
        </div>

        <div class="sc-menu-wrap">
          <button
            class="sc-more-btn"
            :class="{ on: toolsOpen }"
            @click="toolsOpen = !toolsOpen"
            aria-label="台账工具"
          >
            ⋯ 工具
          </button>
          <div v-if="toolsOpen" class="sc-popover">
            <button @click="openAddModal(); toolsOpen = false">+ 登记新大站</button>
            <button @click="showCaliber = !showCaliber; toolsOpen = false">
              {{ showCaliber ? '收起三层来源分工' : '查看三层来源分工' }}
            </button>
            <button @click="goSpecBase">规格与兜底基准台 ›</button>
            <button @click="goBookoff">BOOKOFF 全量库 611 万条 ›</button>
          </div>
        </div>
      </div>
    </header>

    <!-- 三层来源分工（默认折叠） -->
    <section v-if="showCaliber" class="dual-caliber three-col">
      <div class="dc-box macro">
        <span class="tag amb">第 1 层 · 宏观 100 综合站（6 大源站群）</span>
        <b>管大类广度：BookOff / 爱回收 / 闲鱼43榜 / HardOff</b>
        <p>先把几十万品类骨架抓全，按「国内二手 / 日本大纲 / 欧美3C / 全球二奢 / 虚拟票券 / 电商目录」6 群分类。</p>
      </div>
      <div class="dc-box vert">
        <span class="tag acc">第 2 层 · 12 板块 × {{ categories.length }} 大类 × {{ totalSubcategories }} 子类</span>
        <b>粗视角看全盘，细视角按大类精确抓具体型号与销量榜</b>
        <p>每一个大类都拆到具体子类并直连对应全量大站与细分销量榜（支持一键按大类+子类生成采集 Prompt）。</p>
      </div>
      <div class="dc-box cn">
        <span class="tag grn">第 3 层 · 国产 / 国行与备案补漏站</span>
        <b>补齐海外站抓不到的国产品牌、俗称与编码</b>
        <p>中关村 ZOL / 太平洋 / 京东 / 得物 / 腕表之家补国产款，国家 3C / SRRC / TENAA / OpenWrt 对照内部代号。</p>
      </div>
    </section>

    <!-- 一级页签 -->
    <div class="tabs-bar">
      <div class="tabs">
        <button v-for="t in TABS" :key="t.k" :class="{ on: tab === t.k }" @click="tab = t.k">
          {{ t.t }}<em v-if="t.n !== ''">{{ t.n }}</em>
        </button>
      </div>
    </div>

    <!-- ==================== TAB 1: 垂类 12 板块 × 100 大类 × 1,000 子类 × 118 大站 ==================== -->
    <section v-if="tab === 'vertical'" class="vg-wrap">
      <!-- 1A. 粗视角 (12 板块封面 Gallery) -->
      <template v-if="vLevel === 'coarse' && !activeCatId && !hasVerticalFilter">
        <div class="vg-cat-toolbar">
          <span class="muted sm">粗视角总览：12 个行业板块下共细拆 <b>{{ categories.length }} 大类</b>、<b>{{ totalSubcategories }} 精细子类</b>，点击板块下钻查看全部大类，或直接切右上角「细视角 ({{ categories.length }}大类)」。</span>
          <div class="vg-right">
            <button class="btn sm" @click="setVLevel('fine')">直接看全部 {{ categories.length }} 大类 ›</button>
            <button class="btn pri sm" @click="openPrompt(tracks[0])">生成抓取 Prompt</button>
          </div>
        </div>

        <div class="vt-cat-grid">
          <article
            v-for="d in domains"
            :key="d.id"
            class="vt-cat-card vt-dom-card"
            role="button"
            tabindex="0"
            @click="enterDomain(d.id)"
            @keydown.enter="enterDomain(d.id)"
          >
            <div class="vt-cat-cover">
              <img :src="d.cover" :alt="d.name" class="vt-cat-img" />
              <div class="vt-cat-scrim"></div>
              <span class="vt-cat-cnt">{{ d.categoryCount }} 大类 · {{ d.subcategoryCount }} 子类</span>
              <div class="vt-cat-logos">
                <div v-for="s in domainPreviewLogos(d.id)" :key="s.id" class="vt-mini-logo" :title="s.name">
                  <img v-if="hasLogo(s.id)" :src="logoSrc(s.id)" :alt="s.name" @error="markBroken(s.id)" />
                  <span v-else>{{ monogram(s.name, s.url) }}</span>
                </div>
              </div>
            </div>

            <div class="vt-cat-body">
              <h4 :title="d.name">{{ d.name }}</h4>
              <p class="vt-cat-scale" :title="domainPreviewText(d.id)">{{ domainPreviewText(d.id) }}</p>
              <div class="vt-cat-foot">
                <span class="muted sm">{{ d.summary }}</span>
                <span class="vg-more">看 {{ d.categoryCount }} 大类 ›</span>
              </div>
            </div>
          </article>
        </div>
      </template>

      <!-- 1B. 点击单个大类进入：该大类的精细子类 + 专属 Prompt + 绑定主站/补漏站 Gallery -->
      <template v-else-if="activeCat && vLevel !== 'table'">
        <div class="vg-bar">
          <div class="vg-tracks">
            <button class="vg-back-btn" @click="activeCatId = ''; vLevel = 'coarse'">‹ 12 板块</button>
            <button class="vg-back-btn" @click="activeCatId = ''; vLevel = 'fine'">‹ {{ activeCatDomainName }}</button>
            <button
              v-for="c in siblingCategories"
              :key="c.id"
              :class="{ on: activeCatId === c.id }"
              @click="activeCatId = c.id"
            >
              <span>#{{ c.code }} {{ c.name }}</span>
            </button>
          </div>
        </div>

        <div class="vg-track-banner">
          <div class="vg-tb-left">
            <img :src="activeCatCover" :alt="activeCat.name" class="vg-tb-img" />
            <div style="display:grid;gap:6px;min-width:0">
              <div>
                <b>#{{ activeCat.code }} {{ activeCat.name }}</b>
                <span class="muted sm"> · {{ activeCat.subcategories.length }} 个精细子类（点击任一子类生成专属 Prompt） · 规模：{{ activeCat.scale }}</span>
              </div>
              <div class="vt-sub-row">
                <button
                  v-for="(sub, si) in activeCat.subcategories"
                  :key="sub"
                  type="button"
                  class="vt-sub-chip"
                  @click="openSubPrompt(activeCat, sub)"
                  :title="`点击按「${sub}」生成抓取 Prompt`"
                >
                  {{ si + 1 }}. {{ sub }}
                </button>
              </div>
            </div>
          </div>
          <button class="btn pri sm" @click="openCatPrompt(activeCat)">生成本大类抓取 Prompt</button>
        </div>

        <section v-if="activeCatSites.primary.length" class="vg-sec">
          <h3 class="vg-sec-hd">
            {{ isRankTrack(activeCat.trackId) ? '1. 平台细分类目销量直达榜' : '1. 主爬全量型号大站' }}
            <small>{{ activeCatSites.primary.length }} 站</small>
          </h3>
          <div class="vg-grid">
            <article
              v-for="s in activeCatSites.primary"
              :key="s.id"
              class="vg-card"
              role="button"
              tabindex="0"
              @click="openSiteDrawer(s)"
              @keydown.enter="openSiteDrawer(s)"
            >
              <div class="vg-cover">
                <span class="vg-corner tl">{{ s.trackShort }}</span>
                <span class="vg-corner tr" :class="Vdot[s.status]">
                  <i class="dot" v-if="s.status === '已接通' || s.status === '需适配'"></i>{{ s.status }}
                </span>
                <div class="vg-center">
                  <div class="vg-logo-box">
                    <img v-if="hasLogo(s.id)" :src="logoSrc(s.id)" :alt="s.name" @error="markBroken(s.id)" />
                    <span v-else class="vg-mono">{{ monogram(s.name, s.url) }}</span>
                  </div>
                  <span class="vg-host">{{ shortHost(s.url) }}</span>
                </div>
              </div>
              <div class="vg-body">
                <h4 :title="s.name">{{ s.name }}</h4>
                <p class="vg-scope">{{ s.scope }}</p>
                <div class="vg-foot">
                  <span>{{ DIM_LABEL[s.dim] || s.roleLabel }}</span>
                  <span class="vg-more">详情 ›</span>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section v-if="activeCatSites.cn.length" class="vg-sec">
          <h3 class="vg-sec-hd">
            {{ isRankTrack(activeCat.trackId) ? '2. 细分爆款与趋势榜单补充' : '2. 国产 / 国行与备案补漏站' }}
            <small>{{ activeCatSites.cn.length }} 站</small>
          </h3>
          <div class="vg-grid">
            <article
              v-for="s in activeCatSites.cn"
              :key="s.id"
              class="vg-card"
              role="button"
              tabindex="0"
              @click="openSiteDrawer(s)"
              @keydown.enter="openSiteDrawer(s)"
            >
              <div class="vg-cover cn">
                <span class="vg-corner tl">{{ s.trackShort }}</span>
                <span class="vg-corner tr" :class="Vdot[s.status]">
                  <i class="dot" v-if="s.status === '已接通' || s.status === '需适配'"></i>{{ s.status }}
                </span>
                <span class="vg-corner bl">{{ isRankTrack(s.trackId) ? '细分榜单' : '国产补漏' }}</span>
                <div class="vg-center">
                  <div class="vg-logo-box">
                    <img v-if="hasLogo(s.id)" :src="logoSrc(s.id)" :alt="s.name" @error="markBroken(s.id)" />
                    <span v-else class="vg-mono">{{ monogram(s.name, s.url) }}</span>
                  </div>
                  <span class="vg-host">{{ shortHost(s.url) }}</span>
                </div>
              </div>
              <div class="vg-body">
                <h4 :title="s.name">{{ s.name }}</h4>
                <p class="vg-scope">{{ s.scope }}</p>
                <div class="vg-foot">
                  <span>{{ DIM_LABEL[s.dim] || s.roleLabel }}</span>
                  <span class="vg-more">详情 ›</span>
                </div>
              </div>
            </article>
          </div>
        </section>
      </template>

      <!-- 1C. 细视角：100 大类 Gallery 卡片墙 -->
      <template v-else-if="vLevel === 'fine' || (vLevel === 'coarse' && vqs.trim() && dim === 'all')">
        <div class="vg-bar">
          <div class="vg-tracks">
            <button class="vg-back-btn" @click="setVLevel('coarse')">‹ 12 板块</button>
            <button :class="{ on: domainId === 'all' }" @click="domainId = 'all'">
              全部大类 <span>{{ categories.length }}</span>
            </button>
            <button
              v-for="d in domains"
              :key="d.id"
              :class="{ on: domainId === d.id }"
              @click="domainId = d.id"
            >
              <img :src="d.cover" :alt="d.name" class="vg-t-thumb" />
              <span>{{ shortDomainName(d) }}</span>
            </button>
          </div>
          <div class="vg-right">
            <span class="muted sm">共 {{ shownCategories.length }} 大类</span>
            <button class="btn pri sm" @click="openPrompt(tracks[0])">生成抓取 Prompt</button>
          </div>
        </div>

        <div class="vt-cat-grid">
          <article
            v-for="c in shownCategories"
            :key="c.id"
            class="vt-cat-card vt-fine-card"
            role="button"
            tabindex="0"
            @click="activeCatId = c.id"
            @keydown.enter="activeCatId = c.id"
          >
            <div class="vt-cat-cover">
              <img :src="catCover(c)" :alt="c.name" class="vt-cat-img" />
              <div class="vt-cat-scrim"></div>
              <span class="vt-cat-cnt">#{{ c.code }} · {{ c.subcategories.length }} 子类</span>
              <span class="vt-cat-dom-tag">{{ domainShort(c.domainId) }}</span>
              <div class="vt-cat-logos">
                <div v-for="s in catPreviewLogos(c)" :key="s.id" class="vt-mini-logo" :title="s.name">
                  <img v-if="hasLogo(s.id)" :src="logoSrc(s.id)" :alt="s.name" @error="markBroken(s.id)" />
                  <span v-else>{{ monogram(s.name, s.url) }}</span>
                </div>
              </div>
            </div>

            <div class="vt-cat-body">
              <h4 :title="c.name">{{ c.name }}</h4>
              <p class="vt-fine-subs" :title="c.subcategories.join(' · ')">{{ c.subcategories.slice(0, 4).join(' / ') }} 等 {{ c.subcategories.length }} 子类</p>
              <div class="vt-cat-foot">
                <span>{{ c.scale }} · {{ c.siteIds.length }} 站</span>
                <span class="vg-more">进大类 ›</span>
              </div>
            </div>
          </article>
        </div>

        <div v-if="!shownCategories.length" class="card vg-empty">
          没有匹配到对应大类或子类，试试搜索「显示器」「佳明」「二奢」「刷机」等关键词。
        </div>
      </template>

      <!-- 1D. 全部 118 垂类大站视图 -->
      <template v-else-if="vLevel === 'sites' || (vLevel === 'coarse' && dim !== 'all')">
        <div class="vg-bar">
          <div class="vg-tracks">
            <button class="vg-back-btn" @click="setVLevel('coarse')">‹ 12 板块</button>
            <button :class="{ on: trackId === 'all' }" @click="trackId = 'all'">
              全部 <span>{{ totalVerticalSites }}</span>
            </button>
            <button
              v-for="tr in tracks"
              :key="tr.id"
              :class="{ on: trackId === tr.id }"
              @click="trackId = tr.id"
            >
              <img :src="trackThumb(tr.id)" :alt="shortTrackName(tr)" class="vg-t-thumb" />
              <span>{{ shortTrackName(tr) }}</span>
            </button>
          </div>

          <div class="vg-right">
            <select v-model="dim" class="vg-dim-select" aria-label="按来源维度筛选">
              <option v-for="d in DIMS" :key="d.k" :value="d.k">
                {{ d.t }} ({{ dimCount(d.k) }})
              </option>
            </select>
            <button class="btn pri sm" @click="openPrompt(selectedTrack || tracks[0])">生成抓取 Prompt</button>
          </div>
        </div>

        <div class="vg-grid">
          <article
            v-for="s in flatShownSites"
            :key="s.id"
            class="vg-card"
            role="button"
            tabindex="0"
            @click="openSiteDrawer(s)"
            @keydown.enter="openSiteDrawer(s)"
          >
            <div class="vg-cover" :class="{ cn: s.bucket === 'cnFallbackSites' }">
              <span class="vg-corner tl">{{ s.trackShort }}</span>
              <span class="vg-corner tr" :class="Vdot[s.status]">
                <i class="dot" v-if="s.status === '已接通' || s.status === '需适配'"></i>{{ s.status }}
              </span>
              <span v-if="s.bucket === 'cnFallbackSites'" class="vg-corner bl">{{ isRankTrack(s.trackId) ? '细分榜单' : '国产补漏' }}</span>

              <div class="vg-center">
                <div class="vg-logo-box">
                  <img v-if="hasLogo(s.id)" :src="logoSrc(s.id)" :alt="s.name" @error="markBroken(s.id)" />
                  <span v-else class="vg-mono">{{ monogram(s.name, s.url) }}</span>
                </div>
                <span class="vg-host">{{ shortHost(s.url) }}</span>
              </div>
            </div>

            <div class="vg-body">
              <h4 :title="s.name">{{ s.name }}</h4>
              <p class="vg-scope">{{ s.scope }}</p>
              <div class="vg-foot">
                <span>{{ DIM_LABEL[s.dim] || s.roleLabel }}</span>
                <span class="vg-more">详情 ›</span>
              </div>
            </div>
          </article>
        </div>
      </template>

      <!-- 1E. 紧凑总表视图（可切 100 大类表 / 1,000 子类全量表 / 118 大站表） -->
      <div v-else class="vt-tbl-wrap">
        <div class="flt" style="margin-bottom:8px">
          <button :class="{ on: tblKind === 'cats' }" @click="tblKind = 'cats'">100 大类总表 ({{ shownCategories.length }})</button>
          <button :class="{ on: tblKind === 'subs' }" @click="tblKind = 'subs'">1,000 精细子类全量表 ({{ flatShownSubcategories.length }})</button>
          <button :class="{ on: tblKind === 'sites' }" @click="tblKind = 'sites'">118 垂类大站总表 ({{ flatShownSites.length }})</button>
        </div>
        <table v-if="tblKind === 'cats'" class="tbl vt-all-tbl">
          <thead>
            <tr>
              <th>编号</th>
              <th>所属板块</th>
              <th>大类名称</th>
              <th>精细子类（点击进大站）</th>
              <th>规模估算</th>
              <th>绑定站点</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in shownCategories" :key="c.id" class="vt-tr-click" @click="activeCatId = c.id">
              <td><b>#{{ c.code }}</b></td>
              <td>{{ domainShort(c.domainId) }}</td>
              <td><span class="vt-link">{{ c.name }}</span></td>
              <td class="nt">{{ c.subcategories.join(' · ') }}</td>
              <td>{{ c.scale }}</td>
              <td>{{ c.siteIds.length }} 站</td>
            </tr>
          </tbody>
        </table>
        <table v-else-if="tblKind === 'subs'" class="tbl vt-all-tbl vt-subs-tbl">
          <thead>
            <tr>
              <th>子类编号</th>
              <th>所属板块</th>
              <th>所属大类</th>
              <th>精细子类名称</th>
              <th>直连大站数</th>
              <th>快捷操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in flatShownSubcategories" :key="row.key" class="vt-tr-click" @click="activeCatId = row.catId">
              <td><b>#{{ row.code }}</b></td>
              <td>{{ row.domainName }}</td>
              <td><span class="vt-link">#{{ row.catCode }} {{ row.catName }}</span></td>
              <td><b>{{ row.subName }}</b></td>
              <td>{{ row.siteCount }} 站</td>
              <td @click.stop>
                <button class="btn sm" @click="openSubPrompt(row.cat, row.subName)">生成抓取 Prompt</button>
              </td>
            </tr>
          </tbody>
        </table>
        <table v-else class="tbl vt-all-tbl">
          <thead>
            <tr>
              <th>#</th>
              <th>赛道</th>
              <th>站点名称与网址</th>
              <th>采集位置</th>
              <th>所属维度</th>
              <th>覆盖规模与核心可抓参数</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in flatShownSites" :key="row.id" class="vt-tr-click" @click="openSiteDrawer(row)">
              <td>{{ idx + 1 }}</td>
              <td><b>{{ row.trackShort }}</b></td>
              <td>
                <span class="vt-link">{{ row.name }}</span>
                <small>{{ shortHost(row.url) }}</small>
              </td>
              <td><span class="tag">{{ row.bucketLabel }}</span></td>
              <td><span class="tag">{{ DIM_LABEL[row.dim] || row.roleLabel }}</span></td>
              <td class="nt">
                <div><b>{{ row.scope }}</b></div>
                <small>{{ (row.fields || []).join(' · ') }}</small>
              </td>
              <td><span class="tag" :class="VSTC[row.status]">{{ row.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ==================== TAB 2: 宏观 100 站（粗视角 6 源站群 + 100 站统一视觉 Gallery + 右侧抽屉） ==================== -->
    <section v-else-if="tab === 'sites'" class="vg-wrap">
      <!-- 2A. 粗视角：6 大源站群封面墙 -->
      <template v-if="mView === 'groups' && !hasMacroFilter">
        <div class="vg-cat-toolbar">
          <span class="muted sm">把 {{ sites.length }} 个宏观综合站按业务与区域聚合成 6 大源站群，用来防漏赛道大方向；点击源站群进入对应 Gallery。</span>
          <button class="btn sm" @click="mView = 'gallery'">看全部 {{ sites.length }} 站 Gallery ›</button>
        </div>

        <div class="vt-cat-grid">
          <article
            v-for="g in macroGroupsStats"
            :key="g.id"
            class="vt-cat-card vt-macro-card"
            role="button"
            tabindex="0"
            @click="enterMacroGroup(g.id)"
            @keydown.enter="enterMacroGroup(g.id)"
          >
            <div class="vt-cat-cover">
              <img :src="g.cover" :alt="g.name" class="vt-cat-img" />
              <div class="vt-cat-scrim"></div>
              <span class="vt-cat-cnt">{{ g.count }} 站 · 样本 {{ g.okCount }}</span>
              <div class="vt-cat-logos">
                <div v-for="s in g.sampleSites" :key="s.id" class="vt-mini-logo" :title="s.site">
                  <img v-if="im(s.id)" :src="'/img/sources/' + im(s.id).file" :alt="s.site" />
                  <span v-else>{{ monogram(s.site, s.url) }}</span>
                </div>
              </div>
            </div>

            <div class="vt-cat-body">
              <h4>{{ g.name }}</h4>
              <p class="vt-cat-scale">{{ g.previewNames }}</p>
              <div class="vt-cat-foot">
                <span class="muted sm">{{ g.desc }}</span>
                <span class="vg-more">进入 {{ g.count }} 站 ›</span>
              </div>
            </div>
          </article>
        </div>
      </template>

      <!-- 2B. 细视角：全部 100 站统一视觉 Gallery（支持 6 群/业务/地区/状态筛选） -->
      <template v-else-if="mView === 'gallery' || (mView === 'groups' && hasMacroFilter)">
        <div class="vg-bar">
          <div class="vg-tracks">
            <button class="vg-back-btn" @click="goMacroGroups">‹ 6 大源站群</button>
            <button :class="{ on: macroGroupId === 'all' && biz === 'all' }" @click="macroGroupId = 'all'; biz = 'all'">
              全部 {{ sites.length }}
            </button>
            <button v-for="g in macroGroupsStats" :key="g.id" :class="{ on: macroGroupId === g.id }" @click="enterMacroGroup(g.id)">
              <img :src="g.cover" :alt="g.name" class="vg-t-thumb" />
              <span>{{ g.short }} ({{ g.count }})</span>
            </button>
          </div>

          <div class="vg-right">
            <select v-model="langFilter" class="vg-dim-select macro-lang-select" aria-label="按地区语言筛选">
              <option value="all">全部语种 ({{ sites.length }})</option>
              <option value="zh">中文站 ({{ langCnt('zh') }})</option>
              <option value="en">英文站 ({{ langCnt('en') }})</option>
              <option value="ja">日本日文 ({{ langCnt('ja') }})</option>
              <option value="eu">欧洲小语种 ({{ langCnt('eu') }})</option>
            </select>
            <select v-model="stFilter" class="vg-dim-select" aria-label="按采集状态筛选">
              <option value="all">全部状态</option>
              <option value="样本">样本 ({{ cnt('样本') }})</option>
              <option value="部分目录">部分目录 ({{ cnt('部分目录') }})</option>
              <option value="待适配">待适配 ({{ cnt('待适配') }})</option>
              <option value="受阻">受阻 ({{ cnt('受阻') }})</option>
            </select>
          </div>
        </div>

        <div class="vg-grid">
          <article
            v-for="s in shownSites"
            :key="s.id"
            class="vg-card"
            role="button"
            tabindex="0"
            @click="openMacroDrawer(s)"
            @keydown.enter="openMacroDrawer(s)"
          >
            <div class="vg-cover" :class="{ cn: s.lang === 'zh' }">
              <span class="vg-corner tl">{{ BIZN[s.biz] }} · {{ LANGN[s.lang] || s.lang }}</span>
              <span class="vg-corner tr" :class="Mdot[s.st]">
                <i class="dot"></i>{{ s.st }}
              </span>
              <span class="vg-corner bl">{{ s.n > 0 ? `${s.n} 条样本` : '待补采' }}</span>

              <div class="vg-center">
                <div class="vg-logo-box">
                  <img v-if="im(s.id)" :src="'/img/sources/' + im(s.id).file" :alt="s.site" />
                  <span v-else class="vg-mono">{{ monogram(s.site, s.url) }}</span>
                </div>
                <span class="vg-host">{{ shortHost(s.url) }}</span>
              </div>
            </div>

            <div class="vg-body">
              <h4 :title="s.site">{{ s.site }}</h4>
              <p class="vg-scope">{{ s.note || `${BIZN[s.biz]}综合数据源` }}</p>
              <div class="vg-foot">
                <span>带图 {{ s.img }} · 带价 {{ s.pr }}</span>
                <span class="vg-more">详情 ›</span>
              </div>
            </div>
          </article>
        </div>

        <div v-if="!shownSites.length" class="card vg-empty">
          没有匹配到宏观站点，试试放宽语种或状态筛选。
        </div>
      </template>

      <!-- 2C. 宏观 100 站紧凑表格视图 -->
      <template v-else>
        <div class="named card"><b>你点名的大平台</b>
          <div v-for="n in named" :key="n.t" class="nm"><span class="tag" :class="n.cls">{{ n.st }}</span><b>{{ n.t }}</b><span class="muted">{{ n.note }}</span></div>
        </div>
        <table class="tbl"><thead><tr><th>站点</th><th>业务</th><th>语言</th><th>状态</th><th>记录</th><th>带价</th><th>带图</th><th>说明 / 缺口</th></tr></thead>
          <tbody><tr v-for="s in shownSites" :key="s.id" class="vt-tr-click" @click="openMacroDrawer(s)"><td><b>{{ s.site }}</b><small>{{ s.id }}</small></td><td>{{ BIZN[s.biz] }}</td><td>{{ LANGN[s.lang] || s.lang }}</td><td><span class="tag" :class="STC[s.st]">{{ s.st }}</span></td><td>{{ s.n }}</td><td>{{ s.pr }}</td><td>{{ s.img }}</td><td class="nt">{{ s.note }}</td></tr></tbody></table>
      </template>
    </section>

    <!-- ==================== TAB 3: 细分销量榜 Gallery ==================== -->
    <section v-else-if="tab === 'rank'" class="vg-wrap">
      <div class="flt">
        <button v-for="rc in RANK_CATS" :key="rc.k" :class="{ on: rankCat === rc.k }" @click="rankCat = rc.k">
          {{ rc.t }} ({{ rankCatCount(rc.k) }})
        </button>
        <span class="muted sm" style="margin-left:auto">外部销量榜仅作选品/定价参考，内容未经过审查；遇验证码立即停手。</span>
      </div>

      <div class="vg-grid">
        <article v-for="r in shownRanks" :key="r.id" class="vg-card rg-card">
          <div class="vg-cover" :class="{ cn: r.cat === 'virtual' || r.cat === 'service' }">
            <span class="vg-corner tl">{{ r.badge }}</span>
            <span class="vg-corner tr" :class="Vdot[r.st] || 'neu'">
              <i class="dot" v-if="r.st === '已接通' || r.st === '需适配'"></i>{{ r.st }}
            </span>

            <div class="vg-center">
              <div class="vg-logo-box">
                <img v-if="rankLogoSrc(r)" :src="rankLogoSrc(r)" :alt="r.t" />
                <span v-else class="vg-mono">{{ monogram(r.t, r.url) }}</span>
              </div>
              <span class="vg-host">{{ shortHost(r.url) }}</span>
            </div>
          </div>

          <div class="vg-body">
            <h4 :title="r.t">{{ r.t }}</h4>
            <p class="vg-scope">{{ r.d }}</p>
            <div class="vg-foot">
              <span class="muted sm">{{ r.k }}</span>
              <a v-if="r.url" :href="r.url" target="_blank" rel="noopener noreferrer" class="vg-more" @click.stop>直达榜单 ↗</a>
              <span v-else class="muted sm">Drive 内部档案</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- ==================== TAB 4: 评论区 ==================== -->
    <section v-else-if="tab === 'rev'">
      <p class="muted">评论区买家图是<b>长期抓</b>的来源（给「图库」补各号不雷同的图）。目前代码还没有实现。</p>
      <table class="tbl"><thead><tr><th>平台</th><th>官方 / 第三方 / 开源取法</th><th>状态</th><th>缺口</th></tr></thead><tbody><tr v-for="r in reviews" :key="r.p"><td><img v-if="r.img && im(r.img)" class="lg2" :src="'/img/sources/' + im(r.img).file" alt="" /><b>{{ r.p }}</b></td><td class="nt">{{ r.how }}</td><td><span class="tag red">没实现</span></td><td class="nt">{{ r.gap }}</td></tr></tbody></table>
    </section>

    <!-- ==================== TAB 5: 卖家库 ==================== -->
    <section v-else-if="tab === 'seller'">
      <p class="muted">闲鱼 43 个类目榜（约 3 万条，去重后一万多卖家）→ 唯一卖家 → 主页采集 → 细分类 → 和型号库双向匹配。</p>
      <div class="kpis"><div v-for="k in SK" :key="k.t" class="kp"><span>{{ k.t }}</span><b>—</b><small>{{ k.d }}</small></div></div>
      <div class="card roles"><b>卖家角色</b><span class="tag">同行参考</span><span class="tag amb">可能供给</span><span class="tag grn">经核供给</span><span class="tag">待核</span><span class="muted">有商品 ≠ 已验证可供货。</span></div>
    </section>

    <!-- ==================== TAB 6: 缺口汇总 ==================== -->
    <section v-else>
      <p class="muted">下面是上面各页合在一起的开发与采集缺口清单。</p>
      <table class="tbl"><thead><tr><th>#</th><th>缺口</th><th>在哪一页</th><th>谁来</th></tr></thead><tbody><tr v-for="(g, i) in allGaps" :key="i"><td>{{ i + 1 }}</td><td class="nt">{{ g.t }}</td><td>{{ g.w }}</td><td><span class="tag" :class="g.cls">{{ g.who }}</span></td></tr></tbody></table>
    </section>

    <!-- ==================== RIGHT DRAWER: 站点详情抽屉（支持垂类站 & 宏观 100 站） ==================== -->
    <div v-if="activeSite" class="vg-drawer-mask" @click.self="activeSite = null">
      <aside class="vg-drawer" role="dialog" aria-label="来源站详情">
        <div class="vg-dr-top">
          <div class="vg-dr-id">
            <div class="vg-logo-box lg">
              <img v-if="drawerLogo(activeSite)" :src="drawerLogo(activeSite)" :alt="activeSite.name" />
              <span v-else class="vg-mono">{{ monogram(activeSite.name, activeSite.url) }}</span>
            </div>
            <div>
              <h3>{{ activeSite.name }}</h3>
              <div class="vg-dr-tags">
                <span class="tag" :class="drawerStatusCls(activeSite)">{{ activeSite.status }}</span>
                <span class="tag">{{ activeSite.trackShort }}</span>
                <span class="tag">{{ activeSite.bucketLabel }}</span>
                <span class="tag" v-if="activeSite.dimLabel">{{ activeSite.dimLabel }}</span>
              </div>
            </div>
          </div>
          <button class="btn sm" @click="activeSite = null">关闭</button>
        </div>

        <div class="vg-dr-visit">
          <a :href="activeSite.url" target="_blank" rel="noopener noreferrer" class="btn sm">访问原站 ↗</a>
          <span class="muted sm">此外部站点内容未经过审查，仅作型号与市场大纲采集参考（{{ activeSite.url }}）</span>
        </div>

        <div class="vg-dr-blocks" v-if="activeSite.isMacro">
          <div class="vg-dr-blk">
            <b>1. 站点业务定位</b>
            <p>{{ BIZN[activeSite.biz] }} · 语言：{{ LANGN[activeSite.lang] || activeSite.lang }}</p>
          </div>
          <div class="vg-dr-blk">
            <b>2. 有界采集样本实况</b>
            <p>已解析商品记录 {{ activeSite.n }} 条 · 带价 {{ activeSite.pr }} 条 · 带图 {{ activeSite.img }} 条</p>
          </div>
          <div class="vg-dr-blk">
            <b>3. 状态与缺口说明</b>
            <p>{{ activeSite.note || '等待程序员接入适配器后扩采。' }}</p>
          </div>
        </div>

        <div class="vg-dr-blocks" v-else>
          <div class="vg-dr-blk">
            <b>1. 覆盖范围与型号规模</b>
            <p>{{ activeSite.scope }}</p>
          </div>
          <div class="vg-dr-blk">
            <b>2. 可提取核心参数</b>
            <p>{{ (activeSite.fields || []).join(' · ') }}</p>
          </div>
          <div class="vg-dr-blk">
            <b>3. 推荐采集方式</b>
            <p>{{ activeSite.crawlMode }}</p>
          </div>
          <div class="vg-dr-blk" v-if="activeSite.tip">
            <b>4. 业务员 / 爬虫实战提醒</b>
            <p>{{ activeSite.tip }}</p>
          </div>
          <div class="vg-dr-blk cn" v-if="activeSiteMissingCn">
            <b>本赛道重点补齐方向</b>
            <p>{{ activeSiteMissingCn }}</p>
          </div>
        </div>

        <div class="vg-dr-foot">
          <button v-if="activeSite.isMacro" class="btn pri" @click="activeSite = null; tab = 'vertical'; setVLevel('fine')">
            切到垂类 100 大类查精细型号源 ›
          </button>
          <button v-else class="btn pri" @click="openPromptFromDrawer(activeSite)">
            用本赛道生成抓取 Prompt
          </button>
        </div>
      </aside>
    </div>

    <!-- ==================== MODAL 1: 一键生成抓取 Prompt ==================== -->
    <div v-if="promptTrack" class="vt-mask" @click.self="promptTrack = null">
      <div class="vt-modal card" role="dialog" aria-label="生成批量抓取型号 Prompt">
        <div class="vt-m-head">
          <div>
            <h3>生成抓取 Prompt · {{ promptCat ? `#${promptCat.code} ${promptCat.name}` : promptTrack.name }}</h3>
            <p class="muted sm">直接复制给智能体或程序员执行：先扫垂类主大站拉全量，再去国产站补漏并去重落库。</p>
          </div>
          <button class="btn sm" @click="promptTrack = null">关闭</button>
        </div>

        <div class="vt-m-cfg">
          <div class="vt-m-row">
            <label>选择目标赛道</label>
            <select v-model="promptTrackId" class="vt-text-in" @change="onPromptTrackSelect">
              <option v-for="tr in tracks" :key="tr.id" :value="tr.id">{{ tr.name }}（{{ (tr.primarySites?.length || 0) + (tr.cnFallbackSites?.length || 0) }} 站）</option>
            </select>
          </div>
          <div class="vt-m-row">
            <label>目标抓取数量</label>
            <div class="vt-cnt-opts">
              <button v-for="n in [1000, 5000, 10000]" :key="n" class="btn sm" :class="{ pri: !promptCfg.allFlag && promptCfg.count === n }" @click="promptCfg.allFlag = false; promptCfg.count = n">{{ n.toLocaleString() }} 个</button>
              <button class="btn sm" :class="{ pri: promptCfg.allFlag }" @click="promptCfg.allFlag = true">全量拉满</button>
              <input v-if="!promptCfg.allFlag" type="number" min="100" step="500" v-model.number="promptCfg.count" class="vt-num-in" />
            </div>
          </div>
          <div class="vt-m-row">
            <label class="vt-chk">
              <input type="checkbox" v-model="promptCfg.includeCn" />
              <span>自动追加国产 / 细分补漏步骤（中关村 ZOL / 太平洋 / 细分榜单补充）</span>
            </label>
          </div>
          <div class="vt-m-row">
            <label>指定品牌、大类或重点关键词（选填）</label>
            <input v-model="promptCfg.extraKeyword" placeholder="例如：佳明 Fenix / 2K 240Hz OLED / 餐饮电子券" class="vt-text-in" />
          </div>
        </div>

        <textarea class="vt-prompt-box" readonly :value="generatedPrompt" rows="12"></textarea>

        <div class="vt-m-foot">
          <span class="muted sm">遇验证码、登录墙或拒绝访问时立即停手并记入缺口，不硬闯。</span>
          <div style="display:flex;gap:8px">
            <button class="btn" @click="promptTrack = null">取消</button>
            <button class="btn pri" @click="copyPrompt">{{ copied ? '已复制 ✓' : '一键复制 Prompt' }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL 2: 登记新大站 ==================== -->
    <div v-if="addOpen" class="vt-mask" @click.self="addOpen = false">
      <div class="vt-modal card" role="dialog" aria-label="登记新的垂类型号大站">
        <div class="vt-m-head">
          <div>
            <h3>登记新的垂类型号大站 / 细分销量榜</h3>
            <p class="muted sm">随时把发现的新大站或直达销量榜记进台账，立刻参与 Gallery 展示、维度筛选与 Prompt 生成。</p>
          </div>
          <button class="btn sm" @click="addOpen = false">关闭</button>
        </div>

        <div class="vt-form">
          <label>归属赛道
            <select v-model="newSite.trackId">
              <option v-for="tr in tracks" :key="tr.id" :value="tr.id">{{ tr.name }}</option>
            </select>
          </label>
          <label>来源位置
            <select v-model="newSite.bucket">
              <option value="primarySites">1. 主爬全量型号大站 / 主销量榜</option>
              <option value="cnFallbackSites">2. 国产 / 国行与细分补漏站</option>
            </select>
          </label>
          <label>所属维度
            <select v-model="newSite.dim">
              <option v-for="d in DIMS.slice(1)" :key="d.k" :value="d.k">{{ d.t }}</option>
            </select>
          </label>
          <label>站点名称（必填）
            <input v-model="newSite.name" placeholder="例如：DisplayMate / 淘宝某细分销量榜" />
          </label>
          <label>站点或销量榜直达网址（必填）
            <input v-model="newSite.url" placeholder="https://..." />
          </label>
          <label>覆盖范围说明
            <input v-model="newSite.scope" placeholder="例如：覆盖 5,000+ 具体型号含国行后缀" />
          </label>
          <label>可提取参数（用逗号分隔）
            <input v-model="newSite.fieldsStr" placeholder="例如：型号, 分辨率, 刷新率, 销量排行" />
          </label>
          <label>当前接入状态
            <select v-model="newSite.status">
              <option value="可直爬">可直爬</option>
              <option value="已接通">已接通</option>
              <option value="需适配">需适配</option>
            </select>
          </label>
          <p v-if="addErr" class="vt-err">{{ addErr }}</p>
        </div>

        <div class="vt-m-foot">
          <span class="muted sm">登记后自动保存在本机台账</span>
          <div style="display:flex;gap:8px">
            <button class="btn" @click="addOpen = false">取消</button>
            <button class="btn pri" @click="saveNewSite">确认登记进台账</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import Icon from './Icon.vue'
import Q from './Q.vue'

const CUSTOM_KEY = 'panasia_custom_vertical_sources_v1'
const VKEY = 'src_view'

const tab = ref('vertical')
const vLevel = ref('coarse') // 'coarse' (12板块) | 'fine' (100大类) | 'sites' (118大站) | 'table'
const tblKind = ref('cats')
const domainId = ref('all')
const activeCatId = ref('')
const trackId = ref('all')
const dim = ref('all')
const vqs = ref('')

const mView = ref('groups') // 'groups' (6大源站群) | 'gallery' (全部100站) | 'table'
const macroGroupId = ref('all')
const biz = ref('all')
const langFilter = ref('all')
const stFilter = ref('all')
const qs = ref('')

const rankCat = ref('all')
const toolsOpen = ref(false)
const activeSite = ref(null)
const brokenMap = reactive({})

const sites = ref([])
const imgs = ref({})
const vImgs = ref({})
const baseTracks = ref([])
const domains = ref([])
const categories = ref([])
const customSites = ref([])
const showCaliber = ref(false)

const promptTrack = ref(null)
const promptCat = ref(null)
const promptTrackId = ref('screen_monitor')
const promptCfg = reactive({ count: 10000, allFlag: false, includeCn: true, extraKeyword: '' })
const copied = ref(false)

const addOpen = ref(false)
const addErr = ref('')
const newSite = reactive({
  trackId: 'screen_monitor',
  bucket: 'primarySites',
  dim: 'global_db',
  name: '',
  url: '',
  roleLabel: '新增补充大站',
  scope: '',
  fieldsStr: '',
  crawlMode: '按品牌分类分页抓取',
  status: '可直爬',
  tip: '团队新增登记大站',
})

const DIMS = [
  { k: 'all', t: '全部维度' },
  { k: 'global_db', t: '全球参数大站' },
  { k: 'brand_archive', t: '品牌官方归档' },
  { k: 'cn_fallback', t: '国产/国行补漏' },
  { k: 'gov_registry', t: '官方备案/编码库' },
  { k: 'bench_alias', t: '实测与销量榜' },
]

const DIM_LABEL = {
  global_db: '全球参数大站',
  brand_archive: '品牌官方归档',
  cn_fallback: '国产/国行补漏',
  gov_registry: '官方备案/编码库',
  bench_alias: '实测与销量榜',
}

const DOMAIN_SHORT = {
  digital_pc: '数码整机',
  pc_hardware: 'DIY硬件',
  photo_audio: '影像声学',
  gaming_periph: '游戏外设',
  luxury_watch: '二奢名表',
  wearable_outdoor: '穿戴骑行',
  home_appliances: '家用电器',
  music_proaudio: '乐器音频',
  toys_sneakers: '潮玩球鞋',
  tools_office_auto: '工具办公',
  virtual_vouchers: '虚拟票券',
  tech_services_ai: '服务与AI',
}

const TRACK_SHORT = {
  screen_monitor: '屏幕面板',
  garmin_wearable: '佳明穿戴',
  mobile_apple_laptop: '手机电脑',
  pc_diy: 'DIY硬件',
  camera_audio: '相机音频',
  peripherals: '电竞外设',
  gaming_console: '主机掌机',
  network_nas_office: '路由投影',
  appliances: '家电个护',
  watch_luxury: '名表二奢',
  music_outdoor_tools: '乐器骑行',
  collectibles_sneakers: '球鞋潮玩',
  virtual_coupon_ranks: '虚拟销量榜',
  ecommerce_bestseller_ranks: '数码销量榜',
}

const RANK_TRACK_IDS = new Set(['virtual_coupon_ranks', 'ecommerce_bestseller_ranks'])
const isRankTrack = (id) => RANK_TRACK_IDS.has(id)
const shortTrackName = (tr) => TRACK_SHORT[tr.id] || tr.name.split('（')[0].split('/')[0].trim()
const shortDomainName = (d) => DOMAIN_SHORT[d.id] || d.name.slice(0, 4)
const domainShort = (id) => DOMAIN_SHORT[id] || id
const domainCover = (id) => domains.value.find((d) => d.id === id)?.cover || '/img/vertical-tracks/screen_monitor.jpg'
const catCover = (c) => (c && c.cover) ? c.cover : `/img/cat-100/${c?.id || 'monitor_esports'}.jpg`
const trackThumb = (id) => `/img/vertical-tracks/${id}.jpg`

const shortHost = (u) => {
  try { return new URL(u).hostname.replace(/^www\./, '') } catch { return String(u || '').replace(/^https?:\/\//, '').split('/')[0] }
}
const hasLogo = (id) => Boolean(vImgs.value[id] && vImgs.value[id].file && !brokenMap[id])
const logoSrc = (id) => `/img/vertical-sources/${vImgs.value[id].file}`
const markBroken = (id) => { brokenMap[id] = true }
const monogram = (name, url) => {
  const clean = String(name || '').replace(/[^\w\u4e00-\u9fa5]/g, '')
  if (clean) return clean.slice(0, 2).toUpperCase()
  return shortHost(url).slice(0, 2).toUpperCase() || 'DB'
}

const setVLevel = (lv) => {
  vLevel.value = lv
  if (lv === 'coarse') {
    activeCatId.value = ''
    domainId.value = 'all'
    dim.value = 'all'
    vqs.value = ''
  } else if (lv === 'fine') {
    activeCatId.value = ''
  } else if (lv === 'sites') {
    activeCatId.value = ''
    trackId.value = 'all'
  }
}

const enterDomain = (id) => {
  domainId.value = id
  activeCatId.value = ''
  vLevel.value = 'fine'
}

const goBookoff = () => { location.hash = '#/bookoff' }
const goSpecBase = () => { location.hash = '#/spec-baseline' }

const loadCustom = () => {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY)
    const arr = raw ? JSON.parse(raw) : []
    if (Array.isArray(arr)) customSites.value = arr
  } catch { /* ignore */ }
}

onMounted(async () => {
  loadCustom()
  try { imgs.value = await (await fetch('/data/source-images.json')).json() } catch { /* ignore */ }
  try { vImgs.value = await (await fetch('/data/vertical-source-images.json')).json() } catch { /* ignore */ }
  try {
    const d = await (await fetch('/data/sources-100.json')).json()
    sites.value = d.sites.map((x) => ({ ...x, note: zh(x.note) }))
  } catch { /* ignore */ }
  try {
    const vd = await (await fetch('/data/vertical-model-sources.json')).json()
    baseTracks.value = Array.isArray(vd.tracks) ? vd.tracks : []
    if (baseTracks.value.length && !newSite.trackId) newSite.trackId = baseTracks.value[0].id
  } catch { /* ignore */ }
  try {
    const td = await (await fetch('/data/source-taxonomy-100.json')).json()
    domains.value = Array.isArray(td.domains) ? td.domains : []
    categories.value = Array.isArray(td.categories) ? td.categories : []
  } catch { /* ignore */ }
})

const tracks = computed(() => baseTracks.value.map((tr) => {
  const extraPri = customSites.value.filter((c) => c.trackId === tr.id && c.bucket === 'primarySites')
  const extraCn = customSites.value.filter((c) => c.trackId === tr.id && c.bucket === 'cnFallbackSites')
  return {
    ...tr,
    primarySites: [...(tr.primarySites || []), ...extraPri],
    cnFallbackSites: [...(tr.cnFallbackSites || []), ...extraCn],
  }
}))

const decorateSite = (s, tr, bucket) => ({
  ...s,
  bucket,
  trackId: tr.id,
  trackName: tr.name,
  trackShort: shortTrackName(tr),
  dimLabel: DIM_LABEL[s.dim] || s.roleLabel,
  bucketLabel: isRankTrack(tr.id)
    ? (bucket === 'cnFallbackSites' ? '细分榜单补充' : '平台细分类销量榜')
    : (bucket === 'cnFallbackSites' ? '国产 / 国行补漏' : '主爬全量大站'),
})

const allVerticalSites = computed(() => tracks.value.flatMap((tr) => [
  ...(tr.primarySites || []).map((s) => decorateSite(s, tr, 'primarySites')),
  ...(tr.cnFallbackSites || []).map((s) => decorateSite(s, tr, 'cnFallbackSites')),
]))

const siteById = computed(() => {
  const map = new Map()
  for (const s of allVerticalSites.value) map.set(s.id, s)
  return map
})

const totalVerticalSites = computed(() => allVerticalSites.value.length)
const totalSubcategories = computed(() => categories.value.reduce((n, c) => n + (c.subcategories?.length || 0), 0))
const hasVerticalFilter = computed(() => Boolean(vqs.value.trim()) || dim.value !== 'all')

// 粗视角 12 板块代表站点 Logo 与大类预览
const domainCats = (did) => categories.value.filter((c) => c.domainId === did)
const domainPreviewText = (did) => domainCats(did).slice(0, 3).map((c) => c.name).join(' · ')
const domainPreviewLogos = (did) => {
  const seen = new Set()
  const out = []
  for (const c of domainCats(did)) {
    for (const sid of c.siteIds || []) {
      const s = siteById.value.get(sid)
      if (s && !seen.has(sid)) {
        seen.add(sid)
        out.push(s)
        if (out.length >= 4) return out
      }
    }
  }
  return out
}

const catPreviewLogos = (c) => (c.siteIds || []).map((sid) => siteById.value.get(sid)).filter(Boolean).slice(0, 4)

// 细视角 100 大类过滤
const shownCategories = computed(() => {
  const tokens = vqs.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return categories.value.filter((c) => {
    if (domainId.value !== 'all' && c.domainId !== domainId.value) return false
    if (!tokens.length) return true
    const domName = domains.value.find((d) => d.id === c.domainId)?.name || ''
    const siteNames = (c.siteIds || []).map((id) => siteById.value.get(id)?.name || '').join(' ')
    const blob = [c.code, c.name, domName, c.scale, ...(c.subcategories || []), siteNames].join(' ').toLowerCase()
    return tokens.every((t) => blob.includes(t))
  })
})

const flatShownSubcategories = computed(() => {
  const tokens = vqs.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const out = []
  for (const c of categories.value) {
    if (domainId.value !== 'all' && c.domainId !== domainId.value) continue
    const domName = domainShort(c.domainId)
    const subs = Array.isArray(c.subcategories) ? c.subcategories : []
    subs.forEach((sub, idx) => {
      const code = `${c.code}-${String(idx + 1).padStart(2, '0')}`
      if (tokens.length) {
        const blob = `${code} ${c.code} ${c.name} ${domName} ${sub}`.toLowerCase()
        if (!tokens.every((t) => blob.includes(t))) return
      }
      out.push({
        key: `${c.id}_${idx}`,
        code,
        catId: c.id,
        catCode: c.code,
        catName: c.name,
        domainId: c.domainId,
        domainName: domName,
        subName: sub,
        scale: c.scale,
        siteCount: (c.siteIds || []).length,
        cat: c,
      })
    })
  }
  return out
})

const activeCat = computed(() => categories.value.find((c) => c.id === activeCatId.value) || null)
const activeCatDomainName = computed(() => {
  if (!activeCat.value) return ''
  return domains.value.find((d) => d.id === activeCat.value.domainId)?.name || ''
})
const activeCatCover = computed(() => activeCat.value ? catCover(activeCat.value) : '')
const siblingCategories = computed(() => {
  if (!activeCat.value) return []
  return categories.value.filter((c) => c.domainId === activeCat.value.domainId)
})
const activeCatSites = computed(() => {
  if (!activeCat.value) return { primary: [], cn: [] }
  const bound = (activeCat.value.siteIds || []).map((id) => siteById.value.get(id)).filter(Boolean)
  const primary = bound.filter((s) => s.bucket === 'primarySites')
  const cn = bound.filter((s) => s.bucket === 'cnFallbackSites')
  return { primary, cn }
})

const dimCount = (k) => k === 'all'
  ? allVerticalSites.value.length
  : allVerticalSites.value.filter((s) => s.dim === k).length

const matchSite = (s, tr, q) => {
  if (dim.value !== 'all' && s.dim !== dim.value) return false
  if (!q) return true
  const blob = [tr.name, tr.summary, tr.missingCnBrands, s.name, s.url, s.scope, s.tip, s.roleLabel, DIM_LABEL[s.dim] || '', ...(s.fields || [])].join(' ').toLowerCase()
  return blob.includes(q)
}

const selectedTrack = computed(() => tracks.value.find((t) => t.id === trackId.value) || null)

const flatShownSites = computed(() => {
  const q = vqs.value.trim().toLowerCase()
  return tracks.value
    .filter((tr) => trackId.value === 'all' || tr.id === trackId.value)
    .flatMap((tr) => [
      ...(tr.primarySites || []).filter((s) => matchSite(s, tr, q)).map((s) => decorateSite(s, tr, 'primarySites')),
      ...(tr.cnFallbackSites || []).filter((s) => matchSite(s, tr, q)).map((s) => decorateSite(s, tr, 'cnFallbackSites')),
    ])
})

const activeSiteMissingCn = computed(() => {
  if (!activeSite.value || activeSite.value.isMacro) return ''
  const tr = tracks.value.find((t) => t.id === activeSite.value.trackId)
  return tr ? tr.missingCnBrands : ''
})

const VSTC = { 已接通: 'grn', 可直爬: '', 需适配: 'amb', 受阻: 'red' }
const Vdot = { 已接通: 'grn', 需适配: 'amb', 可直爬: 'neu' }
const Mdot = { 样本: 'grn', 部分目录: 'neu', 待适配: 'amb', 受阻: 'red' }

const openSiteDrawer = (s) => {
  activeSite.value = { ...s, isMacro: false }
}

const openMacroDrawer = (s) => {
  activeSite.value = {
    ...s,
    isMacro: true,
    name: s.site,
    status: s.st,
    trackShort: BIZN[s.biz],
    bucketLabel: LANGN[s.lang] || s.lang,
    dimLabel: s.n > 0 ? `${s.n} 条样本` : '待补采',
  }
}

const drawerLogo = (s) => {
  if (s.isMacro) return im(s.id) ? `/img/sources/${im(s.id).file}` : ''
  return hasLogo(s.id) ? logoSrc(s.id) : ''
}

const drawerStatusCls = (s) => s.isMacro ? STC[s.status] : VSTC[s.status]

const openPrompt = (tr, highlightKeyword = '', catObj = null) => {
  if (!tr) return
  const full = tracks.value.find((x) => x.id === tr.id) || tr
  promptTrack.value = full
  promptCat.value = catObj
  promptTrackId.value = full.id
  promptCfg.count = full.defaultTargetCount || 10000
  promptCfg.allFlag = false
  promptCfg.includeCn = true
  promptCfg.extraKeyword = highlightKeyword
  copied.value = false
}

const openCatPrompt = (c) => {
  const tr = tracks.value.find((x) => x.id === c.trackId) || tracks.value[0]
  openPrompt(tr, `大类「${c.name}」子类范围：${c.subcategories.join('、')}`, c)
}

const openSubPrompt = (c, sub) => {
  const tr = tracks.value.find((x) => x.id === c.trackId) || tracks.value[0]
  openPrompt(tr, `大类「${c.name}」指定子类：${sub}`, c)
}

const onPromptTrackSelect = () => {
  const full = tracks.value.find((x) => x.id === promptTrackId.value)
  if (full) {
    promptTrack.value = full
    promptCat.value = null
    if (!promptCfg.allFlag) promptCfg.count = full.defaultTargetCount || 10000
  }
}

const openPromptFromDrawer = (site) => {
  const tr = tracks.value.find((t) => t.id === site.trackId)
  const cat = activeCat.value
  activeSite.value = null
  if (tr) openPrompt(tr, `优先重点站点：${site.name}`, cat)
}

const generatedPrompt = computed(() => {
  const tr = promptTrack.value
  if (!tr) return ''
  const targetStr = promptCfg.allFlag ? '该赛道全量可用条目' : `${Number(promptCfg.count || 10000).toLocaleString()} 个去重标准条目`
  const titleHead = promptCat.value ? `大类「#${promptCat.value.code} ${promptCat.value.name}」` : `赛道「${tr.name}」`
  const priLines = (tr.primarySites || []).map((s, idx) => `  ${idx + 1}) ${s.name}（${s.url}）—— ${s.scope}；提取：${(s.fields || []).join(' / ')}`).join('\n')
  const cnLines = (tr.cnFallbackSites || []).map((s, idx) => `  ${idx + 1}) ${s.name}（${s.url}）—— ${s.scope}；重点补：${s.tip || s.scope}`).join('\n')
  const kwLine = promptCfg.extraKeyword.trim() ? `\n【本次重点过滤/精细子类范围】：${promptCfg.extraKeyword.trim()}\n` : ''
  const cnStep = promptCfg.includeCn
    ? `\n二、国产与细分榜单补漏（解决单一渠道遗漏国产品牌或冷门爆款的问题）\n重点补充方向：${tr.missingCnBrands}。\n请按顺序去以下站点补齐并合并：\n${cnLines}\n`
    : '\n二、本次已跳过第二列补漏（仅抓主站/主榜）。\n'
  const fieldSet = Array.from(new Set([...(tr.primarySites || []), ...(tr.cnFallbackSites || [])].flatMap((s) => s.fields || []))).slice(0, 8).join('、')
  return `请帮我执行 ${titleHead} 的批量采集任务，目标数量：${targetStr}。${kwLine}
一、先从主爬大站 / 直达细分类目销量榜拉齐基础数据（不要泛泛扫平台首页）：
${priLines}
${cnStep}
三、清洗、去重与交付格式要求：
1. 以「标准品牌 + 规范型号/商品卡名 + 核心后缀（如容量/分辨率/最高超频Hz/券面值）」作为联合去重主键，保留来源直达链接；
2. 必须提取字段：名称、所属大类与子类、核心参数或销量排序（${fieldSet}）、来源站名称、来源直达链接、采集日期；
3. 遇到登录验证、访问受阻或风控拦截时立即停手并记入缺口，严禁硬闯或编造数据。`
})

const copyPrompt = async () => {
  copied.value = false
  try {
    await navigator.clipboard.writeText(generatedPrompt.value)
    copied.value = true
  } catch {
    const el = document.querySelector('.vt-prompt-box')
    if (el) { el.select(); document.execCommand('copy'); copied.value = true }
  }
}

const openAddModal = () => {
  addErr.value = ''
  if (tracks.value.length && !tracks.value.some((t) => t.id === newSite.trackId)) {
    newSite.trackId = tracks.value[0].id
  }
  addOpen.value = true
}

const saveNewSite = () => {
  addErr.value = ''
  const name = newSite.name.trim()
  const url = newSite.url.trim()
  if (!name || !url) {
    addErr.value = '请先填好站点名称和网址。'
    return
  }
  const fields = newSite.fieldsStr.split(/[,，、/]/).map((x) => x.trim()).filter(Boolean)
  const item = {
    id: 'custom_' + Date.now(),
    trackId: newSite.trackId,
    bucket: newSite.bucket,
    dim: newSite.dim || (newSite.bucket === 'cnFallbackSites' ? 'cn_fallback' : 'global_db'),
    name,
    url: /^https?:\/\//i.test(url) ? url : 'https://' + url,
    roleLabel: DIM_LABEL[newSite.dim] || '新增补充大站',
    scope: newSite.scope.trim() || '团队手动补充的高密度型号/销量来源',
    fields: fields.length ? fields : ['品牌', '具体型号', '关键规格'],
    crawlMode: newSite.crawlMode || '按品牌目录分页抓取',
    status: newSite.status || '可直爬',
    tip: newSite.tip || '已保存在本机台账',
  }
  customSites.value = [...customSites.value, item]
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customSites.value)) } catch { /* ignore */ }
  newSite.name = ''
  newSite.url = ''
  newSite.scope = ''
  newSite.fieldsStr = ''
  addOpen.value = false
}

// 宏观 100 站逻辑：6 大源站群（粗视角） + 地区/状态筛选（细视角）
const im = (id) => imgs.value[id]
const BIZN = { used3c: '二手 3C', luxury: '二奢', virtual: '虚拟 / 票务', catalog: '型号目录' }
const LANGN = { zh: '中文', en: '英文', ja: '日本', de: '德国', fr: '法国', pl: '波兰', ru: '俄语' }
const STC = { 样本: 'grn', 部分目录: 'acc', 受阻: 'red', 待适配: 'amb' }
const NOTE_ZH = [
  [/first-page sample does not establish a full catalogue/i, '只有第一页样本，不是整库'],
  [/No business product records parsed/i, '没解析出商品记录（页面打开不等于抓成功）'],
  [/access challenge/i, '遇到验证 / 风控页'],
  [/HTTP 403/i, '访问被拒绝；没有重试和备用路径'],
  [/HTTP 503/i, '目标站点暂时不可用'],
  [/not following another domain/i, '跳到了别的域名，没有跟'],
  [/timed out|timeout/i, '连接超时'],
  [/login|challenge/i, '要登录或验证'],
]
const zh = (n) => { for (const [r, t] of NOTE_ZH) if (r.test(n || '')) return t; return n || '' }

const MACRO_GROUPS = [
  { id: 'zh_secondhand', short: '国内二手回收', name: '国内综合二手与回收站', cover: '/img/vertical-tracks/mobile_apple_laptop.jpg', desc: '爱回收、转转、拍拍、红布林、只二等国内二手回收与二奢', test: (s) => s.lang === 'zh' && (s.biz === 'used3c' || s.biz === 'luxury') },
  { id: 'jp_secondhand', short: '日本大纲站', name: '日本二手全品类大纲站', cover: '/img/vertical-tracks/ecommerce_bestseller_ranks.jpg', desc: 'BookOff、HardOff、Mercari、Rakuma、Janpara、価格.com', test: (s) => s.lang === 'ja' },
  { id: 'west_used3c', short: '欧美二手3C', name: '欧美二手 3C 平台站', cover: '/img/vertical-tracks/screen_monitor.jpg', desc: 'Back Market、eBay、Swappa、Gazelle、CeX、Refurbed 等', test: (s) => s.lang !== 'zh' && s.lang !== 'ja' && s.biz === 'used3c' },
  { id: 'global_luxury', short: '全球二奢鉴定', name: '全球二奢寄售与鉴定站', cover: '/img/vertical-tracks/watch_luxury.jpg', desc: 'StockX、Fashionphile、The RealReal、Vestiaire、Chrono24 类', test: (s) => s.lang !== 'zh' && s.lang !== 'ja' && s.biz === 'luxury' },
  { id: 'virtual_tickets', short: '票务虚拟生活', name: '国内外票务与虚拟生活站', cover: '/img/vertical-tracks/virtual_coupon_ranks.jpg', desc: '美团、猫眼、大麦、途牛、淘票票、Klook、Viator 等', test: (s) => s.biz === 'virtual' },
  { id: 'catalog_general', short: '电商通用目录', name: '综合电商与通用目录站', cover: '/img/vertical-tracks/network_nas_office.jpg', desc: '京东、淘宝、1688、拼多多、Amazon、Newegg、GSMArena', test: (s) => s.biz === 'catalog' },
]

const macroGroupsStats = computed(() => MACRO_GROUPS.map((g) => {
  const list = sites.value.filter(g.test)
  return {
    ...g,
    count: list.length,
    okCount: list.filter((x) => x.st === '样本' || x.st === '部分目录').length,
    sampleSites: list.filter((x) => im(x.id)).slice(0, 4),
    previewNames: list.slice(0, 4).map((x) => x.site).join(' · '),
  }
}))

const hasMacroFilter = computed(() =>
  macroGroupId.value !== 'all' || biz.value !== 'all' || langFilter.value !== 'all' || stFilter.value !== 'all' || Boolean(qs.value.trim())
)

const goMacroGroups = () => {
  mView.value = 'groups'
  macroGroupId.value = 'all'
  biz.value = 'all'
  langFilter.value = 'all'
  stFilter.value = 'all'
  qs.value = ''
}

const enterMacroGroup = (gid) => {
  macroGroupId.value = gid
  mView.value = 'gallery'
}

const langCnt = (k) => {
  if (k === 'eu') return sites.value.filter((s) => ['de', 'fr', 'pl', 'ru'].includes(s.lang)).length
  return sites.value.filter((s) => s.lang === k).length
}

const cnt = (st) => sites.value.filter((s) => s.st === st).length

const shownSites = computed(() => {
  const grp = MACRO_GROUPS.find((g) => g.id === macroGroupId.value)
  const q = qs.value.trim().toLowerCase()
  return sites.value.filter((s) => {
    if (grp && !grp.test(s)) return false
    if (biz.value !== 'all' && s.biz !== biz.value) return false
    if (langFilter.value === 'eu' && !['de', 'fr', 'pl', 'ru'].includes(s.lang)) return false
    else if (langFilter.value !== 'all' && langFilter.value !== 'eu' && s.lang !== langFilter.value) return false
    if (stFilter.value !== 'all' && s.st !== stFilter.value) return false
    if (q && !(s.site + s.id + (s.note || '')).toLowerCase().includes(q)) return false
    return true
  })
})

const st = (id) => sites.value.find((s) => s.id === id)
const named = computed(() => [
  { t: '爱回收', id: 'aihuishou' }, { t: 'Bookoff', id: 'bookoff' }, { t: 'Hard Off（日本）', id: 'hardoff' }, { t: '京东', id: 'jd' }, { t: '中关村在线（型号资料）', id: 'zol' }]
  .map((x) => { const s = st(x.id); return { t: x.t, id: x.id, st: s ? s.st : '不在 100 站里', cls: s ? STC[s.st] : 'red', note: s ? `${s.n} 条记录；${s.note}` : '台账里没有，要程序员加入' } })
  .concat([
    { t: '闲鱼（挂牌 / 已售）', id: 'xianyu', st: '有采集器', cls: 'acc', note: '巡航台关键词行情 + 卖家主页采集已写；工作台没接，数据在服务器' },
    { t: '淘宝（新品零售 / 榜单）', id: 'taobao', st: '已细拆榜单', cls: 'acc', note: '具体细分类目销量榜已拆进第 1/3 栏「淘宝虚拟/数码/外设销量榜（sort=sale-desc）」' },
    { t: '厂商官网 / 大型商品库（规格）', id: '', st: '已收进第1栏', cls: 'grn', note: '已拆成 12 板块 × 100 大类 × 1,000 子类，详见第 1 栏' },
  ]))

const RANK_CATS = [
  { k: 'all', t: '全部榜单' },
  { k: 'physical', t: '实物数码销量榜' },
  { k: 'virtual', t: '虚拟票券销量榜' },
  { k: 'service', t: '远程技术服务榜' },
  { k: 'trend', t: '二手与海外趋势榜' },
]

const ranks = [
  { id: 'r_tb_food', cat: 'virtual', badge: '销量排序榜', vid: 'tb_virt_food_rank', img: 'taobao', t: '淘宝 · 餐饮电子券销量榜', url: 'https://s.taobao.com/search?q=%E9%A4%90%E9%A5%AE%E7%94%B5%E5%AD%90%E5%88%B8&sort=sale-desc', st: '需适配', d: '直达淘宝餐饮券 sort=sale-desc 销量榜：麦当劳/星巴克/肯德基月销爆款售价与核销档位。', k: '按近30天付款排序' },
  { id: 'r_tb_vip', cat: 'virtual', badge: '销量排序榜', vid: 'tb_virt_vip_rank', img: 'taobao', t: '淘宝 · 影视会员与虚拟充值销量榜', url: 'https://s.taobao.com/search?q=%E5%BD%B1%E8%A7%86%E4%BC%9A%E5%91%98%E5%85%85%E5%80%BC&sort=sale-desc', st: '需适配', d: '直达影视/网盘/音乐卡券按月销量排序前排，快速抄主流面值定价。', k: '按月销量排序' },
  { id: 'r_tb_svc', cat: 'service', badge: '服务销量榜', vid: 'tb_virt_svc_rank', img: 'taobao', t: '淘宝 · 远程刷机 / CAD 描图服务销量榜', url: 'https://s.taobao.com/search?q=%E8%BF%9C%E7%A8%8B%E5%88%B7%E6%9C%BA%E5%AE%89%E8%A3%85%E6%9C%8D%E5%8A%A1&sort=sale-desc', st: '需适配', d: '锁定远程刷机、消除虚拟化排障与 CAD 描图的真实热卖单量与收费标准。', k: '技术服务按销量排序' },
  { id: 'r_jd_card', cat: 'virtual', badge: '京东销量榜', vid: 'jd_virt_card_rank', img: 'jd', t: '京东 · 电子礼品卡与虚拟卡券销量榜', url: 'https://search.jd.com/Search?keyword=%E7%94%B5%E5%AD%90%E7%A4%BC%E5%93%81%E5%8D%A1%E5%88%B8&psort=3', st: '需适配', d: '直达京东 psort=3 销量倒序榜，拿齐京东 E 卡、商超卡与演出券官方基准价。', k: '京东 psort=3 销量排序' },
  { id: 'r_jd_svc', cat: 'service', badge: '京东服务榜', vid: 'jd_virt_svc_rank', img: 'jd', t: '京东 · 远程装机与数码技术服务销量榜', url: 'https://search.jd.com/Search?keyword=%E8%BF%9C%E7%A8%8B%E8%A3%85%E6%9C%BA%E6%8A%80%E6%9C%AF%E6%9C%8D%E5%8A%A1&psort=3', st: '需适配', d: '对标大店标准远程电脑装系统、驱动修复、软件安装的单次收费与套餐档位。', k: '服务类目销量排序' },
  { id: 'r_jd_gold', cat: 'physical', badge: '官方金榜', vid: 'jd_gold_rank', img: 'jd', t: '京东金榜 · 数码 3C 综合热销总榜', url: 'https://rank.jd.com/', st: '需适配', d: '京东官方综合销量+复购加权的数码、手机、显示器与家电TOP爆款榜单。', k: '官方月度金榜 TOP' },
  { id: 'r_jd_lcd', cat: 'physical', badge: '15日销量榜', vid: 'jd_lcd_sales_rank', img: 'jd', t: '京东 · 显示器类目 15 日销量榜', url: 'https://list.jd.com/list.html?cat=670,677,688&sort=sort_totalsales15_desc', st: '需适配', d: '直达类目 670,677,688 近 15 日真实销量排序，掌握走量 2K/高刷主力型号与全新底价。', k: '类目 15 日销量倒序' },
  { id: 'r_jd_phone', cat: 'physical', badge: '15日销量榜', vid: 'jd_phone_sales_rank', img: 'jd', t: '京东 · 手机类目 15 日销量榜', url: 'https://list.jd.com/list.html?cat=9987,653,655&sort=sort_totalsales15_desc', st: '需适配', d: '直达类目 9987,653,655 销量榜，分清同一手机哪个容量版本（256G/512G）卖得最好。', k: '类目 15 日销量倒序' },
  { id: 'r_tb_lcd', cat: 'physical', badge: '销量排序榜', vid: 'tb_lcd_sales_rank', img: 'taobao', t: '淘宝 · 电竞显示器与高刷屏销量榜', url: 'https://s.taobao.com/search?q=%E7%94%B5%E7%AB%9E%E6%98%BE%E7%A4%BA%E5%99%A8&sort=sale-desc', st: '需适配', d: '专盯京东没收录的小厂/性价比组装/贴牌高刷显示器爆款排名。', k: '按付款销量倒序' },
  { id: 'r_tb_periph', cat: 'physical', badge: '销量排序榜', vid: 'tb_periph_sales_rank', img: 'taobao', t: '淘宝 · 磁轴键盘与三模鼠标销量榜', url: 'https://s.taobao.com/search?q=%E7%A3%81%E8%BD%B4%E9%94%AE%E7%9B%98%E4%B8%89%E6%A8%A1%E9%BC%A0%E6%A0%87&sort=sale-desc', st: '需适配', d: '紧盯 VGN/ATK/迈从/狼蛛每月新发的国产磁轴与三模无线爆款。', k: '按付款销量倒序' },
  { id: 'r_xy_43', cat: 'trend', badge: '二手类目总榜', img: 'xianyu', t: '闲鱼 · 43 个实物类目榜（3 万条 / 1.5 万卖家）', url: 'https://www.goofish.com/', st: '已接通', d: '服务器已采约 3 万条榜单行（含脱敏卖家主页还原待接），涵盖国内高周转二手大盘。', k: '闲鱼类目排名与活跃卖家' },
  { id: 'r_xy_110005', cat: 'virtual', badge: '类目热卖榜', vid: 'xy_ticket_110005', img: 'xianyu', t: '闲鱼 · 「票务卡券」热卖榜（类目 110005）', url: 'https://www.goofish.com/search?q=%E9%A4%90%E9%A5%AE%E7%94%B5%E5%AD%90%E5%88%B8', st: '已接通', d: '闲鱼 110005 细分卡券热卖数据，直接回灌给虚拟选品卡当作买家需求信号。', k: '闲鱼类目热度与想要数' },
  { id: 'r_xy_60002', cat: 'service', badge: '类目热卖榜', vid: 'xy_game_60002', img: 'xianyu', t: '闲鱼 · 「游戏卡与排障服务」榜（类目 60002）', url: 'https://www.goofish.com/search?q=%E6%B8%B8%E6%88%8F%E7%82%B9%E5%8D%A1%E6%8E%92%E9%9A%9C', st: '已接通', d: '捕获三角洲排障、主机解锁与热门点卡代充飙升服务，立刻录 Skill 上架。', k: '闲鱼 60002 类目需求信号' },
  { id: 'r_steam_cn', cat: 'service', badge: '实时热销榜', vid: 'steam_topselling_cn', img: '', t: 'Steam 中国区 · 实时热销与飙升榜', url: 'https://store.steampowered.com/charts/topselling/CN', st: '可直爬', d: '哪款新游登顶国区热销，当天就知道该上哪款游戏的消除虚拟化或联机排障服务。', k: '官方每小时热销榜 TOP 100' },
  { id: 'r_amz_3c', cat: 'trend', badge: '海外热销榜', vid: 'amazon_bestsellers_3c', img: 'amazon', t: 'Amazon Best Sellers · 全球电子热销榜', url: 'https://www.amazon.com/Best-Sellers-Electronics/zgbs/electronics/', st: '需适配', d: '亚马逊小时级更新的全球消费电子 Best Sellers，提前预测海淘与海外二手机型热点。', k: 'BSR 热销排名 TOP 100' },
  { id: 'r_grok_bot', cat: 'trend', badge: '长跑线索池', img: '', t: '推特外部情报（Grok Bot 长跑爆款案例库）', url: '', st: '已接通', d: '按任务书长跑整理海外可抄作业的服务与工作流线索（CAD / 生图赛马素材），产物存 Google Drive。', k: '自述 / 已核 / 估算三档证据' },
]

const rankCatCount = (k) => k === 'all' ? ranks.length : ranks.filter((r) => r.cat === k).length
const shownRanks = computed(() => rankCat.value === 'all' ? ranks : ranks.filter((r) => r.cat === rankCat.value))
const rankLogoSrc = (r) => {
  if (r.vid && hasLogo(r.vid)) return logoSrc(r.vid)
  if (r.img && im(r.img)) return `/img/sources/${im(r.img).file}`
  return ''
}

const TABS = computed(() => [
  { k: 'vertical', t: '垂类 100 大类与大站', n: categories.value.length || totalVerticalSites.value },
  { k: 'sites', t: '宏观 100 站', n: sites.value.length },
  { k: 'rank', t: '销量榜单', n: ranks.length },
  { k: 'rev', t: '评论区', n: reviews.length },
  { k: 'seller', t: '卖家库', n: '' },
  { k: 'gap', t: '缺口', n: allGaps.value.length },
])

const reviews = [
  { p: '淘宝 / 天猫', img: 'taobao', how: '开放平台评价接口 / 第三方数据商 / 爬虫', gap: '三条路都没试；要定走哪条' },
  { p: '京东', img: 'jd', how: '京东联盟评价 / 第三方数据商 / 爬虫', gap: '同上' },
  { p: '拼多多', how: '第三方数据商为主', gap: '同上' },
  { p: '小红书', how: '第三方数据商 / 爬虫（风控强）', gap: '同上' },
  { p: '贴吧', how: '开源爬虫，公开页面', gap: '同上' }]

const SK = [
  { t: '榜单原始行', d: '平台榜单的每一行' },
  { t: '唯一卖家', d: '按稳定 ID 去重' },
  { t: '已分类 / 待分类', d: '公司细分类字典' },
  { t: '多类卖家', d: '一店多类，主体仍算一个' },
  { t: '商品已匹配 / 待核 / 无匹配', d: '卖家商品 ↔ 型号' },
  { t: 'Library 型号覆盖', d: '有卖家的型号 ÷ 型号总数' }]

const allGaps = computed(() => [
  { t: '垂类型号大站批量适配器（12 板块 × 100 大类 × 1,000 子类直连 118 站统一落库）', w: '垂类 100 大类与大站', who: '程序员', cls: 'red' },
  { t: '平台细分类目销量直达榜适配器（淘宝 sort=sale-desc、京东 15 日销量榜、京东虚拟 psort=3 定时拉榜）', w: '销量榜单', who: '程序员', cls: 'red' },
  { t: '国产缺失型号补漏归并（中关村 ZOL / 太平洋 / 3C 与工信部备案库同海外大站型号去重对齐）', w: '垂类 100 大类与大站', who: '程序员', cls: 'amb' },
  { t: '型号库目前仅接入约 8 千个显示器监控型号（目标按 100 大类拉齐各赛道上万级型号）', w: '实物选品', who: '程序员', cls: 'amb' },
  { t: '行情只有约 136 个型号有最新价：重采、查原因（空结果 / 低于 100 元错误价）', w: '实物选品', who: '程序员', cls: 'red' },
  { t: '闲鱼 43 类目榜数据导入、卖家主页还原、卖家库（唯一卖家、细分类、型号匹配）', w: '销量榜单 / 卖家库', who: '程序员', cls: 'red' },
  { t: '评论区买家图：三平台以上都没实现', w: '评论区', who: '程序员', cls: 'red' },
  { t: `宏观 100 站里 ${cnt('受阻') + cnt('待适配')} 站受阻 / 待适配：逐站适配或换来源`, w: '宏观 100 站', who: '程序员', cls: 'red' },
  { t: '爱回收、Bookoff 不在已跑通的样本里：要单独适配（回收价 / 日本二手价口径分开）', w: '宏观 100 站', who: '程序员 + 你', cls: 'red' },
  { t: '虚拟：榜单需求信号、线索池（Grok 产物）、供货同行 / 群台账', w: '虚拟选品', who: '程序员', cls: 'red' },
  { t: '选品状态、派给业务员要后端保存（现在页面标记不保存）', w: '实物选品', who: '程序员', cls: 'amb' }])
</script>

<style scoped>
.sc { padding: 18px 28px 64px; max-width: 1560px; width: 100%; min-width: 0; box-sizing: border-box; }

/* 单行聚焦页头 */
.sc-head { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 12px; }
.sc-title { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.sc-title h1 { font-size: 26px; margin: 0; letter-spacing: -.02em; display: inline-flex; align-items: center; gap: 6px; }
.sc-count { font-size: 13px; color: var(--mute); }

.sc-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sc-search { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 11px; border: 1px solid var(--line); border-radius: 10px; background: var(--soft); color: var(--mute); }
.sc-search input { border: none; background: transparent; color: var(--ink); font-size: 13px; width: 195px; outline: none; }
.sc-seg { display: inline-flex; background: var(--soft); padding: 3px; border-radius: 10px; border: 1px solid var(--line); }
.sc-seg button { height: 26px; padding: 0 10px; border-radius: 7px; font-size: 12.5px; font-weight: 700; color: var(--ink2); background: transparent; white-space: nowrap; }
.sc-seg button.on { background: var(--panel); color: var(--ink); box-shadow: var(--sh); }

.sc-menu-wrap { position: relative; }
.sc-more-btn { height: 34px; padding: 0 12px; border-radius: 10px; background: var(--soft); border: 1px solid var(--line); color: var(--ink); font-weight: 700; font-size: 13px; white-space: nowrap; }
.sc-more-btn.on { border-color: var(--acc); color: var(--acc); }
.sc-popover { position: absolute; right: 0; top: 40px; width: 210px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--sh); padding: 6px; display: grid; gap: 2px; z-index: 40; }
.sc-popover button { text-align: left; padding: 8px 10px; border-radius: 8px; background: transparent; color: var(--ink); font-size: 13px; font-weight: 600; }
.sc-popover button:hover { background: var(--soft); }

.dual-caliber { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; margin: 4px 0 14px; }
.dc-box { background: var(--panel); border-radius: 14px; padding: 12px 16px; box-shadow: var(--sh); display: grid; gap: 5px; border-left: 4px solid var(--acc); }
.dc-box.macro { border-left-color: var(--amb); }
.dc-box.cn { border-left-color: var(--grn); }
.dc-box b { font-size: 14.5px; }
.dc-box p { margin: 0; font-size: 12.5px; color: var(--mute); line-height: 1.55; }

.tabs-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 12px; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.tabs button { height: 32px; padding: 0 13px; border-radius: 10px; background: var(--soft); font-weight: 700; font-size: 13px; color: var(--ink2); display: inline-flex; gap: 6px; align-items: center; }
.tabs button.on { background: var(--acc); color: #fff; }
.tabs em { font-style: normal; font-size: 12px; opacity: .82; }

/* 粗视角 (12 板块 / 6 宏观源站群) & 细视角 (100 大类) 配图卡片墙 */
.vg-wrap { display: grid; gap: 14px; min-width: 0; width: 100%; }
.vg-cat-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.vt-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(248px, 1fr)); gap: 16px; min-width: 0; width: 100%; }
.vt-cat-card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; box-shadow: var(--sh); display: grid; grid-template-rows: auto 1fr; cursor: pointer; transition: transform .15s ease, border-color .15s ease; min-width: 0; }
.vt-cat-card:hover { transform: translateY(-2px); border-color: var(--acc); }
.vt-cat-cover { position: relative; aspect-ratio: 16 / 10; background: #141926; overflow: hidden; }
.vt-cat-img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s ease; }
.vt-cat-card:hover .vt-cat-img { transform: scale(1.03); }
.vt-cat-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10, 14, 24, .2) 0%, rgba(10, 14, 24, 0) 45%, rgba(10, 14, 24, .75) 100%); pointer-events: none; }
.vt-cat-cnt { position: absolute; top: 9px; left: 9px; padding: 3px 9px; border-radius: 999px; background: rgba(15, 20, 32, .74); backdrop-filter: blur(6px); color: #f8fafc; font-size: 11px; font-weight: 700; border: 1px solid rgba(255, 255, 255, .14); }
.vt-cat-dom-tag { position: absolute; top: 9px; right: 9px; padding: 3px 8px; border-radius: 999px; background: rgba(15, 20, 32, .68); backdrop-filter: blur(6px); color: #e2e8f0; font-size: 11px; font-weight: 600; border: 1px solid rgba(255, 255, 255, .14); }
.vt-cat-logos { position: absolute; left: 10px; bottom: 10px; display: flex; align-items: center; gap: 6px; }
.vt-mini-logo { width: 24px; height: 24px; border-radius: 7px; background: #fff; box-shadow: 0 2px 6px rgba(0, 0, 0, .28); padding: 3px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.vt-mini-logo img { width: 100%; height: 100%; object-fit: contain; display: block; }
.vt-mini-logo span { font-size: 10px; font-weight: 800; color: #3b5bdb; }
.vt-cat-body { padding: 12px 14px 13px; display: grid; gap: 5px; align-content: space-between; min-width: 0; }
.vt-cat-body h4 { margin: 0; font-size: 15px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vt-cat-scale { margin: 0; font-size: 12.5px; color: var(--mute); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vt-fine-subs { margin: 0; font-size: 12px; color: var(--mute); line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 34px; }
.vt-cat-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--ink2); padding-top: 4px; border-top: 1px dashed var(--line); }
.vt-cat-foot > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }

/* 精细子类芯片行 */
.vt-sub-row { display: flex; gap: 6px; flex-wrap: wrap; }
.vt-sub-chip { font-size: 12px; padding: 4px 10px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); color: var(--ink2); font-weight: 600; cursor: pointer; transition: border-color .15s ease, color .15s ease, background .15s ease; }
.vt-sub-chip:hover { border-color: var(--acc); color: var(--acc); background: var(--acc-soft); }

/* 上级图文缩略切换栏 */
.vg-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-width: 0; width: 100%; }
.vg-tracks { display: flex; gap: 6px; flex-wrap: nowrap; flex: 1 1 0; min-width: 0; overflow-x: auto; padding-bottom: 3px; scrollbar-width: thin; }
.vg-tracks button { flex: 0 0 auto; height: 32px; padding: 0 11px 0 6px; border-radius: 999px; background: var(--soft); border: 1px solid var(--line); font-size: 12.5px; font-weight: 600; color: var(--ink2); display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.vg-tracks button.vg-back-btn { padding: 0 12px; background: var(--panel); color: var(--ink); }
.vg-tracks button:not(.vg-back-btn):nth-child(2) { padding: 0 12px; }
.vg-tracks button.on { background: var(--acc-soft); border-color: var(--acc); color: var(--acc); }
.vg-t-thumb { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; flex-shrink: 0; border: 1px solid rgba(255, 255, 255, .15); }
.vg-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.vg-dim-select { height: 30px; border: 1px solid var(--line); border-radius: 10px; padding: 0 10px; background: var(--soft); color: var(--ink); font-size: 12.5px; font-weight: 600; }

/* 4 列 16:10 具体大站 & 宏观100站 & 榜单 Gallery 卡片墙 */
.vg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(248px, 1fr)); gap: 16px; min-width: 0; width: 100%; }
.vg-card { background: var(--panel); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; box-shadow: var(--sh); display: grid; grid-template-rows: auto 1fr; cursor: pointer; transition: transform .15s ease, border-color .15s ease; min-width: 0; }
.vg-card:hover { transform: translateY(-2px); border-color: var(--acc); }
.rg-card { cursor: default; }

.vg-cover { position: relative; aspect-ratio: 16 / 10; background: linear-gradient(145deg, var(--soft), var(--acc-soft)); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.vg-cover.cn { background: linear-gradient(145deg, var(--soft), rgba(34, 197, 94, .11)); }
.vg-corner { position: absolute; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: var(--panel); color: var(--ink2); border: 1px solid var(--line); display: inline-flex; align-items: center; gap: 5px; }
.vg-corner.tl { top: 8px; left: 8px; }
.vg-corner.tr { top: 8px; right: 8px; }
.vg-corner.bl { bottom: 8px; left: 8px; }
.vg-corner .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--mute); }
.vg-corner.grn .dot { background: #22c55e; }
.vg-corner.amb .dot { background: #eab308; }
.vg-corner.red .dot { background: #ef4444; }

.vg-center { display: flex; flex-direction: column; align-items: center; gap: 7px; padding-top: 10px; }
.vg-logo-box { width: 56px; height: 56px; border-radius: 14px; background: #fff; box-shadow: 0 4px 12px rgba(15, 23, 42, .12); display: flex; align-items: center; justify-content: center; padding: 8px; box-sizing: border-box; flex-shrink: 0; }
.vg-logo-box.lg { width: 64px; height: 64px; border-radius: 16px; }
.vg-logo-box img { width: 100%; height: 100%; object-fit: contain; display: block; }
.vg-mono { font-size: 18px; font-weight: 800; color: #3b5bdb; letter-spacing: -.02em; }
.vg-host { font-size: 11.5px; color: var(--mute); font-weight: 600; max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.vg-body { padding: 12px 14px 14px; display: grid; gap: 6px; align-content: space-between; min-width: 0; }
.vg-body h4 { margin: 0; font-size: 15px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vg-scope { margin: 0; font-size: 12.5px; color: var(--mute); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 37px; }
.vg-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--ink2); padding-top: 4px; border-top: 1px dashed var(--line); }
.vg-more { color: var(--acc); font-weight: 700; text-decoration: none; white-space: nowrap; }
.vg-more:hover { text-decoration: underline; }

/* 横幅与分区 */
.vg-track-banner { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; min-width: 0; }
.vg-tb-left { display: flex; align-items: center; gap: 12px; flex: 1 1 360px; min-width: 0; }
.vg-tb-img { width: 60px; height: 38px; border-radius: 8px; object-fit: cover; flex-shrink: 0; border: 1px solid var(--line); }
.vg-sec { display: grid; gap: 10px; min-width: 0; }
.vg-sec-hd { margin: 0; font-size: 15.5px; display: flex; align-items: baseline; gap: 8px; }
.vg-sec-hd small { font-weight: 500; font-size: 12.5px; color: var(--mute); }
.vg-empty { padding: 36px; text-align: center; color: var(--mute); }

/* 右侧详情抽屉 */
.vg-drawer-mask { position: fixed; inset: 0; background: rgba(15, 20, 32, .45); z-index: 60; display: flex; justify-content: flex-end; }
.vg-drawer { width: min(500px, 100vw); height: 100%; background: var(--panel); border-left: 1px solid var(--line); padding: 22px 24px; box-sizing: border-box; display: grid; grid-template-rows: auto auto 1fr auto; gap: 16px; overflow-y: auto; box-shadow: -8px 0 32px rgba(0, 0, 0, .2); }
.vg-dr-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.vg-dr-id { display: flex; gap: 14px; align-items: center; }
.vg-dr-id h3 { margin: 0 0 6px; font-size: 18px; }
.vg-dr-tags { display: flex; gap: 6px; flex-wrap: wrap; }
.vg-dr-visit { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 12px; background: var(--soft); border-radius: 12px; border: 1px solid var(--line); }
.vg-dr-blocks { display: grid; gap: 10px; align-content: start; }
.vg-dr-blk { background: var(--soft); border-radius: 12px; padding: 12px 14px; display: grid; gap: 4px; }
.vg-dr-blk.cn { border-left: 4px solid var(--amb); }
.vg-dr-blk b { font-size: 13px; color: var(--ink); }
.vg-dr-blk p { margin: 0; font-size: 13px; color: var(--ink2); line-height: 1.6; word-break: break-word; }
.vg-dr-foot { padding-top: 10px; border-top: 1px solid var(--line); display: flex; justify-content: flex-end; }

/* 表格与弹窗 */
.vt-tbl-wrap { overflow-x: auto; }
.vt-all-tbl td small { word-break: break-all; }
.vt-tr-click { cursor: pointer; }
.vt-tr-click:hover td { background: var(--soft); }
.vt-link { font-weight: 700; color: var(--acc); }

.vt-mask { position: fixed; inset: 0; background: rgba(15, 20, 32, .52); z-index: 70; display: flex; align-items: center; justify-content: center; padding: 24px; }
.vt-modal { width: min(760px, 100%); max-height: 90vh; overflow-y: auto; padding: 20px 22px; display: grid; gap: 14px; }
.vt-m-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.vt-m-head h3 { margin: 0 0 4px; font-size: 18px; }
.vt-m-head p { margin: 0; }
.vt-m-cfg { display: grid; gap: 10px; background: var(--soft); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; }
.vt-m-row { display: grid; gap: 6px; font-size: 13.5px; }
.vt-m-row label { font-weight: 600; color: var(--ink); }
.vt-cnt-opts { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.vt-num-in { width: 110px; height: 30px; border: 1px solid var(--line); border-radius: 8px; padding: 0 8px; background: var(--panel); color: var(--ink); }
.vt-text-in { height: 34px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--panel); color: var(--ink); width: 100%; box-sizing: border-box; }
.vt-chk { display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 500 !important; }
.vt-prompt-box { width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; background: var(--soft); color: var(--ink); font-family: inherit; font-size: 13px; line-height: 1.65; resize: vertical; }
.vt-m-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.vt-form { display: grid; gap: 10px; }
.vt-form label { display: grid; gap: 4px; font-size: 13px; font-weight: 600; color: var(--ink2); }
.vt-form input, .vt-form select { height: 34px; border: 1px solid var(--line); border-radius: 8px; padding: 0 10px; background: var(--soft); color: var(--ink); font-size: 13.5px; }
.vt-err { margin: 0; color: var(--red-ink); font-size: 13px; font-weight: 600; }

/* 辅助样式 */
.flt { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 4px 0 10px; }
.flt button { height: 28px; padding: 0 12px; border-radius: 999px; background: var(--soft); font-weight: 600; font-size: 13px; color: var(--ink2); }
.flt button.on { background: var(--acc-soft); color: var(--acc); }
.named { margin-bottom: 14px; display: grid; gap: 6px; }
.nm { display: flex; gap: 10px; align-items: baseline; font-size: 14px; flex-wrap: wrap; }
.tbl { width: 100%; border-collapse: collapse; font-size: 13.5px; background: var(--panel); border-radius: 16px; overflow: hidden; }
.tbl th { text-align: left; padding: 10px 12px; color: var(--mute); font-size: 12.5px; background: var(--soft); }
.tbl td { padding: 9px 12px; border-top: 1px solid var(--line); vertical-align: top; }
.tbl td small { display: block; color: var(--mute); font-size: 11.5px; }
.nt { color: var(--ink2); line-height: 1.6; max-width: 520px; }
.kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin: 12px 0; }
.kp { background: var(--panel); border-radius: 16px; padding: 14px 16px; display: grid; gap: 2px; box-shadow: var(--sh); }
.kp span { color: var(--mute); font-size: 13px; }
.kp b { font-size: 34px; color: var(--mute); }
.kp small { color: var(--mute); font-size: 12px; }
.roles { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 12px; }
.lg2 { width: 20px; height: 20px; object-fit: contain; vertical-align: middle; margin-right: 8px; border-radius: 4px; }
.sm { font-size: 12.5px; }
</style>
