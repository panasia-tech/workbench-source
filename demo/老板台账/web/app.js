/* 锚点中控 · 老板全量台账（桌面版 v2：思维导图目录 + ?气泡解释系统 + 全局折叠降噪） */
(function () {
  "use strict";

  // ==================== 1. 全站名词解释 & 衍生业务逻辑词典 ====================
  const TIP_DICT = {
    mindmap_arch: {
      cat: "全局拓扑逻辑",
      title: "全景思维导图（目录式层层穿透）",
      def: "将「签约委托客户 → 受托营业执照主体 → 税局/年报/企业支付宝/各托管账号」及底层「家宽IP/手机卡/托管设备集群」按树状分支组织，默认折叠非紧急分支。",
      logic: [
        "顶层按【签约委托客户】隔离建档（管理运营公司代管运维，客户独立主体独立核算），每本【营业执照主体】承载约 3~4 家受托店铺；",
        "每个营业执照衍生出独立的税务局登记、工商年报，以及严禁跨执照混用的企业支付宝闭环；",
        "点击任意节点的「+数字」即可逐层展开子目录，点击节点名称直接呼出右侧详情抽屉。"
      ],
      guard: "全局搜索框输入关键词时，所有匹配的折叠分支将自动展开。"
    },
    entity_4shop: {
      cat: "受托主体隔离逻辑",
      title: "受托主体与店铺独立隔离（每 3~4 店 1 执照）",
      def: "每位签约委托客户名下的营业执照均由客户依法设立，委托泛亚托管运营；单本执照承载约 3~4 家受托网店，严禁跨客户/跨主体资金与账务混同。",
      logic: [
        "平台风控物理隔离：单一委托主体受限不影响其余受托客户的店铺运营；",
        "财税独立核算：每本受托执照单独建档电子税务局与增值税申报水位，严禁任何跨主体开票或拆单行为；",
        "衍生运维义务：本运营公司须同步跟踪受托主体的电子税局申报与工商年报提醒，防止遗漏导致客户账户受限。"
      ],
      guard: "系统强制将营业执照与税务登记、工商年报 1:1 独立建档。"
    },
    tax_30w: {
      cat: "财税衍生逻辑",
      title: "受托主体季度 30 万法定申报阈值预警",
      def: "小规模纳税人按季 30 万元销售额为现行增值税关键法定申报节点，超线须按规定计税或评估转登记。",
      logic: [
        "本管理运营公司仅提供受托财税水位监测预警，不做任何跨主体拆单开票或避税操作；",
        "当台账监测到某委托主体季度销售额达法定阈值的 80%（24万元）时自动亮黄灯，提前提醒该委托客户及其代账会计做好纳税申报、税金预留或一般纳税人评估。"
      ],
      guard: "办税手机号同步纳入号码关联索引，换卡前强制预警防收不到税局验证码。"
    },
    annual_report: {
      cat: "工商合规逻辑",
      title: "市场监管局年度报告公示",
      def: "每年 1 月 1 日至 6 月 30 日，每本营业执照均须在国家企业信用信息公示系统完成上一年度年报。",
      logic: [
        "衍生连锁风险：只要有 1 本执照逾期未年报被列入「经营异常名录」，企业支付宝与闲鱼/抖店/微信小店后台会自动巡检冻结收款与提现功能。"
      ],
      guard: "台账独立追踪 4 本执照各自的联络员备案手机与公示回执。"
    },
    master_3in1: {
      cat: "资金与归集逻辑",
      title: "同执照归集主资金池（「资金管家」vs 有限公司 API 转账）",
      def: "同一营业执照下的多个支付宝账户，先汇总到唯一的「主资金蓄水池」，再统一对外因公付款。个体户与有限公司的归集工具不同：",
      logic: [
        "有限公司（支持 API 转账）：可在支付宝开放平台开通转账 API，实现同主体收款自动划转归集；",
        "个体工商户（无 API 转账权限）：通过支付宝商家平台（b.alipay.com）「资金管家 → 账户集管理 / 资金调拨」把同营业执照多个收款户的钱汇到 1 个主账户里，再开通因公支付。"
      ],
      guard: "数据库唯一部分索引 + 触发器双重锁死：每张营业执照最多设 1 个主资金池，个体户选 API 转账当场拦截。"
    },
    corporate_pay: {
      cat: "实物采购与税法红线",
      title: "因公支付 + 个人采购支付宝配额（2个 / 60岁以上3个）",
      def: "实物商品业务才拆「个人采购 + 销售收款」资金链路：同执照主资金池开通「因公支付」后，授权绑定到客户本人的个人支付宝账户直接采购扣款。",
      logic: [
        "为什么要拆实物采购号：虚拟卡券与服务类直接按店配置即可；实物商品进货频次高、电商采购需走个人买货号，开通「因公支付」后采购款实时从同营业执照主资金池扣钱，采购号自己余额可保持 0 元；",
        "个人支付宝配额规则：1 张身份证最多认证 3 个个人支付宝。未满 60 岁客户留 1 个日常自用，可出 2 个专职采购；60 岁以上客户最多可配 3 个个人支付宝做实物采购；",
        "严禁跨营业执照扣款：A 营业执照的主资金池绝不能给 B 营业执照的采购号代付。"
      ],
      guard: "后端校验营业执照同主体 + 客户年龄配额上限（<60岁限2个，60岁及以上限3个），超额即拦截。"
    },
    buy_sell_split: {
      cat: "风控与账务隔离",
      title: "采购号 vs 销售号严格互斥（严禁既买又卖）",
      def: "尤其是实物商品业务，必须把「进货采购用的个人/专用支付宝」与「店铺卖货收款的企业支付宝」彻底分开，绝不允许同一账号既买货又卖货。",
      logic: [
        "账务清晰：进项采购支出（个人采购户走因公支付扣主池）与销项卖货回款（企业销售户经资金管家或API汇入主池）分户核算；",
        "防平台风控：同一支付宝或电商号既大额高频买货又同号开店收款，极易触发平台异常交易模型。"
      ],
      guard: "销售店铺绑定采购支付宝、或采购号绑定销售支付宝均会被系统当场拦截。"
    },
    alipay_bill_ledger: {
      cat: "对账衍生逻辑",
      title: "多账户支付宝账单与因公代扣流水",
      def: "统一归集 14+ 个企业支付宝的销售结算入账与因公支付代扣支出明细。",
      logic: [
        "因公支付会产生两条关联视角：采购子号的「交易订单记录」与主资金号的「因公代扣资金流水」，台账将其合并穿透，避免重复记支出。"
      ],
      guard: "支持同一天导入/登记任意多个支付宝账户流水，无单文件覆盖冲突。"
    },
    virtual_matrix: {
      cat: "全平台业务架构",
      title: "13 类虚拟产品账号与小店分工",
      def: "围绕虚拟卡券/权益产品构建「采购端 + 社媒引流端 + 多平台小店销售端」完整闭环。",
      logic: [
        "采购端（买卡券囤券）：大众点评、抖音、抖省省、闲鱼采购号、淘宝采购号、京东采购号；",
        "销售端（开店变现）：闲鱼(14店)、淘宝网店、京东网店、微信小店、小红书小店、抖店；",
        "社媒引流端：小红书营销号、微信个人/企微号（种草并导流至对应小店成交）。"
      ],
      guard: "每个业务账号均强制关联到具体手机号、家宽代理 IP 与收付链路。"
    },
    social_lead: {
      cat: "社媒导流逻辑",
      title: "社媒营销号 → 私域/小店导流闭环",
      def: "小红书种草号与微信号本身不直接挂收款支付宝卖货，而是将公域流量导入关联的小红书小店或微信小店。",
      logic: [
        "实现「内容种草号」与「交易履约小店」解耦：即使前端种草笔记限流，也不会影响后端持牌小店的商品与资金安全。"
      ],
      guard: "台账专门记录社媒号的导流目标小店，断链一目了然。"
    },
    proxy_reuse: {
      cat: "网络防关联核心",
      title: "¥10/月家宽代理「1 家宽 = 1 浏览器窗口 · 窗内可跨平台各1店」",
      def: "全面停用「1根宽带跑3家闲鱼」旧做法，统一遵循：1 条 ¥10/月静态住宅家宽代理 IP 只绑定 1 个 AdsPower 浏览器窗口（1:1 独占）。",
      logic: [
        "1 家宽 = 1 浏览器窗口：1 条家宽返代 IP 只能给 1 个 AdsPower 浏览器窗口使用，绝不让 2 个窗口共用 1 条家宽；",
        "窗口内可放不同平台多店：在这 1 个浏览器窗口内，可以登录淘宝、小红书、闲鱼、微信小店、抖音等【不同平台】各 1 家店（不同平台风控体系互相独立）；",
        "同平台严禁多店：同一条家宽/同一个窗口内绝不能放 2 家闲鱼或 2 家同平台店铺，否则平台直接判定关联封号。"
      ],
      guard: "数据库唯一索引 UNIQUE(proxy_ip_id) 一宽带一窗口 + UNIQUE(proxy_ip_id, platform) 同平台独占双重硬阻断。"
    },
    proxy_anti_direct: {
      cat: "高危防团灭保护",
      title: "在用家宽代理防误删 / 防直连保护",
      def: "当某条家宽代理仍绑定 AdsPower 浏览器窗口或在用平台账号时，禁止直接删除。",
      logic: [
        "衍生灾难场景：若误删代理配置导致指纹浏览器回退使用办公室本机真实公网 IP，同一台电脑上的十几个店铺会瞬间暴露在同一 IP 下引发批量封店。"
      ],
      guard: "必须先将关联窗口换绑至新家宽 IP 后，旧代理才允许退役删除。"
    },
    adspower_bind: {
      cat: "浏览器环境隔离",
      title: "1 家宽 1 专窗 ↔ 宿主机 ↔ 窗内多平台",
      def: "每个 AdsPower 浏览器环境窗口 1:1 独占绑定 1 条家宽返代 IP，窗口内可经营淘宝/小红书/闲鱼等不同平台各 1 家店。",
      logic: [
        "电脑宿主机集中承载多个隔离窗口，不同客户主体、销售与采购/社媒窗口严格物理隔离；严禁 2 个浏览器窗口共用同一条家宽，也严禁同窗/同 IP 登 2 家同平台店。"
      ],
      guard: "新增或修改 AdsPower 窗口时硬校验家宽 1:1 独占；平台账号绑定窗口时自动同步继承该窗口唯一家宽 IP。"
    },
    sim_1m4s: {
      cat: "号卡配额与只充主号",
      title: "运营商「一主 4 副」配额 · 主副号只需充主号",
      def: "工信部与三大运营商规定：同一身份证在单一运营商名下最多实名 5 张卡（1 张主卡 + 最多 4 张副卡）；整套主副号共用主号话费池，只需给主号充话费，副卡不用单独充值。",
      logic: [
        "为什么实际办不出 5 张：委托客户法人名下平时自己已在用 1~2 张个人卡，只能新开「5 - 原有个人卡」张受托主副卡（例如 1 主 3 副）；超出配额需改用第三方授权合约卡；",
        "一主 4 副怎么交话费：副卡月租（通常 ¥10/月）自动从主号账户扣除，副卡无独立余额、不需要分别充值；只要主号不断费，整组主副卡同时正常收发验证码。"
      ],
      guard: "系统强制校验每张主卡最多带 4 张同运营商同实名人的副卡；副卡入口禁止直接记充值流水，一键引导跳至主号充值。"
    },
    external_sim: {
      cat: "换绑防失联逻辑",
      title: "第三方授权合约卡 & 到期一键批量换绑",
      def: "委托客户实名卡槽满额后，通过正规通信授权协议接入的第三方合约卡，通常带有 6~12 个月合约期，到期需配合客户退卡或换绑。",
      logic: [
        "衍生高危痛点：1 张手机号往往同时绑着税务局、企业支付宝、微信、小红书、闲鱼等五六个核心账号；",
        "若合约到期直接停机弃卡而漏改某几个平台的绑定手机，后续触发二次短信验证时账号将彻底死锁无法找回！"
      ],
      guard: "提前 30 天亮橙色倒计时预警，并在号码详情抽屉提供 N:N 全量关联清单与「一键换绑迁移」。"
    },
    sim_fee_oa: {
      cat: "话费与OA预留",
      title: "只充主号话费池 vs 独立卡计费 & OA 预留",
      def: "全量纳管每张手机卡的月租、出账日及话费余额；「一主 4 副」的副卡随主号自动扣费，平时只盯主号和独立外部卡充值即可。",
      logic: [
        "一主 4 副中，主号按「主号月租 + 名下全部副卡月租之和」计算低余额预警线，副卡共享主号池、不再单独飘红重复告警；",
        "第三方授权合约卡各自独立核算余额；目前已预留审批单号字段，后续无缝直连钉钉/OA 自动充值流程。"
      ],
      guard: "主号与独立卡支持随时登记充值；副卡若误点充值会拦截并直接跳去对应主号充值。"
    },
    device_isolation: {
      cat: "真机硬件隔离",
      title: "实体设备物理隔离（销售机 vs 采购专机）",
      def: "App 端强风控平台（闲鱼、大众点评、抖音、微信、小红书）运行在独立实体手机上，严格区分销售工作机与采购买券专机。",
      logic: [
        "App 会读取手机底层 IMEI、OAID、蓝牙/Wi-Fi 列表及插卡信息；",
        "将 12 台销售手机与 2 台采购手机物理分开，可彻底避免「买低价卡券号」与「高客单卖货店」在同一部手机上产生硬件级关联。"
      ],
      guard: "台账精确到每部手机的双卡槽（卡槽1/卡槽2）实插号码与保管工位。"
    },
    vault_2fa: {
      cat: "零信任密码安全",
      title: "iPhone 扫码 (Passkey) & Authenticator 动态口令解锁",
      def: "全量密码保险箱采用银行级二次验证（Step-Up 2FA）：进入台账默认上锁，仅当老板本人用 iPhone 扫码刷 Face ID 或输入 6 位 30 秒动态码后，才在服务端内存签发 15 分钟短期解锁令牌。",
      logic: [
        "方式一（Authenticator / iPhone自带密码App）：基于 RFC 6238 标准 otpauth 二维码，支持用 iPhone 原生相机扫码存入系统「密码」App 或 Google / Microsoft Authenticator，离线每 30 秒生成 6 位动态验证码；",
        "方式二（iPhone 扫码刷 Face ID / Mac 指纹 Passkey）：基于 W3C WebAuthn 通行密钥标准，点击后唤起苹果官方跨设备验证二维码，iPhone 相机扫码并刷脸确认即可解锁（Mac 本机亦可直接按 Touch ID 秒开）；",
        "满 15 分钟自动过期或点击顶栏「立即上锁」后，内存令牌与页面已解密缓存瞬间清零。"
      ],
      guard: "连续输错 8 次触发 5 分钟防暴力破解锁定；每次解锁、显密与复制均实时写入不可篡改审计日志。"
    },
    vault_envelope: {
      cat: "静态落盘加密",
      title: "认证加密落库（ENCv1）与单条按需解密",
      def: "所有电子税务局、工商年报、企业支付宝、13类平台店铺、AdsPower主控、家宽代理节点、真机锁屏与SIM服务密码均以独立随机盐认证加密密文存储，绝不明文落盘。",
      logic: [
        "防拖库与防抓包：即使数据库文件被拷贝，缺少独立主密钥（KEK）也无法还原任何密码；首屏 /api/bootstrap 永远只下发脱敏元数据，绝不批量返回明文；",
        "单条按需解密：仅在解锁期内点击某一条目的「显密」或「复制」时，才携带令牌请求 /api/vault/reveal 单条解密；",
        "内置子号 2FA 托管：针对抖店、微信小店、小红书小店及 AdsPower 总控号自带的 TOTP 种子，解锁后可直接在台账内代算当前 6 位验证码。"
      ],
      guard: "生产环境升级至 PostgreSQL 时直接平滑对接 AES-256-GCM 信封加密与 KMS 主密钥托管（详见交接规范文档）。"
    },
    account_finance_slot: {
      cat: "单账号财务预留逻辑",
      title: "每个账号独立财务结算、佣金与损益预留槽",
      def: "全量 33+ 个商业账号并非全部直连企业支付宝，系统为每一个账号独立预留了多通道清算路由、商户号、银行卡、费率、保证金原路退回与月度净毛利核算槽位。",
      logic: [
        "多清算通道路由：闲鱼/淘宝店走【企业支付宝直连(普通0.6%/鱼小铺1.6%)】；微信小店走【财付通商户号 mch_id → T+1银行卡】；抖店走【抖音/合众商户号】；小红书小店走【千帆钱包】；京东POP走【京东企业钱包】；采购专号走【因公支付直扣同主体主户】；海外采购预留【外币卡结算槽】；",
        "单店净毛利与提成基数：自动按「月销GMV - 售后退款 - 采购成本 - 平台佣金(bps)」预留净毛利计算口径，无缝衔接我方托管运营净毛利服务费/提成核算与受托主体按季 30 万申报水位监测；",
        "保证金防丢锚点：单独记录每家小店的保证金金额、原出资账户与账期冻结款，关店退保时严防退错卡或遗漏。"
      ],
      guard: "纯社媒引流号强制锁定为「纯引流零收付 (no_settlement)」，严禁配置收付款通道；所有账号均预留金蝶/ERP/钉钉OA科目映射码。"
    },
    refund_deposit_flow: {
      cat: "全周期对账预留",
      title: "因公退券原路冲回 & 店铺保证金进出流水",
      def: "资金账单流水除常规「销售入账」与「因公代扣」外，完整预留了采购退券冲回、销售售后退款、保证金缴纳与退保回款等 8 类资金流向。",
      logic: [
        "采购退券原路冲回（inflow_purchase_refund）：大众点评/抖音团购券若超时未核销自动退款，资金会穿透采购子号原路回充至同主体主资金号，必须冲减当月采购成本而非误计为销售收入；",
        "保证金往来隔离（outflow_deposit / inflow_deposit_return）：开店缴保与关店退保计入其他应收款，不混入经营损益，并支持直接挂载关联平台账号与 OA/ERP 凭证号。"
      ],
      guard: "底层 SQLite 与线上 PostgreSQL 迁移脚本均已同步预留全部 8 类流向枚举与单店关联外键。"
    },
    gap_radar: {
      cat: "缺口速览",
      title: "客户托管目标与开店缺口",
      def: "按客户需求对照现有店铺数，缺哪个直接建店开卖。前期准备合并为 1 步，允许直接挂单开卖。",
      logic: [
        "红灯=需要立刻处理（代理到期、账号异常等）；黄灯=待核对；绿灯=正常在售；",
        "支持直接创建开店任务并分配给员工，不设阻塞式前置审批。"
      ],
      guard: "现阶段以快速开卖为主，详细复盘与管理报表收在后期行政预留区。"
    },
    dual_track_gate: {
      cat: "5 步极速开店",
      title: "5 步极速开店闭环（当天挂网开卖）",
      def: "小团队要的是快速现金流：开店流程精简为「1. 准备资料（执照/身份证/手机号）→ 2. 开企业支付宝并绑卡 → 3. 开闲鱼/平台店铺认证 → 4. 绑 AdsPower 专窗与独享 IP → 5. 发第 1 个商品直接开卖」5 步极速闭环，取消跨轨硬锁与逐单前置审批。",
      logic: [
        "第 1 步：准备资料（执照/身份证/手机号），核对完即可直接开办；",
        "第 2~3 步：开企业支付宝并绑卡、完成闲鱼/平台店铺认证，不再因等待上游测试而卡死开店；",
        "第 4~5 步：绑 AdsPower 专窗与独享 IP 防关联，发第 1 个商品直接开卖收钱！历史 15 步/18 步细项已折叠为选看清单，不阻塞日常开店。"
      ],
      guard: "取消 Gate-1 / Gate-2 跨轨硬锁，支持勾选即完成；仅提醒同平台不要共用同一条 IP。"
    },
    adspower_blind_custody: {
      cat: "免明文密码联动",
      title: "密码库 ↔ AdsPower Authenticator 桥接 & 员工免明文托管",
      def: "全量密码与 RFC 6238 二次验证种子（fakey）由老板密码总库一键同步注入 AdsPower 指纹浏览器自动填充与内置 Authenticator，员工端全程零明文接触。",
      logic: [
        "服务端硬权限隔离：非老板角色调用 /api/vault/reveal 明文解密接口一律硬返回 HTTP 403 并记录越权审计；",
        "员工受限能力边界：员工仅能①一键拉起本人名下授权的 AdsPower 隔离专窗、②实时获取并复制 6 位 30 秒 Authenticator 动态码、③在开店新设密码时单向加密锁入总库（录入后员工自己也无法反查明文）。"
      ],
      guard: "员工离职或调岗只需在台账收回窗口/账号归属，无需全盘改密即可瞬间切断访问权。"
    },
    role_3portals: {
      cat: "三端业务流切分",
      title: "老板端 · 主管端 · 员工端 极速协同",
      def: "同一套底层数据库按角色切分为老板、主管、员工与总经办视图，高频主菜单保持在 5 项以内。",
      logic: [
        "👑 老板端：首页直看账号与店铺总览、5 步极速开店、设备与手机卡、密码与 AdsPower、资金与流水预留；",
        "🧭 主管端：直管账号与店铺总览、5 步极速开店、设备健康与企业支付宝进度，审核与编排移入后期行政预留；",
        "🛠 员工端（陈晓雯/赵宇/林婷/李航）：只看今日开店任务、开专窗拿验证码、有问题点这报备。"
      ],
      guard: "顶栏支持一键切换多端视角现场核验权限边界与协同流转。"
    },
    gov_isolation: {
      cat: "后期行政预留",
      title: "制度 / Wiki / KPI·OKR（后期行政与后台预留区）",
      def: "后期团队扩张后按需启用，现阶段不阻塞日常开店与发单。长篇正文与审批记录仅在后台预留区收纳，不影响一线快速上架和交付。",
      logic: [
        "界面隔离：资产与开店高频业务居首，各工作台 Wiki / 培训视频 / KPI·OKR 统一收进侧栏「后期行政与风控预留」折叠区；",
        "非阻塞原则：未补齐的 Wiki/视频或未走完的审批流，一律不拦截新开店铺和商品上架。"
      ],
      guard: "总经办与非开店业务主管在后端硬性屏蔽企业支付宝余额、税表、家宽代理、号卡与密码库数据。"
    },
    macpro_50_health: {
      cat: "算力与槽位防关联逻辑",
      title: "10 台 64GB DDR3 主机（Mac Pro 2013 / 戴尔·惠普·IBM 工作站）· 单机 50 账号巡检",
      def: "公司机房部署 10 台 DDR3 时代 64GB ECC 服务器与工作站（含 12核 Mac Pro 2013 垃圾桶、Dell Precision T7610、HP Z820、IBM System x3650 M4），按『1 台主机放 50 个账号』的标准建立 500 账号总容量池；员工前端配小米 12 Pro（业务员机）与华为 Mate 40（群控手机）。",
      logic: [
        "静态挂载硬红线（50 账号/台）：单台主机硬限挂载 ≤ 50 个业务账号（或指纹窗口槽位），一方面将单机硬盘故障/IP 污染的爆炸半径控制在 10% 以内，另一方面防止 Chromium Profile 缓存把 1TB SSD 撑爆；",
        "动态并发红线（64GB DDR3 内存防 Swap 抖动）：64GB 内存下每个打开的 Chromium 窗口约占 1.3~1.8GB，同时打开 ≤ 32 窗为安全区；若僵尸窗口不关导致内存冲破 85% 并触发 Swap 交换内存，会导致 SOCKS5 家宽隧道超时断连甚至页面崩溃；",
        "一键无损降载与真机双巡检：支持一键清理 Chromium 冗余图片/视频缓存并回收闲置窗口内存（100% 保留登录态 Cookie 与环境指纹），同时纳管 15 部小米 12 Pro / 华为 Mate 40 手机的插电防鼓包告警与 ADB 指纹锁死状态。"
      ],
      guard: "后端在新增 AdsPower 窗口或挂载新平台账号时自动核算目标宿主机已占槽位数，满 50 个槽位当场硬拦截并引导迁入空闲托管预备机柜！"
    },
    loc_corp_net_policy: {
      cat: "后期行政预留 · 定位与网络",
      title: "「物理定位 × 公司受控网 × 坐班/居家」巡检（后期按需启用）",
      def: "后期团队扩张后按需启用，现阶段不阻塞日常开店与发单。用于记录受控设备在司坐班连公司网、居家连 VPN 的运行状态。",
      logic: [
        "🟢 在司办公建议连公司有线内网或公司受控 Wi-Fi，防止误连陌生热点；",
        "🔵 OA 居家办公围栏审批属于后期团队扩张后按需启用项，现阶段取消居家办公 OA 前置审批阻塞；",
        "⚡ 巡检数据仅作后台参考与事后抽查，不影响员工打开专窗和日常发单。"
      ],
      guard: "后期团队扩张后按需启用，现阶段不阻塞日常开店与发单。"
    },
    asset_retire_guard: {
      cat: "后期行政预留 · 固定资产",
      title: "固定资产台账 & 退役防带卡提醒（后期三账合一按需启用）",
      def: "固定资产三账合一审批流属于后期团队扩张后按需启用，现阶段不阻塞日常开店与发单。主要记录 Mac Pro 与业务手机编号及当前插卡状态。",
      logic: [
        "看清硬件家底：10 台 64GB Mac Pro 与 15 部业务手机统一建档资产编号与保管人；",
        "防带号外流提醒：手机或电脑退役/转卖前，提醒先拔掉在用 SIM 卡并解绑店铺窗口，避免资产外流。"
      ],
      guard: "三账合一行政审批后期团队扩张后按需启用，现阶段不阻塞日常开店与发单。"
    },
    tutorial_ledger_cov: {
      cat: "按需实操教程",
      title: "教程与视频台账（按真实卡点按需补录）",
      def: "停止批量强推全节点录片，先跑出真单；员工在哪个实操点真卡壳，再针对性补 1 支 1 分钟实操短片。台账收在后期行政预留区供按需查阅。",
      logic: [
        "已有节点短视频保留可直接点播，未补录节点不影响员工走 5 步极速开店；",
        "涉外第三方参考教程持续保留「此内容未经过审查」提示。"
      ],
      guard: "先跑出真单再按卡点补录，严禁无视频就卡死业务上线。"
    },
    opening_center_rules: {
      cat: "多平台开店中心",
      title: "10 大平台手机防风控 · 单机装机统筹台账 · 单平台日开1号",
      def: "统一纳管淘宝、天猫、京东、拼多多、抖音电商、快手电商、小红书、转转、微信小店、闲鱼 10 大电商平台手机真机开店教程与最新主体开店上限。",
      logic: [
        "单机装机统筹台账：按每台手机（DEV-PH-01~15）实时跟踪 10 平台客户+商家 20 款双端软件是「已装 / 旧版待升 / 缺失 / 免装」，支持 USB 盘点及按缺口一键只补装缺包；",
        "双端离线装包：公司端先缓存 20 款最新 APK（单套约 3.8GB），通过小米/华为开启 USB 调试（小米开3开关/华为关监控ADB）批量线刷，百台省约 380GB 流量且零Wi-Fi同IP污染；",
        "真机 RPA + 单平台每日 1 号：本机 ADB/无障碍自动填表接码，遇扫脸/滑块自动停下交人工接管；无论个体/个人/有限公司，同手机同平台每天限注册 1 号（10 平台日开 10 店）。"
      ],
      guard: "发起天猫若未选有限公司、微信/抖店误选无照个人、或同手机/同法人当天同平台发第 2 单，后台自动拦截；全部沿用「一主4副只充主号」。"
    },
    virtual_center_rules: {
      cat: "国内虚拟生态统筹（阿奇索为主）",
      title: "阿奇索为主 · 其余站为辅 · 无自然曝光靠导流 · 小卡盟 ≤ ¥500",
      def: "区分于「开店中心」公域开店抓自然流量，「虚拟中心」以阿奇索 + 91卡券为主干（统管全司公域店铺自动发货），其余卡盟、商业发卡、自建站、爱发电与面包多均为辅助承接渠道；这些工具自身 0 自然曝光，只需统筹 1~2 套主枢纽承接外部引流。",
      logic: [
        "主干核心：公域店铺出单全部汇入「1 个阿奇索主号 + 1 个 91 卡券共享仓」，不拆分多号避免超卖与对账割裂；",
        "辅助补充：私域与自媒体引流单按需导入「ACG-Faka 自建主站」或爱发电/面包多（0 二清），商业 SaaS 仅做轻量托管备选；",
        "后台卡盟：亿乐/彩虹协议等中小卡盟仅作辅助补货源，单仓预存硬锁 ≤ ¥500、随用随充防跑路。"
      ],
      guard: "禁止无意义在商业发卡网/卡盟多开刷号；小卡盟预存超 ¥500 提交即被后台规则拦截。"
    },
    saas_center_rules: {
      cat: "外购软件与实验统筹",
      title: "外购 SaaS 复合计费 · 搬货 image2image 洗图 · API vs RPA 对照",
      def: "统一纳管妙手ERP/甩手搬货、image2image重绘、闲管家API、阿奇索复合消费、AdsPower与真机RPA群控、直播自动录屏等 16 款外部软件与算力池。",
      logic: [
        "复合计费算清账：阿奇索等 SaaS 不仅有基础订购费，还有鱼店长组件与奇豆/单量/AI洗图按量扣费；",
        "闲鱼不提前一棒子打死 API：当前 5 个号跑闲管家（¥200/号/年，百号年费 2 万）与 5 个实物 RPA 同台跑 14 天对照观测是否暗降权；",
        "两条硬铁律：搬货必须经过 image2image AI 重绘洗图才许上架；社媒（小红书/抖音/快手）绝对禁止接非官方 API。"
      ],
      guard: "在 SaaS 中心登记社媒群控工具若误选接入 API，系统直接硬拦截；全司搬货未洗图严禁上架。"
    },
    content_hub_rules: {
      cat: "双路线内容生成与分发",
      title: "授权搬运二创 + Agent 代码动画（赛马选优）直连抖快红与 MCN",
      def: "统一调度「路线 A · 外网/站内授权搬运二创」与「路线 B · Remotion / Manim / Playwright 代码生成动画 + 千问 Serena 配音」两条产能线，向抖店、快手小店、小红书小店及 MCN 供片。",
      logic: [
        "授权搬运必须先存授权类型与凭据编号/链接，二创换配音重剪后再发，禁止无证硬搬；",
        "代码动画保留「主用槽 + 备选槽 A/B」赛马机制，数据不佳一键切模板，耗时渲染全程后台异步执行；",
        "发帖只允许 5G 真机或本地模拟点击，严禁接非官方协议 API。"
      ],
      guard: "新建搬运线若未填授权凭据、或新建分发任务误选 API 发帖，后台直接阻断。"
    },
    mcn_private_rules: {
      cat: "MCN 矩阵与私域承接",
      title: "Twitter「油条」式三层流量金字塔 · 物理隔离 · 私域安全岛复购",
      def: "用「主 IP 旗舰号（品牌口碑 + 高客单）+ 垂直矩阵号（扩声带货）+ 引流先锋号/油条号（放量截流测钩子）」三层分工，将公域流量沉淀进企微、微信群、TG 及自建订阅站。",
      logic: [
        "引流先锋号属于低成本测试与截流资产，必须与主 IP 旗舰号 100% 物理隔离（独立手机或独立家宽窗）；",
        "所有 MCN 账号禁用第三方协议 API 发帖与评论；公域限流风险由私域承接池兜底复购。"
      ],
      guard: "先锋引流号严禁与主 IP 共用设备或宽带 IP；全矩阵禁用非官方 API。"
    }
  };

  // ==================== 2. 全局状态（默认精简折叠态 + 四端视角状态） ====================
  const state = {
    boot: null,
    viewerRole: "boss",    // "boss" | "gm_office" | "supervisor" | "employee"
    viewerStaff: "老板",
    supStaffChoice: "周安",
    empStaffChoice: "赵宇",

    view: "platforms",
    lpFilter: "ALL",
    search: "",
    masked: false,

    // 开店教程向导弹窗与员工动态码缓存
    activeWizardCaseId: null,
    activeWizardDetail: null,
    activeWizardStepCode: null,
    fastOnboardingChecks: (() => {
      try { return JSON.parse(localStorage.getItem("fast_onboarding_checks_v1") || "{}"); } catch (_) { return {}; }
    })(),
    empTotpCache: {},
    authorDraft: null,

    // 密码保险箱内存态（刷新或上锁即清空，绝不存 localStorage）
    vaultToken: null,
    vaultTimerSec: 0,
    vaultAuthMethod: "",
    vaultAuthTab: "totp", // "totp" | "passkey"
    revealedSecrets: {},  // { [credId]: decryptedSecretObj }

    // 主页思维导图状态（默认仅保留根节点一级总览，极简呼吸感）
    homeMode: "mindmap", // "mindmap" | "outline"
    mmExpanded: new Set(["root"]),

    // 各分页折叠面板开启集合（仅保留主视角/紧急告警展开，次要区块全部默认收起）
    openFolds: new Set([
      "ent:licenses",
      "ali_ent:ent-ljg-01",
      "fin_ent:ent-ljg-01",
      "plat_grp:xianyu",
      "px:alerts",
      "ads_host:dev-pc-01",
      "dev:violations",
      "sim:alerts",
      "vault:platform"
    ]),

    alipaySubTab: "accounts",
    alipayRole: "ALL",
    alipayEnt: "ALL",
    platGroupBy: "category", // "category" | "entity"
    platRole: "ALL",
    platCat: "ALL",
    netSubTab: "proxies",
    devTab: "all",
    simTab: "all",
    entTab: "licenses",
    vaultTab: "platform",
    viewDims: {},
    drillLogs: [],
  };

  const BOSS_NAV_ITEMS = [
    { key: "platforms", title: "账号矩阵" },
    { key: "store_directory", title: "店铺大全" },
    { key: "opening_center", title: "开店中心" },
    { key: "virtual_center", title: "虚拟中心" },
    { key: "saas_center", title: "SaaS中心" },
    { key: "content_hub", title: "内容分发" },
    { key: "mcn_private", title: "MCN私域" },
    { key: "onboarding_hub", title: "极速开店" },
    { key: "overview", title: "全景导图" },
    { key: "alipay", title: "资金账户" },
    { key: "entities", title: "执照税务" },
    { key: "network_ads", title: "家宽代理" },
    { key: "ads_device_health", title: "主机监控" },
    { key: "devices", title: "设备号卡" },
    { key: "sims", title: "号卡话费" },
    { key: "vault", title: "密码专窗" },
    { key: "guardrails", title: "风控实测" },
    { key: "tutorial_ledger", title: "教程台账" },
    { key: "manual", title: "说明书" },
  ];

  const BOSS_RESERVE_NAV_ITEMS = [];

  const GM_NAV_ITEMS = [
    { key: "gov_hub", title: "制度总览" },
    { key: "gov_kpi_okr", title: "考核标准" },
    { key: "gov_wiki_video", title: "文档视频" },
    { key: "tutorial_ledger", title: "教程汇总" },
    { key: "manual", title: "说明书" },
  ];

  const GM_RESERVE_NAV_ITEMS = [];

  const SUP_NAV_ITEMS = [
    { key: "platforms", title: "账号矩阵" },
    { key: "store_directory", title: "店铺大全" },
    { key: "opening_center", title: "开店中心" },
    { key: "virtual_center", title: "虚拟中心" },
    { key: "saas_center", title: "SaaS中心" },
    { key: "content_hub", title: "内容分发" },
    { key: "mcn_private", title: "MCN私域" },
    { key: "onboarding_hub", title: "极速开店" },
    { key: "ads_device_health", title: "主机监控" },
    { key: "alipay", title: "资金账户" },
    { key: "sup_authoring", title: "编排教程" },
    { key: "sup_dispatch", title: "任务派发" },
    { key: "gov_sup_my", title: "本台规范" },
    { key: "tutorial_ledger", title: "教程台账" },
    { key: "manual", title: "说明书" },
  ];

  const SUP_RESERVE_NAV_ITEMS = [];

  const OTHER_SUP_NAV_ITEMS = [
    { key: "gov_sup_published", title: "现行标准" },
    { key: "gov_sup_my", title: "待补规范" },
    { key: "tutorial_ledger", title: "教程台账" },
    { key: "manual", title: "说明书" },
  ];

  const OTHER_SUP_RESERVE_NAV_ITEMS = [];

  const EMP_NAV_ITEMS = [
    { key: "emp_tasks", title: "今日开店" },
    { key: "opening_center", title: "开店中心" },
    { key: "virtual_center", title: "虚拟中心" },
    { key: "saas_center", title: "SaaS中心" },
    { key: "content_hub", title: "内容分发" },
    { key: "mcn_private", title: "MCN私域" },
    { key: "emp_adspower", title: "专窗领码" },
    { key: "emp_anomalies", title: "问题报备" },
    { key: "tutorial_ledger", title: "操作视频" },
    { key: "manual", title: "说明书" },
  ];

  const EMP_RESERVE_NAV_ITEMS = [];

  function navSvg(key) {
    const ic = {
      platforms: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
      store_directory: '<path d="M2.5 5.8L3.6 2.8h8.8l1.1 3v1.1a1.6 1.6 0 01-3.2 0 1.6 1.6 0 01-3.2 0 1.6 1.6 0 01-3.2 0 1.6 1.6 0 01-1.4.8V5.8z"/><path d="M3.5 8.5v4.7h9V8.5"/>',
      opening_center: '<path d="M8 1.8l5.2 2.8v6.8L8 14.2 2.8 11.4V4.6L8 1.8z"/><path d="M8 5.2v5.6M5.2 8h5.6"/>',
      virtual_center: '<rect x="2" y="3.2" width="12" height="9.6" rx="1.6"/><path d="M2 6.8h12"/><path d="M5.2 10h2.8"/>',
      saas_center: '<rect x="2.2" y="2.2" width="5" height="5" rx="1"/><rect x="8.8" y="2.2" width="5" height="5" rx="1"/><rect x="2.2" y="8.8" width="5" height="5" rx="1"/><path d="M9 11.3h4.6M11.3 9v4.6"/>',
      content_hub: '<rect x="2" y="3" width="12" height="10" rx="1.8"/><path d="M6.5 6l4 2-4 2V6z"/>',
      mcn_private: '<circle cx="8" cy="3.8" r="1.8"/><circle cx="3.8" cy="11.8" r="1.6"/><circle cx="12.2" cy="11.8" r="1.6"/><path d="M6.8 5.2L4.6 10.3M9.2 5.2l2.2 5.1M5.4 11.8h5.2"/>',
      onboarding_hub: '<path d="M8.5 1.8L3 9.2h4.2L6.5 14.2 13 6.8H8.6l-.1-5z"/>',
      devices: '<rect x="2.5" y="3" width="11" height="8" rx="1.5"/><path d="M6 13.5h4"/>',
      vault: '<rect x="3" y="7" width="10" height="6.8" rx="1.5"/><path d="M5.2 7V5a2.8 2.8 0 015.6 0v2"/>',
      alipay: '<rect x="2.2" y="3.5" width="11.6" height="9" rx="1.5"/><path d="M2.2 6.8h11.6"/>',
      overview: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v5.5l3.5 2"/>',
      entities: '<path d="M3 13.5h10M4 13.5V6l4-2.5L12 6v7.5"/>',
      network_ads: '<circle cx="8" cy="8" r="5.5"/><path d="M2.8 8h10.4M8 2.5a8 8 0 010 11M8 2.5a8 8 0 000 11"/>',
      ads_device_health: '<path d="M2.2 8.5h2.5l1.6-4 2.4 7 1.8-3h3.3"/>',
      sims: '<rect x="4" y="2.2" width="8" height="11.6" rx="1.5"/><path d="M6.5 11.2h3"/>',
      guardrails: '<path d="M8 2.2l5 2v4c0 3-2.1 5-5 5.8-2.9-.8-5-2.8-5-5.8v-4l5-2z"/>',
      gov_hub: '<path d="M3 3.5h10M3 8h10M3 12.5h6"/>',
      tutorial_ledger: '<rect x="2.2" y="3.5" width="11.6" height="9" rx="1.5"/><path d="M6.8 6.2l3.4 1.8-3.4 1.8V6.2z"/>',
      manual: '<path d="M3.2 2.8h4.2a1.6 1.6 0 011.6 1.6v8.8a1.2 1.2 0 00-1.2-1.2H3.2V2.8zM12.8 2.8H8.6A1.6 1.6 0 007 4.4v8.8a1.2 1.2 0 011.2-1.2h4.6V2.8z"/>',
      emp_tasks: '<path d="M3.5 8.2l2.8 2.8 6.2-6.2"/>',
      emp_adspower: '<rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><path d="M2.5 6.5h11"/>',
      emp_anomalies: '<path d="M8 2.6l5.6 10.2H2.4L8 2.6zM8 6.5v3.2"/>',
    };
    const path = ic[key] || '<circle cx="8" cy="8" r="4.5"/>';
    return `<svg class="nav-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  // ==================== 3. 基础工具函数 ====================
  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function qTip(key) {
    if (!key || !TIP_DICT[key]) return "";
    return `<button type="button" class="q-tip" data-tip="${esc(key)}" title="查看名词解释与衍生逻辑">?</button>`;
  }

  function fenToYuan(fen) {
    const n = Number(fen || 0) / 100;
    return "¥" + n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fenToShortYuan(fen) {
    const n = Number(fen || 0) / 100;
    if (Math.abs(n) >= 10000) return "¥" + (n / 10000).toFixed(2) + "万";
    return "¥" + n.toLocaleString("zh-CN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function maskStr(s, kind) {
    if (!s) return "-";
    const v = String(s);
    if (!state.masked) return esc(v);
    if (kind === "phone" && v.length >= 7) return esc(v.slice(0, 3) + "****" + v.slice(-4));
    if (kind === "idcard" && v.length >= 10) return esc(v.slice(0, 6) + "********" + v.slice(-4));
    if (kind === "bank" && v.length >= 8) return esc("**** " + v.slice(-4));
    if (kind === "secret") return "••••••";
    return esc(v);
  }

  function majorBadgeHtml(majorType) {
    const m = majorType || "virtual";
    const map = {
      virtual: { cls: "virtual", lbl: "虚拟" },
      physical: { cls: "physical", lbl: "实物" },
      service: { cls: "service", lbl: "服务" },
      procurement: { cls: "proc", lbl: "买券采购" },
      marketing: { cls: "mkt", lbl: "社媒引流" },
    };
    const info = map[m] || { cls: "virtual", lbl: m };
    return `<span class="major-tag ${info.cls}">${esc(info.lbl)}</span>`;
  }

  function matchLP(itemLpId, extraLpIds) {
    if (state.lpFilter === "ALL") return true;
    if (itemLpId && itemLpId === state.lpFilter) return true;
    if (Array.isArray(extraLpIds) && extraLpIds.includes(state.lpFilter)) return true;
    return false;
  }

  function matchSearch(obj) {
    const q = state.search.trim().toLowerCase();
    if (!q) return true;
    return JSON.stringify(obj).toLowerCase().includes(q);
  }

  function isFoldOpen(foldId) {
    if (state.search.trim() !== "") return true; // 搜索时自动展开所有匹配分组
    return state.openFolds.has(foldId);
  }

  function renderFoldCard({ id, title, tipKey = "", pillsHtml = "", variant = "", actionHtml = "", bodyHtml = "", padded = false }) {
    const open = isFoldOpen(id);
    const vCls = variant === "danger" ? "fold-danger" : variant === "warn" ? "fold-warn" : "";
    return `
      <section class="fold-card ${vCls} ${open ? "open" : ""}" data-fold-section="${esc(id)}">
        <div class="fold-head" data-fold-toggle="${esc(id)}">
          <div class="fold-head-left">
            <span class="fold-arrow">▸</span>
            <span class="fold-title">${esc(title)} ${tipKey ? qTip(tipKey) : ""}</span>
            ${pillsHtml ? `<div class="fold-summary-pills">${pillsHtml}</div>` : ""}
          </div>
          <div class="fold-head-right">
            ${actionHtml}
            <span class="fold-state-hint">${open ? "点击收起" : "点击展开"}</span>
          </div>
        </div>
        ${open ? `<div class="fold-body ${padded ? "padded" : ""}">${bodyHtml}</div>` : ""}
      </section>
    `;
  }

  function renderRowActions(primaryHtml, extraItemsHtml = []) {
    const items = (extraItemsHtml || []).filter(Boolean);
    return `
      <div class="row-actions">
        ${primaryHtml || ""}
        ${items.length ? `
          <div class="row-kebab-wrap">
            <button type="button" class="btn-kebab" data-row-kebab="1" title="更多操作">⋯</button>
            <div class="row-kebab-menu hidden">${items.join("")}</div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderTriageBar({ id, title, tipKey = "", redCnt = 0, yelCnt = 0, totalCnt = 0, topHeadline = "", extraRightHtml = "", bodyHtml = "" }) {
    const open = isFoldOpen(id);
    const toneCls = redCnt > 0 ? "tone-red" : yelCnt > 0 ? "tone-amber" : "";
    const pills = [
      redCnt > 0 ? `<span class="badge badge-red">🔴 ${redCnt}</span>` : "",
      yelCnt > 0 ? `<span class="badge badge-amber">🟡 ${yelCnt}</span>` : "",
      !redCnt && !yelCnt ? `<span class="badge badge-green">🟢 平稳</span>` : "",
    ].filter(Boolean).join("");
    const previewTxt = topHeadline ? `· ${esc(topHeadline)}` : (totalCnt ? `共 ${totalCnt} 项待核` : "当前无阻塞");
    return `
      <section class="triage-bar ${toneCls} ${open ? "open" : ""}" data-fold-section="${esc(id)}">
        <div class="triage-head" data-fold-toggle="${esc(id)}">
          <div class="triage-head-left">
            <span class="triage-title">${esc(title)}</span>
            ${tipKey ? qTip(tipKey) : ""}
            ${pills}
            ${!open ? `<span class="triage-preview" title="${esc(topHeadline || "")}">${previewTxt}</span>` : ""}
          </div>
          <div class="triage-head-right">
            ${extraRightHtml || ""}
            <span class="fold-state-hint">${open ? "收起 ▲" : `展开${totalCnt ? ` (${totalCnt})` : ""} ▾`}</span>
          </div>
        </div>
        ${open ? `<div class="triage-body">${bodyHtml}</div>` : ""}
      </section>
    `;
  }

  // ==================== 统一多维透视、筛选与分页引擎（适配千级台账） ====================
  const DEFAULT_VIEW_DIM = {
    viewMode: "gallery",
    groupBy: "flat",
    staff: "ALL",
    admin: "ALL",
    store: "ALL",
    entity: "ALL",
    extra: "ALL",
    status: "ALL",
    q: "",
    page: 1,
    pageSize: 15,
  };

  function getViewDim(viewKey, defaults = {}) {
    if (!state.viewDims) state.viewDims = {};
    if (!state.viewDims[viewKey]) {
      state.viewDims[viewKey] = { ...DEFAULT_VIEW_DIM, ...defaults };
    } else {
      for (const [k, v] of Object.entries(defaults)) {
        if (state.viewDims[viewKey][k] === undefined) state.viewDims[viewKey][k] = v;
      }
    }
    return state.viewDims[viewKey];
  }

  function resetViewDim(viewKey, defaults = {}) {
    if (!state.viewDims) state.viewDims = {};
    state.viewDims[viewKey] = { ...DEFAULT_VIEW_DIM, ...defaults };
  }

  function buildLedgerLinkIndex(boot) {
    const data = boot || state.boot || {};
    const plats = data.platform_accounts || [];
    const ents = data.business_entities || [];
    const alis = data.alipay_accounts || [];
    const pxs = data.proxy_ips || [];
    const devs = data.physical_devices || [];
    const sims = data.sim_cards || [];
    const cases = data.onboarding_cases || [];
    const taxes = data.tax_registrations || [];
    const annuals = data.annual_reports || [];

    const platById = Object.fromEntries(plats.map((x) => [x.id, x]));
    const entById = Object.fromEntries(ents.map((x) => [x.id, x]));
    const aliById = Object.fromEntries(alis.map((x) => [x.id, x]));
    const pxById = Object.fromEntries(pxs.map((x) => [x.id, x]));
    const devById = Object.fromEntries(devs.map((x) => [x.id, x]));
    const simById = Object.fromEntries(sims.map((x) => [x.id, x]));
    const adsById = Object.fromEntries((data.adspower_profiles || []).map((x) => [x.id, x]));
    const caseByTarget = {};
    for (const oc of cases) caseByTarget[`${oc.target_kind}:${oc.target_id}`] = oc;

    const uniq = (arr) => [...new Set(arr.filter(Boolean))];
    const staffSet = new Set();
    for (const p of plats) if (p.operator_staff) staffSet.add(p.operator_staff);
    for (const d of devs) if (d.custodian_staff) staffSet.add(d.custodian_staff);
    for (const s of sims) if (s.custodian_staff) staffSet.add(s.custodian_staff);
    for (const oc of cases) if (oc.assigned_staff) staffSet.add(oc.assigned_staff);
    for (const t of taxes) if (t.tax_officer_name) staffSet.add(t.tax_officer_name);
    for (const a of annuals) if (a.liaison_name) staffSet.add(a.liaison_name);

    const adminSet = new Set(["周安", "老板"]);
    for (const oc of cases) if (oc.supervisor_staff) adminSet.add(oc.supervisor_staff);

    const storesByAli = {};
    const storesByDev = {};
    const storesBySim = {};
    for (const p of plats) {
      if (p.alipay_account_id) (storesByAli[p.alipay_account_id] ||= []).push(p);
      if (p.physical_device_id) (storesByDev[p.physical_device_id] ||= []).push(p);
      if (p.ads_host_id) (storesByDev[p.ads_host_id] ||= []).push(p);
      if (p.bound_sim_id) (storesBySim[p.bound_sim_id] ||= []).push(p);
    }

    function proxyMeta(px) {
      const linked = (px.reused_accounts || []).map((r) => platById[r.id] || r);
      const stores = linked.map((r) => ({ id: r.id, name: r.display_name || r.account_code }));
      const staffs = uniq(linked.map((r) => platById[r.id]?.operator_staff));
      const entities = uniq(linked.map((r) => platById[r.id]?.entity_code));
      return {
        stores,
        storeIds: stores.map((x) => x.id),
        storeNames: stores.length ? stores.map((x) => x.name) : ["空闲备用家宽"],
        staffs: staffs.length ? staffs : ["未分配/管理员"],
        admins: ["周安"],
        entities: entities.length ? entities : ["未挂营业执照"],
        region: (px.isp_region || "其他区域").split("·")[0],
      };
    }

    function adsMeta(w) {
      const linked = (w.bound_accounts || []).map((r) => platById[r.id] || r);
      const stores = linked.map((r) => ({ id: r.id, name: r.display_name || r.account_code }));
      const staffs = uniq(linked.map((r) => platById[r.id]?.operator_staff));
      const entities = uniq(linked.map((r) => platById[r.id]?.entity_code));
      return {
        stores,
        storeIds: stores.map((x) => x.id),
        storeNames: stores.length ? stores.map((x) => x.name) : ["未绑店铺空窗"],
        staffs: staffs.length ? staffs : ["未分配/管理员"],
        admins: ["周安"],
        host: w.host_device_code || "未挂主机",
        entities: entities.length ? entities : ["未挂营业执照"],
      };
    }

    function alipayMeta(a) {
      const linked = storesByAli[a.id] || [];
      const oc = caseByTarget[`alipay:${a.id}`];
      const staffs = uniq([...linked.map((p) => p.operator_staff), oc?.assigned_staff]);
      const stores = linked.map((p) => ({ id: p.id, name: p.display_name }));
      return {
        stores,
        storeIds: stores.map((x) => x.id),
        storeNames: stores.length ? stores.map((x) => x.name) : [a.is_entity_master_fund ? "主体主资金池（不直绑店）" : "暂未绑定店铺"],
        staffs: staffs.length ? staffs : ["未分配/管理员"],
        admins: [oc?.supervisor_staff || "周安"],
        entityLabel: a.entity_code ? `${a.entity_code} · ${(a.entity_name || "").replace(/^杭州市?/, "")}` : "未挂主体",
      };
    }

    function deviceMeta(d) {
      const linked = storesByDev[d.id] || [];
      const stores = linked.map((p) => ({ id: p.id, name: p.display_name }));
      const entities = uniq(linked.map((p) => p.entity_code));
      return {
        staff: d.custodian_staff || "未分配",
        admins: ["周安"],
        stores,
        storeIds: stores.map((x) => x.id),
        storeNames: stores.length ? stores.map((x) => x.name) : ["未直绑具体店铺"],
        entities: entities.length ? entities : ["通用设备"],
      };
    }

    function simMeta(s) {
      const directPlats = storesBySim[s.id] || [];
      const boundPlats = (s.bound_objects || [])
        .filter((o) => o.target_type === "platform_account")
        .map((o) => platById[o.target_id] || { id: o.target_id, display_name: o.target_name_snapshot });
      const merged = [];
      const seen = new Set();
      for (const p of [...directPlats, ...boundPlats]) {
        if (p && p.id && !seen.has(p.id)) { seen.add(p.id); merged.push(p); }
      }
      const staffs = uniq([s.custodian_staff, ...merged.map((p) => platById[p.id]?.operator_staff)]);
      return {
        stores: merged.map((p) => ({ id: p.id, name: p.display_name })),
        storeIds: merged.map((p) => p.id),
        storeNames: merged.length ? merged.map((p) => p.name) : ["未直绑店铺（主卡/税局/备用）"],
        staffs: staffs.length ? staffs : ["未分配"],
        admins: [s.custodian_staff || "周安"],
      };
    }

    function vaultMeta(v) {
      const plat = v.target_table === "platform_accounts" ? platById[v.target_id] : null;
      const win = v.adspower_profile_id ? adsById[v.adspower_profile_id] : null;
      const stores = plat
        ? [{ id: plat.id, name: plat.display_name }]
        : (win?.bound_accounts || []).map((a) => ({ id: a.id, name: platById[a.id]?.display_name || a.display_name }));
      return {
        staff: v.assigned_staff || "仅老板可见",
        admin: v.assigned_staff ? "周安" : "老板",
        stores,
        storeIds: stores.map((x) => x.id),
        storeNames: stores.length ? stores.map((x) => x.name) : ["非店铺主体/后台凭据"],
      };
    }

    return {
      platById,
      entById,
      aliById,
      pxById,
      devById,
      simById,
      adsById,
      caseByTarget,
      allStaffs: [...staffSet].sort((a, b) => a.localeCompare(b, "zh")),
      allAdmins: [...adminSet].sort((a, b) => a.localeCompare(b, "zh")),
      allStores: plats.map((p) => ({ id: p.id, name: p.display_name, label: `${p.display_name} (${p.platform_label})` })),
      allEntities: ents.map((e) => ({ id: e.id, code: e.entity_code, name: e.entity_name })),
      proxyMeta,
      adsMeta,
      alipayMeta,
      deviceMeta,
      simMeta,
      vaultMeta,
    };
  }

  function dimMatchSearch(record, q, extra = []) {
    const needle = (q || "").trim().toLowerCase();
    if (!needle) return true;
    return (`${JSON.stringify(record)} ${extra.join(" ")}`).toLowerCase().includes(needle);
  }

  function renderViewModeSwitch(viewKey, viewMode) {
    const mode = viewMode === "table" ? "table" : "gallery";
    return `
      <div class="gal-view-switch" role="group" aria-label="视图切换">
        <button type="button" class="gal-sw-btn ${mode === "gallery" ? "on" : ""}" data-dim-viewmode="gallery" data-dim-key="${esc(viewKey)}" title="图文画廊卡片浏览">⊞ 画廊</button>
        <button type="button" class="gal-sw-btn ${mode === "table" ? "on" : ""}" data-dim-viewmode="table" data-dim-key="${esc(viewKey)}" title="紧凑表格视图">≡ 表格</button>
      </div>
    `;
  }

  function renderLedgerDimBar(viewKey, opts = {}) {
    const dim = opts.dim || getViewDim(viewKey, opts.defaults || {});
    const groups = opts.groups || [];
    const selects = opts.selects || [];
    const chips = opts.chips || [];
    const showSwitch = Boolean(opts.supportsGallery);
    const resetValues = { ...DEFAULT_VIEW_DIM, ...(opts.defaults || {}) };
    const isDirty = Boolean(
      dim.q ||
      dim.groupBy !== resetValues.groupBy ||
      dim.staff !== resetValues.staff ||
      dim.admin !== resetValues.admin ||
      dim.store !== resetValues.store ||
      dim.entity !== resetValues.entity ||
      dim.extra !== resetValues.extra ||
      dim.status !== resetValues.status
    );

    return `
      <div class="ledger-dim-wrap" data-dim-wrap="${esc(viewKey)}">
        <div class="dim-bar">
          ${groups.length ? `
            <div class="dim-seg-group" role="group" aria-label="视角切换">
              <span class="dim-label">视角</span>
              ${groups.map((g) => `
                <button type="button" class="dim-seg-btn ${dim.groupBy === g.key ? "on" : ""}" data-dim-group="${esc(g.key)}" data-dim-key="${esc(viewKey)}">${esc(g.label)}</button>
              `).join("")}
            </div>
          ` : ""}
          <div class="dim-select-row">
            ${selects.map((sel) => {
              const curVal = dim[sel.field] ?? "ALL";
              return `
                <select class="dim-select ${curVal !== "ALL" ? "active" : ""}" data-dim-select="${esc(sel.field)}" data-dim-key="${esc(viewKey)}" aria-label="${esc(sel.label)}">
                  <option value="ALL">${esc(sel.allLabel || `全部${sel.label}`)}</option>
                  ${(sel.options || []).map((o) => {
                    const val = typeof o === "string" ? o : o.value;
                    const lbl = typeof o === "string" ? o : o.label;
                    return `<option value="${esc(val)}" ${String(curVal) === String(val) ? "selected" : ""}>${esc(sel.prefix ? `${sel.prefix}：` : "")}${esc(lbl)}</option>`;
                  }).join("")}
                </select>
              `;
            }).join("")}
            <input type="search" class="dim-search" data-dim-search="${esc(viewKey)}" value="${esc(dim.q || "")}" placeholder="${esc(opts.searchPlaceholder || "快搜当前页（名/号/IP/人/店）...")}" />
            ${isDirty ? `<button type="button" class="dim-reset-btn" data-dim-reset="${esc(viewKey)}" title="恢复默认全部视角与筛选">✕ 重置</button>` : ""}
            ${!chips.length && showSwitch ? renderViewModeSwitch(viewKey, dim.viewMode) : ""}
          </div>
        </div>
        ${(chips.length || showSwitch) && chips.length ? `
          <div class="pills-row">
            ${chips.map((ch) => `
              <button type="button" class="fchip ${String(dim[ch.field || "status"]) === String(ch.value) ? "on" : ""}" data-dim-chip-field="${esc(ch.field || "status")}" data-dim-chip-val="${esc(ch.value)}" data-dim-key="${esc(viewKey)}">
                ${ch.dot ? `<i class="sem-dot ${esc(ch.dot)}"></i>` : ""}${esc(ch.label)}${ch.count !== undefined ? ` (${ch.count})` : ""}
              </button>
            `).join("")}
            ${showSwitch ? renderViewModeSwitch(viewKey, dim.viewMode) : ""}
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderGroupedOrPagedRows(viewKey, rows, opts = {}) {
    const dim = opts.dim || getViewDim(viewKey);
    const total = rows.length;
    if (total === 0) {
      return `
        <div class="panel-card" style="padding:28px 20px;text-align:center;color:var(--ink-muted);">
          <div style="font-size:14px;font-weight:600;color:var(--ink-secondary);margin-bottom:4px;">${esc(opts.emptyText || "当前筛选维度下暂无匹配记录")}</div>
          <div style="font-size:12px;">可切换顶部「视角」或点击「✕ 重置」恢复全量列表</div>
        </div>
      `;
    }

    const useGallery = Boolean(opts.renderGalleryFn && dim.viewMode !== "table");
    const renderItems = (subRows) => (useGallery ? opts.renderGalleryFn(subRows) : opts.renderTableFn(subRows));

    const groupDef = (opts.groupDefs || {})[dim.groupBy];
    if (!groupDef) {
      const defSz = useGallery ? 12 : 15;
      const pageSize = Math.max(5, Number(dim.pageSize === 15 && useGallery ? 12 : (dim.pageSize || defSz)));
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(Math.max(1, Number(dim.page || 1)), totalPages);
      dim.page = page;
      const startIdx = (page - 1) * pageSize;
      const endIdx = Math.min(total, startIdx + pageSize);
      const pageRows = rows.slice(startIdx, endIdx);

      return `
        ${renderItems(pageRows)}
        <div class="ledger-pager">
          <span class="pager-meta">共 <strong class="mono">${total}</strong> 条 · 当前第 <strong class="mono">${startIdx + 1}–${endIdx}</strong> 条</span>
          <div class="op-btns">
            <select class="dim-select" data-dim-pagesize="${esc(viewKey)}" aria-label="每页条数">
              ${(useGallery ? [12, 24, 48, 96] : [15, 30, 50, 100]).map((sz) => `<option value="${sz}" ${pageSize === sz ? "selected" : ""}>每页 ${sz} 条</option>`).join("")}
            </select>
            ${totalPages > 1 ? `
              <button type="button" class="btn btn-outline btn-xs" data-dim-page="${page - 1}" data-dim-key="${esc(viewKey)}" ${page <= 1 ? "disabled" : ""}>← 上一页</button>
              <span class="mono pager-page-num">${page} / ${totalPages}</span>
              <button type="button" class="btn btn-outline btn-xs" data-dim-page="${page + 1}" data-dim-key="${esc(viewKey)}" ${page >= totalPages ? "disabled" : ""}>下一页 →</button>
            ` : ""}
          </div>
        </div>
      `;
    }

    const map = new Map();
    for (const r of rows) {
      const rawKeys = groupDef.getKeys(r);
      const keys = (Array.isArray(rawKeys) ? rawKeys : [rawKeys]).filter(Boolean);
      const finalKeys = keys.length ? [...new Set(keys)] : [groupDef.emptyLabel || "未分配 / 其他"];
      for (const k of finalKeys) {
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(r);
      }
    }

    const fallbackName = groupDef.emptyLabel || "未分配 / 其他";
    const entries = [...map.entries()].map(([key, items]) => {
      const alertCnt = opts.isAlertFn ? items.filter(opts.isAlertFn).length : 0;
      const isTail = key.startsWith("未") || key.startsWith("空闲") || key.startsWith("非店铺") || key === fallbackName;
      return { key, items, alertCnt, isTail };
    }).sort((a, b) => {
      if (a.isTail !== b.isTail) return a.isTail ? 1 : -1;
      if (a.alertCnt !== b.alertCnt) return b.alertCnt - a.alertCnt;
      return b.items.length - a.items.length || a.key.localeCompare(b.key, "zh");
    });

    return `
      <div class="dim-group-toolbar">
        <span>按「<strong>${esc(groupDef.label)}</strong>」共分 <strong class="mono">${entries.length}</strong> 组 · 匹配 <strong class="mono">${total}</strong> 条（优先置顶含预警分组）</span>
        <div class="op-btns">
          <button type="button" class="btn btn-outline btn-xs" data-dim-grp-all="open" data-dim-key="${esc(viewKey)}">全部展开</button>
          <button type="button" class="btn btn-outline btn-xs" data-dim-grp-all="close" data-dim-key="${esc(viewKey)}">全部收起</button>
        </div>
      </div>
      <div class="dim-groups-stack">
        ${entries.map((g, idx) => `
          <details class="dim-group-card ${g.alertCnt > 0 ? "has-alert" : ""}" data-dim-grp-card="${esc(viewKey)}" ${idx < 2 || g.alertCnt > 0 ? "open" : ""}>
            <summary class="dim-group-head">
              <div class="dim-group-title-row">
                <span class="dim-group-arrow">▸</span>
                <strong>${esc(g.key)}</strong>
                <span class="badge badge-gray mono">${g.items.length} 条</span>
                ${g.alertCnt > 0 ? `<span class="badge badge-red">🚨 ${g.alertCnt} 项需关注</span>` : ""}
              </div>
              <span class="cell-sub">${groupDef.subLabel ? esc(groupDef.subLabel(g.key, g.items)) : "点此展开 / 收起本组明细"}</span>
            </summary>
            <div class="dim-group-body">
              ${renderItems(g.items)}
            </div>
          </details>
        `).join("")}
      </div>
    `;
  }

  function toast(msg, type = "info") {
    const wrap = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), type === "error" ? 6000 : 3200);
  }

  async function apiCall(url, method = "GET", body = null) {
    const opts = {
      method,
      headers: {
        "X-Ledger-Role": state.viewerRole || "boss",
        "X-Ledger-Staff": encodeURIComponent(state.viewerStaff || "老板"),
      },
    };
    if (state.vaultToken) {
      opts.headers["X-Vault-Token"] = state.vaultToken;
    }
    if (body !== null) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const resp = await fetch(url, opts);
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      if (data.vault_locked) {
        state.vaultToken = null;
        state.vaultTimerSec = 0;
        state.revealedSecrets = {};
        renderVaultTopbarBtn();
      }
      const err = new Error(data.error || `请求失败 (${resp.status})`);
      err.ruleBlocked = Boolean(data.rule_blocked);
      err.vaultLocked = Boolean(data.vault_locked);
      throw err;
    }
    return data;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function isVaultUnlocked() {
    return Boolean(state.vaultToken && state.vaultTimerSec > 0);
  }

  function renderVaultTopbarBtn() {
    const btn = document.getElementById("btn-vault-status");
    if (!btn) return;
    const hideCls = state.viewerRole !== "boss" ? " hidden" : "";
    const total = state.boot && state.boot.vault ? state.boot.vault.total_count : 0;
    const gLogo = window.LedgerGallery ? window.LedgerGallery.assetUrl("/assets/brands/google_authenticator.webp") : "/assets/brands/google_authenticator.webp";
    if (isVaultUnlocked()) {
      btn.className = `btn btn-vault-unlocked${hideCls}`;
      btn.innerHTML = `<img src="${esc(gLogo)}" alt="Google Authenticator" class="gauth-icon-xs" /><span>已解锁 ${formatMMSS(state.vaultTimerSec)}</span>`;
      btn.title = "当前可按需解密查看密码，点击立即销毁内存令牌并重新上锁";
    } else {
      btn.className = `btn btn-vault-locked${hideCls}`;
      btn.innerHTML = `<img src="${esc(gLogo)}" alt="Google Authenticator" class="gauth-icon-xs" /><span>Google 密码库</span>`;
      btn.title = total ? `Google Authenticator 保护 · 共 ${total} 条加密凭据，点击扫码解锁` : "点击使用 Google Authenticator 解锁密码库";
    }
  }

  function syncVaultStateFromBoot() {
    const v = state.boot && state.boot.vault;
    if (!v) return;
    if (v.unlocked && state.vaultToken) {
      state.vaultTimerSec = v.remaining_seconds || 0;
      state.vaultAuthMethod = v.auth_method || "";
    } else {
      state.vaultToken = null;
      state.vaultTimerSec = 0;
      state.vaultAuthMethod = "";
      state.revealedSecrets = {};
    }
    renderVaultTopbarBtn();
  }

  async function copyTextSafe(txt, label = "内容") {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement("textarea");
        ta.value = txt;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      toast(`已复制${label}到剪贴板`, "success");
    } catch (e) {
      toast(`复制失败: ${e.message}`, "error");
    }
  }

  async function reloadData() {
    try {
      const res = await apiCall("/api/bootstrap");
      state.boot = res.data;
      syncVaultStateFromBoot();
      renderLpSelector();
      renderSidebar();
      renderCurrentView();
    } catch (e) {
      toast("加载台账失败: " + e.message, "error");
    }
  }

  // 静谧中性类别标签（去掉花哨彩色和多余 emoji，告警才亮色）
  function roleBadge(role) {
    if (role === "master_fund") return `<span class="badge badge-gray">主资金池</span>`;
    if (role === "purchase_only") return `<span class="badge badge-gray">采购号</span>`;
    if (role === "sales_only") return `<span class="badge badge-gray">销售店</span>`;
    if (role === "marketing_only") return `<span class="badge badge-gray">引流号</span>`;
    if (role === "host_cluster") return `<span class="badge badge-gray">集群主机</span>`;
    return `<span class="badge badge-gray">${esc(role)}</span>`;
  }

  function proxyCountdownBadge(daysLeft, expiresAt) {
    if (daysLeft === null || daysLeft === undefined) return `<span class="badge badge-gray">-</span>`;
    if (daysLeft < 0) return `<span class="badge badge-red">过期 ${Math.abs(daysLeft)} 天</span>`;
    if (daysLeft <= 7) return `<span class="badge badge-amber">剩 ${daysLeft} 天</span>`;
    return `<span class="badge badge-green">剩 ${daysLeft} 天</span>`;
  }

  function simCategoryBadge(cat) {
    const map = {
      company_master: `<span class="badge badge-gray">实名主卡</span>`,
      company_sub: `<span class="badge badge-gray">实名副卡</span>`,
      personal_existing: `<span class="badge badge-gray">自用存量卡</span>`,
      external_contract: `<span class="badge badge-gray">第三方授权卡</span>`,
    };
    return map[cat] || `<span class="badge badge-gray">${esc(cat)}</span>`;
  }

  function settlementBadge(p) {
    const ch = p.settlement_channel || "alipay_direct";
    const rateTxt = p.commission_rate_bps ? ` ${(p.commission_rate_bps / 100).toFixed(1)}%` : "";
    if (ch === "no_settlement") return `<span class="badge badge-gray">纯引流</span>`;
    if (ch === "corporate_pay_deduct") return `<span class="badge badge-gray">因公扣主户</span>`;
    if (ch === "wechat_pay_mch") return `<span class="badge badge-gray">微信商户${rateTxt}</span>`;
    if (ch === "douyin_pay_mch") return `<span class="badge badge-gray">抖音商户${rateTxt}</span>`;
    if (ch === "xhs_merchant") return `<span class="badge badge-gray">千帆钱包${rateTxt}</span>`;
    if (ch === "jd_wallet_mch") return `<span class="badge badge-gray">京东钱包${rateTxt}</span>`;
    if (ch === "overseas_card_fx") return `<span class="badge badge-gray">外币卡${rateTxt}</span>`;
    return `<span class="badge badge-gray">企支直连${rateTxt}</span>`;
  }

  function billDirectionBadge(dir, label) {
    if (dir === "inflow_sales") return `<span class="badge badge-green">${esc(label || "销售入账")}</span>`;
    if (dir === "outflow_corporate_pay") return `<span class="badge badge-gray">${esc(label || "因公代扣")}</span>`;
    if (dir === "inflow_purchase_refund") return `<span class="badge badge-gray">${esc(label || "退券冲回")}</span>`;
    if (dir === "outflow_sales_refund") return `<span class="badge badge-red">${esc(label || "售后退款")}</span>`;
    if (dir === "outflow_deposit") return `<span class="badge badge-gray">${esc(label || "缴保证金")}</span>`;
    if (dir === "inflow_deposit_return") return `<span class="badge badge-gray">${esc(label || "退保证金")}</span>`;
    if (dir === "inflow_topup") return `<span class="badge badge-green">${esc(label || "主户注资")}</span>`;
    return `<span class="badge badge-gray">${esc(label || dir)}</span>`;
  }

  function renderLpSelector() {
    const sel = document.getElementById("lp-filter");
    const lps = state.boot.legal_persons || [];
    const current = state.lpFilter;
    let html = `<option value="ALL" ${current === "ALL" ? "selected" : ""}>全平台汇总（${lps.length}客户 · ${state.boot.business_entities.length}主体）</option>`;
    for (const lp of lps) {
      const entCnt = state.boot.business_entities.filter((e) => e.legal_person_id === lp.id).length;
      html += `<option value="${esc(lp.id)}" ${current === lp.id ? "selected" : ""}>${esc(lp.name)}（${entCnt}主体）</option>`;
    }
    sel.innerHTML = html;
  }

  function getFilteredCollections() {
    const b = state.boot;
    const entities = b.business_entities.filter((e) => matchLP(e.legal_person_id) && matchSearch(e));
    const taxRegs = b.tax_registrations.filter((t) => matchLP(t.legal_person_id) && matchSearch(t));
    const annuals = b.annual_reports.filter((a) => matchLP(a.legal_person_id) && matchSearch(a));
    const alipays = b.alipay_accounts.filter((a) => matchLP(a.legal_person_id) && matchSearch(a));
    const bills = b.alipay_bills.filter((x) => matchLP(x.legal_person_id) && matchSearch(x));
    const platforms = b.platform_accounts.filter((p) => matchLP(p.legal_person_id) && matchSearch(p));
    const proxies = b.proxy_ips.filter((px) => (state.lpFilter === "ALL" || px.legal_person_ids.length === 0 || matchLP(null, px.legal_person_ids)) && matchSearch(px));
    const ads = b.adspower_profiles.filter((w) => (state.lpFilter === "ALL" || w.legal_person_ids.length === 0 || matchLP(null, w.legal_person_ids)) && matchSearch(w));
    const devices = b.physical_devices.filter((d) => (!d.legal_person_id || matchLP(d.legal_person_id)) && matchSearch(d));
    const sims = b.sim_cards.filter((s) => (!s.legal_person_id || matchLP(s.legal_person_id)) && matchSearch(s));
    const quotas = b.carrier_quotas.filter((q) => (!q.legal_person_id || matchLP(q.legal_person_id)) && matchSearch(q));
    const simFees = b.sim_fee_records.filter((f) => (!f.legal_person_id || matchLP(f.legal_person_id)) && matchSearch(f));
    const vaultItems = ((b.vault && b.vault.items) || []).filter((v) => (!v.legal_person_id || matchLP(v.legal_person_id)) && matchSearch(v));
    return { entities, taxRegs, annuals, alipays, bills, platforms, proxies, ads, devices, sims, quotas, simFees, vaultItems };
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebar-nav");
    const c = getFilteredCollections();
    const proxyWarn = c.proxies.filter((p) => p.days_left !== null && p.days_left <= 7).length;
    const simWarn = c.sims.filter((s) => s.is_low_balance || s.is_contract_expiring).length;
    const guardFail = (state.boot.guardrails || []).filter((g) => !g.passed).length;
    const allCases = state.boot.onboarding_cases || [];
    const activeCasesCnt = allCases.filter((x) => x.status !== "completed").length;
    const pendingRevCnt = allCases.filter((x) => x.has_pending_review).length;
    const pendingTplCnt = (state.boot.tutorial_templates || []).filter((t) => t.status === "pending_boss").length;
    const pendingSkipCnt = (state.boot.pending_skip_requests || []).length;
    const missTplCnt = ((state.boot.gap_overview && state.boot.gap_overview.tutorial_coverage) || []).filter((x) => !x.has_published).length;
    const myEmpCases = allCases.filter((x) => x.assigned_staff === state.viewerStaff && x.status !== "completed");

    const gov = state.boot.governance || {};
    const govPendingBoss = gov.pending_boss_count || 0;
    const govPendingGm = gov.pending_gm_count || 0;
    const govTotalGaps = (gov.totals && gov.totals.missing_or_rejected) || 0;
    const govMyOpen = (gov.items || []).filter((x) => x.status !== "published").length;
    const govMyPub = (gov.items || []).filter((x) => x.status === "published").length;

    const chSum = (state.boot.cluster_health && state.boot.cluster_health.summary) || {};
    const locNetViolCnt = chSum.loc_net_violation_count || 0;
    const healthAlertCnt = (chSum.critical_host_count || 0) + (chSum.warning_host_count || 0) + (chSum.mobile_alert_count || 0) + locNetViolCnt;

    let items = BOSS_NAV_ITEMS;
    let reserveItems = BOSS_RESERVE_NAV_ITEMS;
    if (state.viewerRole === "gm_office") {
      items = GM_NAV_ITEMS;
      reserveItems = GM_RESERVE_NAV_ITEMS;
    } else if (state.viewerRole === "supervisor") {
      items = state.viewerStaff === "周安" ? SUP_NAV_ITEMS : OTHER_SUP_NAV_ITEMS;
      reserveItems = state.viewerStaff === "周安" ? SUP_RESERVE_NAV_ITEMS : OTHER_SUP_RESERVE_NAV_ITEMS;
    } else if (state.viewerRole === "employee") {
      items = EMP_NAV_ITEMS;
      reserveItems = EMP_RESERVE_NAV_ITEMS;
    }

    const counts = {
      overview: { val: proxyWarn + simWarn, warn: proxyWarn + simWarn > 0, action: true },
      opening_center: { val: ((state.boot.opening_center || {}).summary || {}).platform_count || 10, warn: false, action: false },
      virtual_center: { val: ((state.boot.virtual_center || {}).summary || {}).platform_count || 12, warn: false, action: false },
      saas_center: { val: ((state.boot.saas_center || {}).summary || {}).tool_count || 16, warn: false, action: false },
      content_hub: { val: ((state.boot.content_hub || {}).summary || {}).pipeline_count || 10, warn: false, action: false },
      mcn_private: { val: ((state.boot.mcn_private || {}).summary || {}).account_count || 10, warn: false, action: false },
      onboarding_hub: { val: activeCasesCnt, warn: false, action: activeCasesCnt > 0 },
      network_ads: { val: proxyWarn, warn: proxyWarn > 0, action: proxyWarn > 0 },
      ads_device_health: { val: healthAlertCnt, warn: healthAlertCnt > 0, action: healthAlertCnt > 0 },
      devices: { val: locNetViolCnt, warn: locNetViolCnt > 0, action: locNetViolCnt > 0 },
      sims: { val: simWarn, warn: simWarn > 0, action: simWarn > 0 },
      guardrails: { val: guardFail, warn: guardFail > 0, action: guardFail > 0 },
      gov_hub: {
        val: state.viewerRole === "boss" ? govPendingBoss : govPendingGm,
        warn: (state.viewerRole === "boss" ? govPendingBoss : govPendingGm) > 0,
        action: (state.viewerRole === "boss" ? govPendingBoss : govPendingGm) > 0,
      },
      gov_sup_my: { val: govMyOpen, warn: govMyOpen > 0, action: govMyOpen > 0 },
      sup_reviews: { val: pendingRevCnt, warn: pendingRevCnt > 0, action: pendingRevCnt > 0 },
      sup_authoring: { val: missTplCnt, warn: missTplCnt > 0, action: missTplCnt > 0 },
      emp_tasks: { val: myEmpCases.length, warn: myEmpCases.some((x) => x.has_rejected), action: myEmpCases.length > 0 },
      emp_anomalies: {
        val: ((state.boot.classified_anomalies || {}).summary || {}).mine_red || 0,
        warn: (((state.boot.classified_anomalies || {}).summary || {}).mine_red || 0) > 0,
        action: (((state.boot.classified_anomalies || {}).summary || {}).mine_red || 0) > 0,
      },
    };

    const renderNavBtn = (item) => {
      const b = counts[item.key];
      const badgeHtml = b && b.action && b.val
        ? `<span class="nav-badge ${b.warn ? "warn" : ""}">${esc(b.val)}</span>`
        : "";
      return `
        <button class="nav-item ${state.view === item.key ? "active" : ""}" data-nav="${item.key}">
          ${navSvg(item.key)}
          <span class="nav-item-title">${esc(item.title)}</span>
          ${badgeHtml}
        </button>
      `;
    };

    const reserveActive = reserveItems.some((item) => item.key === state.view);
    const reserveHtml = reserveItems.length > 0 ? `
      <details class="nav-fold" ${reserveActive ? "open" : ""}>
        <summary>后台预留 / 更多</summary>
        <div class="nav-fold-body">
          ${reserveItems.map(renderNavBtn).join("")}
        </div>
      </details>
    ` : "";

    nav.innerHTML = items.map(renderNavBtn).join("") + reserveHtml;
  }

  // ==================== 4. 思维导图 & 目录树数据构建器 ====================
  function buildMindMapData(c) {
    const activeLp = state.boot.legal_persons.find((x) => x.id === state.lpFilter);
    const ch = state.boot.cluster_health || {};
    const chSum = ch.summary || {};
    const rootTitle = activeLp ? `👤 委托客户：${activeLp.name}` : `🏢 受托运营总览（${state.boot.legal_persons.length}位签约委托客户）`;
    const rootSub = `${c.entities.length} 执照 · ${c.alipays.length} 资金户 · ${c.platforms.length} 业务号 · ${chSum.mac_host_count || 10}台64G DDR3主机`;

    const entityBranches = c.entities.map((ent) => {
      const tax = ent.tax_registration;
      const ar = ent.latest_annual_report;
      const entAlis = c.alipays.filter((a) => a.business_entity_id === ent.id);
      const entPlats = c.platforms.filter((p) => p.business_entity_id === ent.id);
      const masterAli = entAlis.find((a) => a.is_entity_master_fund === 1);
      const taxWarn = tax && tax.quota_usage_pct >= 80;

      // 按平台聚合店铺/账号，避免展开时瞬间爆出太多散乱行
      const byPlat = {};
      for (const p of entPlats) {
        if (!byPlat[p.platform]) byPlat[p.platform] = { label: p.platform_label, items: [] };
        byPlat[p.platform].items.push(p);
      }

      const platGroupNodes = Object.entries(byPlat).map(([pk, grp]) => ({
        id: `ent:${ent.id}:plat:${pk}`,
        kind: "cat",
        title: `${grp.label} (${grp.items.length})`,
        sub: grp.items.map((x) => x.account_role === "sales_only" ? "店" : x.account_role === "purchase_only" ? "采" : "社").slice(0, 3).join("/"),
        children: grp.items.map((p) => {
          const hostTag = p.ads_host_code
            ? `🖥${p.ads_host_code}${p.ads_host_health_grade === "critical" ? "🔴" : p.ads_host_health_grade === "warning" ? "🟡" : "🟢"} · `
            : "";
          return {
            id: `plat:${p.id}`,
            kind: "leaf",
            title: `${p.account_role === "sales_only" ? "🟢" : p.account_role === "purchase_only" ? "🟠" : "🟣"} ${p.display_name}`,
            sub: `${hostTag}${p.proxy_code || "真机流量"} · ${p.alipay_code || "无直收付"}`,
            clickAttr: `data-detail-plat="${esc(p.id)}"`,
            hasWarn: (p.proxy_days_left !== null && p.proxy_days_left <= 7) || p.ads_host_health_grade === "critical"
          };
        })
      }));

      return {
        id: `ent:${ent.id}`,
        kind: "entity",
        title: `🏛 ${ent.entity_name.replace(/^杭州市?/, "").replace(/（个体工商户）$/, "")}`,
        sub: `${ent.entity_code} · ${entAlis.length}企支 · ${entPlats.length}号${taxWarn ? " · ⚠️税额" + tax.quota_usage_pct + "%" : ""}`,
        tip: "entity_4shop",
        clickAttr: `data-detail-entity="${esc(ent.id)}"`,
        hasWarn: Boolean(taxWarn),
        children: [
          {
            id: `ent:${ent.id}:gov`,
            kind: "cat",
            title: `⚖️ 税务 & 工商年报`,
            sub: `${tax ? `季开 ${tax.quota_usage_pct}%` : "未登记"} · ${ar && ar.report_status === "publicized" ? "年报已公示" : "待年报"}`,
            tip: "tax_30w",
            hasWarn: Boolean(taxWarn),
            children: [
              tax ? {
                id: `tax:${tax.id}`,
                kind: "leaf",
                title: `🧾 ${tax.tax_bureau_name.replace("国家税务总局杭州市", "")}`,
                sub: `${fenToShortYuan(tax.quarter_sales_fen)} / 30万 (${tax.quota_usage_pct}%)`,
                clickAttr: `data-edit-table="tax_registrations" data-edit-id="${esc(tax.id)}"`,
                hasWarn: taxWarn
              } : null,
              ar ? {
                id: `ar:${ar.id}`,
                kind: "leaf",
                title: `📋 ${ar.report_year}工商年报 · ${ar.report_status === "publicized" ? "已公示" : "待填报"}`,
                sub: `联络手机 ${ar.liaison_phone || "-"}`,
                clickAttr: `data-edit-table="annual_reports" data-edit-id="${esc(ar.id)}"`
              } : null
            ].filter(Boolean)
          },
          {
            id: `ent:${ent.id}:ali`,
            kind: "cat",
            title: `💳 企业支付宝 (${entAlis.length})`,
            sub: masterAli ? `主池 ${masterAli.account_code} (${fenToShortYuan(masterAli.balance_fen)})` : "未设主户",
            tip: "corporate_pay",
            children: entAlis.map((a) => ({
              id: `ali:${a.id}`,
              kind: "leaf",
              title: `${a.is_entity_master_fund ? "🟣 主池" : a.corporate_pay_enabled ? "⚡ 因公采购" : "🟢 销售"} · ${a.account_code}`,
              sub: `${a.corporate_pay_enabled ? `扣 ${a.master_account_code}` : fenToShortYuan(a.balance_fen)}`,
              clickAttr: `data-detail-alipay="${esc(a.id)}"`
            }))
          },
          {
            id: `ent:${ent.id}:plats`,
            kind: "cat",
            title: `🛍 店铺与业务号 (${entPlats.length})`,
            sub: `${ent.sales_store_count} 销售店 · ${entPlats.length - ent.sales_store_count} 采购/社媒`,
            tip: "virtual_matrix",
            children: platGroupNodes
          }
        ]
      };
    });

    // 底层共享资源池分支 1：家宽代理与 AdsPower
    const alertProxies = c.proxies.filter((p) => p.days_left !== null && p.days_left <= 7);
    const okProxies = c.proxies.filter((p) => p.days_left === null || p.days_left > 7);
    const netPoolBranch = {
      id: "pool:network",
      kind: alertProxies.length ? "pool-warn" : "pool",
      title: `🌐 ¥10家宽代理 & AdsPower`,
      sub: `${c.proxies.length}条IP · ${c.ads.length}窗${alertProxies.length ? ` · 🔴 ${alertProxies.length}条临期/过期` : ""}`,
      tip: "proxy_reuse",
      hasWarn: alertProxies.length > 0,
      children: [
        {
          id: "pool:px_alert",
          kind: "cat",
          title: `🚨 临期/已过期家宽 (${alertProxies.length})`,
          sub: alertProxies.length ? "需续费防断网" : "全部正常",
          hasWarn: alertProxies.length > 0,
          children: alertProxies.map((px) => ({
            id: `px:${px.id}`,
            kind: "leaf",
            title: `${px.days_left < 0 ? "🚨" : "⚠️"} ${px.proxy_code} (${px.exit_ip})`,
            sub: `${px.days_left < 0 ? `过期${Math.abs(px.days_left)}天` : `剩${px.days_left}天`} · 复用${px.reused_platform_count}号`,
            clickAttr: `data-detail-proxy="${esc(px.id)}"`,
            hasWarn: true
          }))
        },
        {
          id: "pool:px_ok",
          kind: "cat",
          title: `✅ 健康在用家宽 (${okProxies.length})`,
          sub: "跨平台安全复用中",
          children: okProxies.map((px) => ({
            id: `px:${px.id}`,
            kind: "leaf",
            title: `🌐 ${px.proxy_code} (${px.exit_ip})`,
            sub: `剩${px.days_left}天 · 绑${px.reused_platform_count}平台`,
            clickAttr: `data-detail-proxy="${esc(px.id)}"`
          }))
        },
        {
          id: "pool:ads",
          kind: "cat",
          title: `🪟 AdsPower 窗口 (${c.ads.length})`,
          sub: "按 64GB Mac Pro 宿主机隔离",
          tip: "adspower_bind",
          children: c.devices.filter((d) => d.device_kind === "adspower_pc_host").map((host) => {
            const hAds = c.ads.filter((w) => w.host_device_id === host.id);
            const mh = ((ch.mac_hosts || []).find((m) => m.device_id === host.id)) || {};
            return {
              id: `pool:ads:${host.id}`,
              kind: "leaf",
              title: `🖥 ${host.device_code} (${mh.occupied_slots ?? hAds.length}/${mh.max_account_quota || 50}槽)`,
              sub: `承载 ${hAds.length} 窗 · 内存 ${mh.ram_used_gb || 0}G/64G`,
              clickAttr: `data-detail-machost="${esc(host.id)}"`,
              hasWarn: mh.effective_health_grade && mh.effective_health_grade !== "healthy"
            };
          })
        }
      ]
    };

    // 底层共享资源池分支 1B：10 台 64GB Mac Pro (50账号/台) 集群与真机健康度全景分支
    const macHosts = (ch.mac_hosts || []).filter((m) => {
      if (state.lpFilter !== "ALL" && m.legal_person_ids && m.legal_person_ids.length > 0 && !matchLP(null, m.legal_person_ids)) {
        return false;
      }
      return matchSearch(m);
    });
    const mobHealthList = (ch.mobile_devices || []).filter((ph) => (!ph.legal_person_id || matchLP(ph.legal_person_id)) && matchSearch(ph));
    const hostWarnCnt = macHosts.filter((m) => m.effective_health_grade !== "healthy").length;
    const mobWarnCnt = mobHealthList.filter((ph) => ph.health_grade !== "healthy" || ph.loc_net_compliance_level === "red" || ph.loc_net_compliance_level === "amber").length;
    const macClusterHealthBranch = {
      id: "pool:mac_health",
      kind: hostWarnCnt + mobWarnCnt > 0 ? "pool-warn" : "pool",
      title: `🖥 10台Mac Pro集群(50号/台) · 资产定位与公司网`,
      sub: `${chSum.total_mounted_accounts || 0}/${chSum.total_account_quota || 500}槽 · 资产${fenToShortYuan(chSum.total_asset_cost_fen || 0)}${hostWarnCnt + mobWarnCnt ? ` · 🔴 ${hostWarnCnt + mobWarnCnt}项负载/定位网告警` : " · 全绿合规"}`,
      tip: "loc_corp_net_policy",
      clickAttr: `data-jump-view="ads_device_health"`,
      hasWarn: hostWarnCnt + mobWarnCnt > 0,
      children: [
        ...macHosts.map((m) => ({
          id: `mac:${m.device_id}`,
          kind: "cat",
          title: `${m.effective_health_grade === "critical" ? "🔴" : m.effective_health_grade === "warning" ? "🟡" : "🟢"} ${m.host_code} (${m.asset_no || m.rack_slot}) · ${m.occupied_slots}/${m.max_account_quota}槽`,
          sub: `CPU ${m.cpu_load_pct}% · 🌡${m.soc_temp_c}℃ · 内存 ${m.ram_used_gb}G/64G · 📍在司千兆内网`,
          clickAttr: `data-detail-machost="${esc(m.device_id)}"`,
          hasWarn: m.effective_health_grade !== "healthy",
          children: (m.windows || []).length > 0
            ? m.windows.map((w) => ({
                id: `mac:${m.device_id}:win:${w.id}`,
                kind: (w.bound_accounts || []).length > 0 ? "cat" : "leaf",
                title: `🪟 ${w.profile_code} (#${w.ads_serial_no}) · ${w.window_name}`,
                sub: `${w.exit_ip_check === "blocked_expired" ? "🚨代理过期熔断" : `IP ${w.exit_ip} (${w.proxy_ping_ms}ms)`} · 挂 ${(w.bound_accounts || []).length} 号`,
                clickAttr: `data-detail-machost="${esc(m.device_id)}"`,
                hasWarn: w.win_health_grade !== "healthy",
                children: (w.bound_accounts || []).map((acc) => ({
                  id: `macwin_plat:${acc.id}`,
                  kind: "leaf",
                  title: `${acc.account_role === "sales_only" ? "🟢" : acc.account_role === "purchase_only" ? "🟠" : "🟣"} ${acc.display_name}`,
                  sub: `${acc.platform_label} · ${acc.account_code}`,
                  clickAttr: `data-detail-plat="${esc(acc.id)}"`
                }))
              }))
            : [
                {
                  id: `mac:${m.device_id}:standby`,
                  kind: "leaf",
                  title: `📦 满血空闲托管预备槽位 (余 ${m.remaining_slots}/${m.max_account_quota} 号)`,
                  sub: `${m.lan_ip} · 可随时挂载新开店铺窗口`,
                  clickAttr: `data-detail-machost="${esc(m.device_id)}"`
                }
              ]
        })),
        {
          id: "pool:mac_health:mobiles",
          kind: "cat",
          title: `📱 15部业务手机：定位(在司/居家)×公司网 & 温控 (${mobHealthList.length}台)`,
          sub: mobWarnCnt ? `🔴 ${mobWarnCnt}台定位/公司网/电池告警` : "15台在岗连公司网且温控正常",
          tip: "loc_corp_net_policy",
          hasWarn: mobWarnCnt > 0,
          children: mobHealthList.map((ph) => {
            const hasLocRed = ph.loc_net_compliance_level === "red";
            const dot = (hasLocRed || ph.health_grade === "critical") ? "🔴" : (ph.health_grade === "warning" || ph.loc_net_compliance_level === "amber") ? "🟡" : ph.loc_net_compliance_level === "blue" ? "🔵" : "🟢";
            return {
              id: `mob_h:${ph.device_id}`,
              kind: "leaf",
              title: `${dot} ${ph.device_code} (${ph.asset_no || "-"}) · ${ph.custodian_staff}`,
              sub: `${ph.loc_net_compliance_label} · 🌡${ph.battery_temp_c}℃(🔋${ph.battery_health_pct}%)`,
              clickAttr: `data-detail-device="${esc(ph.device_id)}"`,
              hasWarn: hasLocRed || ph.health_grade !== "healthy" || ph.loc_net_compliance_level === "amber"
            };
          })
        }
      ]
    };

    // 底层共享资源池分支 2：手机卡、配额、话费与真机
    const alertSims = c.sims.filter((s) => s.is_low_balance || s.is_contract_expiring);
    const okSims = c.sims.filter((s) => !s.is_low_balance && !s.is_contract_expiring);
    const simPoolBranch = {
      id: "pool:sim_dev",
      kind: alertSims.length ? "pool-warn" : "pool",
      title: `📶 手机卡 · 话费 · 实体手机`,
      sub: `${c.sims.length}张卡 · ${c.devices.length}台设备${alertSims.length ? ` · 🔴 ${alertSims.length}项预警` : ""}`,
      tip: "sim_1m4s",
      hasWarn: alertSims.length > 0,
      children: [
        {
          id: "pool:sim_alert",
          kind: "cat",
          title: `🚨 低余额 & 临期合约卡 (${alertSims.length})`,
          sub: "点击卡片充值或一键换绑",
          tip: "external_sim",
          hasWarn: alertSims.length > 0,
          children: alertSims.map((s) => ({
            id: `sim:${s.id}`,
            kind: "leaf",
            title: `📱 ${maskStr(s.phone_number, "phone")} (${s.carrier})`,
            sub: `${s.is_low_balance ? `余${fenToYuan(s.balance_fen)} ` : ""}${s.is_contract_expiring ? `合约剩${s.contract_days_left}天 ` : ""}· 绑${s.bound_count}项`,
            clickAttr: `data-detail-sim="${esc(s.id)}"`,
            hasWarn: true
          }))
        },
        {
          id: "pool:sim_quota",
          kind: "cat",
          title: `🔢 一主4副占坑配额 (${c.quotas.length})`,
          sub: "5张上限扣减个人存量卡",
          tip: "sim_1m4s",
          children: c.quotas.map((q) => ({
            id: `qt:${q.id}`,
            kind: "leaf",
            title: `${q.holder_name} · ${q.carrier}`,
            sub: `存量${q.existing_personal_cards} + 已开${q.opened_company_cards}/${q.max_company_openable}张`,
            clickAttr: `data-edit-table="carrier_quotas" data-edit-id="${esc(q.id)}"`
          }))
        },
        {
          id: "pool:sim_ok",
          kind: "cat",
          title: `📶 正常在用手机卡 (${okSims.length})`,
          sub: "主副共享池 & 外部卡",
          children: okSims.map((s) => ({
            id: `sim:${s.id}`,
            kind: "leaf",
            title: `📱 ${maskStr(s.phone_number, "phone")}`,
            sub: `${s.carrier} · 绑${s.bound_count}项`,
            clickAttr: `data-detail-sim="${esc(s.id)}"`
          }))
        },
        {
          id: "pool:devices",
          kind: "cat",
          title: `📱 实体手机与宿主机 (${c.devices.length})`,
          sub: `销售机 ${c.devices.filter((d) => d.device_kind === "work_phone").length} · 采购机 ${c.devices.filter((d) => d.device_kind === "procurement_phone").length}`,
          tip: "device_isolation",
          children: [
            {
              id: "pool:dev_jump",
              kind: "leaf",
              title: "打开实体设备与双卡槽明细 →",
              sub: `共 ${c.devices.length} 台设备在册`,
              clickAttr: `data-jump-view="devices"`
            }
          ]
        }
      ]
    };

    // 无执照归属的独立采购/个人号（如林建国独立闲鱼买货号等）
    const unattachedPlats = c.platforms.filter((p) => !p.business_entity_id);
    const extraBranches = [];
    if (unattachedPlats.length > 0) {
      extraBranches.push({
        id: "ent:unattached",
        kind: "pool",
        title: `🛒 独立非店铺采购/个人号`,
        sub: `不挂营业执照 · 共 ${unattachedPlats.length} 个`,
        tip: "buy_sell_split",
        children: unattachedPlats.map((p) => ({
          id: `plat:${p.id}`,
          kind: "leaf",
          title: `🟠 ${p.platform_label} · ${p.display_name}`,
          sub: `${p.ads_host_code ? `🖥${p.ads_host_code} · ` : ""}${p.proxy_code || "真机"} · 禁卖货`,
          clickAttr: `data-detail-plat="${esc(p.id)}"`
        }))
      });
    }

    // 底层共享资源池分支 3：全量加密密码保险箱 & iPhone 扫码 2FA
    const vItems = c.vaultItems || [];
    const vaultPoolBranch = {
      id: "pool:vault",
      kind: "pool",
      title: `🔐 全量加密密码保险箱 (${vItems.length})`,
      sub: `${isVaultUnlocked() ? `🔓 已解锁 (${formatMMSS(state.vaultTimerSec)})` : "🔒 默认锁定 · iPhone扫码/动态码解锁"}`,
      tip: "vault_2fa",
      clickAttr: `data-jump-view="vault"`,
      children: [
        {
          id: "pool:vault:gov",
          kind: "leaf",
          title: `🏛 电子税务局 & 工商年报密码 (${vItems.filter((x) => x.category === "gov_tax").length})`,
          sub: "登录密码 · 个税申报码 · 联络员口令",
          clickAttr: `data-jump-vault-cat="gov_tax"`
        },
        {
          id: "pool:vault:ali",
          kind: "leaf",
          title: `💳 企业支付宝登录 & 支付盾密 (${vItems.filter((x) => x.category === "alipay").length})`,
          sub: "登录密码 · 6位支付盾密 · 子邮箱密码",
          clickAttr: `data-jump-vault-cat="alipay"`
        },
        {
          id: "pool:vault:plat",
          kind: "leaf",
          title: `🛍 13类平台店铺与买券密码 (${vItems.filter((x) => x.category === "platform").length})`,
          sub: "登录密码 · 提现口令 · 托管子号2FA码",
          clickAttr: `data-jump-vault-cat="platform"`
        },
        {
          id: "pool:vault:net",
          kind: "leaf",
          title: `🌐 AdsPower总控 & 家宽节点密码 (${vItems.filter((x) => x.category === "network_ads").length})`,
          sub: "超管总控 · 蛟龙代理后台 · SOCKS5密钥",
          clickAttr: `data-jump-vault-cat="network_ads"`
        },
        {
          id: "pool:vault:dev",
          kind: "leaf",
          title: `📱 真机锁屏/云ID & SIM服务密码 (${vItems.filter((x) => x.category === "device_sim").length})`,
          sub: "锁屏码 · Apple/小米ID · 运营商6位服务密",
          clickAttr: `data-jump-vault-cat="device_sim"`
        }
      ]
    };

    return {
      id: "root",
      kind: "root",
      title: rootTitle,
      sub: rootSub,
      tip: "mindmap_arch",
      children: [...entityBranches, ...extraBranches, macClusterHealthBranch, netPoolBranch, simPoolBranch, vaultPoolBranch]
    };
  }

  function isMmOpen(nodeId) {
    if (nodeId === "root") return true;
    if (state.search.trim() !== "") return true;
    return state.mmExpanded.has(nodeId);
  }

  function renderMindMapNodeHtml(node) {
    const kids = node.children || [];
    const hasKids = kids.length > 0;
    const expanded = hasKids && isMmOpen(node.id);
    const kindCls =
      node.kind === "root" ? "mm-root" :
      node.kind === "entity" ? "mm-entity" :
      node.kind === "pool-warn" ? "mm-pool-warn" :
      node.kind === "pool" ? "mm-pool" :
      node.kind === "cat" ? "mm-cat" : "mm-leaf";

    const clickCls = node.clickAttr ? "mm-leaf-click" : "";

    return `
      <div class="mm-branch">
        <div class="mm-node ${kindCls} ${clickCls}">
          <div class="mm-main" ${node.clickAttr || ""}>
            <div class="mm-title">
              <span>${node.title}</span>
              ${node.tip ? qTip(node.tip) : ""}
            </div>
            ${node.sub ? `<div class="mm-sub">${esc(node.sub)}</div>` : ""}
          </div>
          ${
            hasKids && node.id !== "root"
              ? `<button type="button" class="mm-toggle ${expanded ? "expanded" : ""}" data-mm-toggle="${esc(node.id)}">${expanded ? "− 收起" : `+ ${kids.length}`}</button>`
              : ""
          }
        </div>
        ${
          expanded
            ? `<div class="mm-children">${kids.map((k) => renderMindMapNodeHtml(k)).join("")}</div>`
            : ""
        }
      </div>
    `;
  }

  function renderDirectoryOutlineHtml(node, isRoot = false) {
    const kids = node.children || [];
    const hasKids = kids.length > 0;
    const expanded = hasKids && isMmOpen(node.id);
    return `
      <li class="dir-item">
        <div class="dir-row">
          ${
            hasKids && !isRoot
              ? `<button type="button" class="mm-toggle ${expanded ? "expanded" : ""}" data-mm-toggle="${esc(node.id)}">${expanded ? "▾" : `▸ +${kids.length}`}</button>`
              : `<span style="width:16px;display:inline-block;text-align:center;color:#94a3b8;">•</span>`
          }
          <strong ${node.clickAttr || ""} style="${node.clickAttr ? "cursor:pointer;color:var(--blue-dark);" : ""}">${node.title}</strong>
          ${node.tip ? qTip(node.tip) : ""}
          ${node.sub ? `<span class="badge badge-gray">${esc(node.sub)}</span>` : ""}
        </div>
        ${
          expanded
            ? `<ul class="dir-list">${kids.map((k) => renderDirectoryOutlineHtml(k, false)).join("")}</ul>`
            : ""
        }
      </li>
    `;
  }

  function collectAllMmIds(node, maxDepth, curDepth = 0, out = []) {
    if (curDepth < maxDepth && node.children && node.children.length > 0) {
      out.push(node.id);
      for (const ch of node.children) collectAllMmIds(ch, maxDepth, curDepth + 1, out);
    }
    return out;
  }

  function collectWarnMmIds(node, ancestors = [], out = new Set(["root"])) {
    const curPath = [...ancestors, node.id];
    if (node.hasWarn) {
      for (const id of curPath) out.add(id);
    }
    for (const ch of node.children || []) {
      collectWarnMmIds(ch, curPath, out);
    }
    return out;
  }

  /**
   * Refresh only the mindmap / outline body inside `.mindmap-shell` without recreating
   * `#view-container`, preserving horizontal `.mindmap-canvas` scroll and anchoring the
   * clicked node's viewport position.
   */
  function refreshMindMapInPlace({ anchorId = null, isExpanding = false, resetScrollLeft = false } = {}) {
    const shell = document.querySelector("#view-container .mindmap-shell");
    if (state.view !== "overview" || !shell) {
      renderCurrentView();
      return;
    }

    const prevCanvas = shell.querySelector(".mindmap-canvas");
    const prevScrollLeft = prevCanvas ? prevCanvas.scrollLeft : 0;
    const anchorBtn = anchorId
      ? [...shell.querySelectorAll("[data-mm-toggle]")].find((b) => b.dataset.mmToggle === anchorId)
      : null;
    const oldRect = anchorBtn ? anchorBtn.getBoundingClientRect() : null;
    const prevWinY = window.scrollY;

    shell.querySelectorAll("[data-home-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.homeMode === state.homeMode);
    });

    const tree = buildMindMapData(getFilteredCollections());
    if (state.homeMode === "mindmap") {
      const mmTree = shell.querySelector(".mindmap-canvas .mm-tree");
      if (mmTree) {
        mmTree.innerHTML = renderMindMapNodeHtml(tree);
      } else {
        const oldOutline = shell.querySelector(".dir-outline-wrap");
        const canvasEl = document.createElement("div");
        canvasEl.className = "mindmap-canvas";
        canvasEl.innerHTML = `<div class="mm-tree">${renderMindMapNodeHtml(tree)}</div>`;
        if (oldOutline) oldOutline.replaceWith(canvasEl);
        else shell.appendChild(canvasEl);
      }
    } else {
      const dirList = shell.querySelector(".dir-outline-wrap .dir-root-list");
      if (dirList) {
        dirList.innerHTML = renderDirectoryOutlineHtml(tree, true);
      } else {
        const oldCanvas = shell.querySelector(".mindmap-canvas");
        const outlineEl = document.createElement("div");
        outlineEl.className = "dir-outline-wrap";
        outlineEl.innerHTML = `<ul class="dir-list dir-root-list">${renderDirectoryOutlineHtml(tree, true)}</ul>`;
        if (oldCanvas) oldCanvas.replaceWith(outlineEl);
        else shell.appendChild(outlineEl);
      }
    }

    const canvas = shell.querySelector(".mindmap-canvas");
    if (canvas) {
      canvas.scrollLeft = resetScrollLeft ? 0 : prevScrollLeft;
    }

    if (anchorId && oldRect) {
      const newBtn = [...shell.querySelectorAll("[data-mm-toggle]")].find((b) => b.dataset.mmToggle === anchorId);
      if (newBtn) {
        const newRect = newBtn.getBoundingClientRect();
        if (canvas) {
          const dx = newRect.left - oldRect.left;
          if (Math.abs(dx) > 0.5) canvas.scrollLeft += dx;
        }
        const dy = newRect.top - oldRect.top;
        if (Math.abs(dy) > 0.5) window.scrollBy(0, dy);

        if (isExpanding && canvas) {
          const branch = newBtn.closest(".mm-branch");
          const childrenEl = branch ? branch.querySelector(":scope > .mm-children") : null;
          if (childrenEl) {
            const canvasRect = canvas.getBoundingClientRect();
            const nodeEl = newBtn.closest(".mm-node");
            const nodeRect = nodeEl ? nodeEl.getBoundingClientRect() : newBtn.getBoundingClientRect();
            const firstChildNode = childrenEl.querySelector(".mm-node");
            const targetRight = (firstChildNode || childrenEl).getBoundingClientRect().right;
            if (targetRight > canvasRect.right - 20) {
              const desiredShift = targetRight - (canvasRect.right - 28);
              const maxShift = Math.max(0, nodeRect.left - (canvasRect.left + 28));
              const shift = Math.min(desiredShift, maxShift);
              if (shift > 4) canvas.scrollLeft += shift;
            }
          }
        }
      }
    } else if (Math.abs(window.scrollY - prevWinY) > 1) {
      window.scrollTo(window.scrollX, prevWinY);
    }
  }

  // ==================== 5. 视图 01：思维导图总目录 + 折叠预警与简表 ====================
  function renderOverview(c) {
    const tree = buildMindMapData(c);
    const proxyAlerts = c.proxies.filter((p) => p.days_left !== null && p.days_left <= 7).sort((a, b) => a.days_left - b.days_left);
    const simAlerts = c.sims.filter((s) => s.is_low_balance || s.is_contract_expiring);
    const totalAlerts = proxyAlerts.length + simAlerts.length;
    const monthlyProxyCost = c.proxies.reduce((acc, p) => acc + p.monthly_cost_fen, 0);
    const monthlySimRent = c.sims.filter((s) => s.sim_status !== "retired").reduce((acc, s) => acc + s.monthly_rent_fen, 0);
    const guardPassCnt = (state.boot.guardrails || []).filter((g) => g.passed).length;

    const alertsFoldHtml = renderFoldCard({
      id: "home:alerts",
      title: `🔔 待办到期与余额预警 (${totalAlerts})`,
      tipKey: "external_sim",
      variant: totalAlerts > 0 ? "danger" : "",
      pillsHtml: `
        <span class="badge ${proxyAlerts.length ? "badge-red" : "badge-green"}">家宽临期/过期 ${proxyAlerts.length}</span>
        <span class="badge ${simAlerts.length ? "badge-amber" : "badge-green"}">话费/合约预警 ${simAlerts.length}</span>
      `,
      padded: true,
      bodyHtml: `
        <div class="alert-grid-2">
          <div class="alert-list">
            ${
              proxyAlerts.length === 0
                ? `<div class="badge badge-green">暂无 7 天内到期家宽</div>`
                : proxyAlerts.map((px) => `
                  <div class="alert-row ${px.days_left < 0 ? "danger" : "warn"}">
                    <div>
                      <strong class="mono">${esc(px.proxy_code)} · ${esc(px.exit_ip)}</strong>
                      <span class="cell-sub">${proxyCountdownBadge(px.days_left, px.expires_at)} · 复用 ${px.reused_platform_count} 个账号</span>
                    </div>
                    <div class="op-btns">
                      <button class="btn btn-success btn-xs" data-renew-proxy="${esc(px.id)}">+续1月(¥10)</button>
                      <button class="btn btn-outline btn-xs" data-detail-proxy="${esc(px.id)}">详情</button>
                    </div>
                  </div>
                `).join("")
            }
          </div>
          <div class="alert-list">
            ${
              simAlerts.length === 0
                ? `<div class="badge badge-green">所有手机卡余额与合约正常</div>`
                : simAlerts.map((s) => `
                  <div class="alert-row ${s.is_low_balance ? "danger" : "warn"}">
                    <div>
                      <strong class="mono">${maskStr(s.phone_number, "phone")}</strong> <span class="badge badge-gray">${esc(s.carrier)}</span>
                      <span class="cell-sub">
                        ${s.is_low_balance ? `余额 ${fenToYuan(s.balance_fen)} ` : ""}
                        ${s.is_contract_expiring ? `合约剩 ${s.contract_days_left} 天 ` : ""}
                        · 绑 ${s.bound_count} 个对象
                      </span>
                    </div>
                    <div class="op-btns">
                      <button class="btn btn-primary btn-xs" data-detail-sim="${esc(s.id)}">充值 / 换绑</button>
                    </div>
                  </div>
                `).join("")
            }
          </div>
        </div>
      `
    });

    const totalGuardCnt = (state.boot.guardrails || []).length || 6;
    const chSum = (state.boot.cluster_health && state.boot.cluster_health.summary) || {};
    const macAlerts = (chSum.critical_host_count || 0) + (chSum.warning_host_count || 0) + (chSum.mobile_alert_count || 0) + (chSum.loc_net_violation_count || 0);

    const entitySummaryFoldHtml = renderFoldCard({
      id: "home:entity_table",
      title: `📊 营业执照主体速览表 (${c.entities.length})`,
      tipKey: "entity_4shop",
      pillsHtml: `<span class="badge badge-green">✓ ${guardPassCnt}/${totalGuardCnt} 红线全绿</span>`,
      bodyHtml: `
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>主体编号</th>
                <th>营业执照名称</th>
                <th>按季申报阈值水位 ${qTip("tax_30w")}</th>
                <th>工商年报 ${qTip("annual_report")}</th>
                <th>3选1主资金池 ${qTip("master_3in1")}</th>
                <th>挂载企支 / 店铺</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${c.entities.map((e) => {
                const tax = e.tax_registration;
                const ar = e.latest_annual_report;
                const master = e.master_alipay;
                const pct = tax ? tax.quota_usage_pct : 0;
                return `
                  <tr>
                    <td class="mono"><strong>${esc(e.entity_code)}</strong></td>
                    <td><strong>${esc(e.entity_name)}</strong></td>
                    <td>
                      ${tax ? `<span class="mono">${pct}% (${fenToShortYuan(tax.quarter_sales_fen)})</span><div class="progress-bar"><div class="progress-fill ${pct >= 80 ? "warn" : ""}" style="width:${Math.min(100, pct)}%"></div></div>` : `-`}
                    </td>
                    <td>${ar ? `<span class="badge ${ar.report_status === "publicized" ? "badge-green" : "badge-amber"}">${ar.report_year} ${ar.report_status === "publicized" ? "已公示" : "待报"}</span>` : `-`}</td>
                    <td>${master ? `<span class="link-chip mono" data-detail-alipay="${esc(master.id)}">🟣 ${esc(master.account_code)} (${fenToShortYuan(master.balance_fen)})</span>` : `-`}</td>
                    <td><span class="badge badge-blue">${e.alipay_count} 企支</span> <span class="badge badge-green">${e.sales_store_count} 店</span></td>
                    <td><button class="btn btn-outline btn-xs" data-detail-entity="${esc(e.id)}">穿透</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `
    });

    return `
      <div class="page-header">
        <div class="page-title-row">
          <h2>统筹雷达 & 全景导图 ${qTip("mindmap_arch")}</h2>
        </div>
        <div class="op-btns">
          <span class="badge badge-gray mono">基准日 ${esc(state.boot.meta.today)}</span>
        </div>
      </div>

      ${window.LedgerPortals ? window.LedgerPortals.renderBossGapTopSection() : ""}

      <!-- 极简 6 格核心数字条（说明全部收进右上角 ?） -->
      <div class="stat-strip">
        <div class="stat-pill-card" data-jump-view="entities">
          <div class="stat-pill-top"><span>执照 / 税 / 年报</span>${qTip("entity_4shop")}</div>
          <div class="stat-pill-val"><strong class="num">${c.entities.length}</strong><span class="badge badge-blue">${c.taxRegs.length}税 · ${c.annuals.length}年报</span></div>
        </div>
        <div class="stat-pill-card" data-jump-view="alipay">
          <div class="stat-pill-top"><span>企业支付宝</span>${qTip("corporate_pay")}</div>
          <div class="stat-pill-val"><strong class="num">${c.alipays.length}</strong><span class="badge badge-purple">${c.alipays.filter((x) => x.is_entity_master_fund === 1).length}主户 · 因公付</span></div>
        </div>
        <div class="stat-pill-card" data-jump-view="platforms">
          <div class="stat-pill-top"><span>全平台业务号</span>${qTip("virtual_matrix")}</div>
          <div class="stat-pill-val"><strong class="num">${c.platforms.length}</strong><span class="badge badge-green">${c.platforms.filter((p) => p.account_role === "sales_only").length}店 · ${c.platforms.filter((p) => p.account_role !== "sales_only").length}采/社</span></div>
        </div>
        <div class="stat-pill-card" data-jump-view="network_ads">
          <div class="stat-pill-top"><span>¥10家宽代理池</span>${qTip("proxy_reuse")}</div>
          <div class="stat-pill-val"><strong class="num">${c.proxies.length}</strong><span class="badge ${proxyAlerts.length ? "badge-red" : "badge-green"}">${proxyAlerts.length ? `${proxyAlerts.length}临期` : `${fenToShortYuan(monthlyProxyCost)}/月`}</span></div>
        </div>
        <div class="stat-pill-card" data-jump-view="sims">
          <div class="stat-pill-top"><span>手机卡与话费</span>${qTip("sim_1m4s")}</div>
          <div class="stat-pill-val"><strong class="num">${c.sims.length}</strong><span class="badge ${simAlerts.length ? "badge-red" : "badge-amber"}">${simAlerts.length ? `${simAlerts.length}预警` : `${fenToShortYuan(monthlySimRent)}/月`}</span></div>
        </div>
        <div class="stat-pill-card" data-jump-view="ads_device_health">
          <div class="stat-pill-top"><span>10台64G Mac·健康</span>${qTip("macpro_50_health")}</div>
          <div class="stat-pill-val"><strong class="num">${chSum.mac_host_count || 10}×64G</strong><span class="badge ${macAlerts ? "badge-red" : "badge-green"}">${macAlerts ? `${macAlerts}项告警` : `${chSum.total_mounted_accounts || 0}/${chSum.total_account_quota || 500}槽`}</span></div>
        </div>
      </div>

      <!-- 主视觉：交互式思维导图 / 目录大纲画布 -->
      <div class="mindmap-shell">
        <div class="mindmap-toolbar" title="点节点右侧 +数字 逐级展开，点名称查看详情，点 ? 看衍生逻辑">
          <div class="op-btns">
            <div class="subtabs">
              <button class="subtab-btn ${state.homeMode === "mindmap" ? "active" : ""}" data-home-mode="mindmap">🗺 横向思维导图</button>
              <button class="subtab-btn ${state.homeMode === "outline" ? "active" : ""}" data-home-mode="outline">📂 树状目录大纲</button>
            </div>
          </div>
          <div class="op-btns">
            <button class="btn btn-outline btn-xs" data-mm-preset="trunk">折叠至主干</button>
            <button class="btn btn-outline btn-xs" data-mm-preset="level2">展开模块层</button>
            <button class="btn btn-amber btn-xs" data-mm-preset="warn">🚨 仅展开预警分支</button>
            <button class="btn btn-outline btn-xs" data-mm-preset="all">全部展开</button>
          </div>
        </div>

        ${
          state.homeMode === "mindmap"
            ? `<div class="mindmap-canvas"><div class="mm-tree">${renderMindMapNodeHtml(tree)}</div></div>`
            : `<div class="dir-outline-wrap"><ul class="dir-list dir-root-list">${renderDirectoryOutlineHtml(tree, true)}</ul></div>`
        }
      </div>

      <!-- 底部次要区块默认全部折叠，按需点开 -->
      ${alertsFoldHtml}
      ${entitySummaryFoldHtml}
    `;
  }

  // ==================== 6. 视图：执照与税务（多维视角 + 分页） ====================
  function renderEntitiesView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const lps = state.boot.legal_persons.filter((lp) => matchLP(lp.id) && matchSearch(lp));
    const warnTaxCnt = c.taxRegs.filter((t) => t.quota_usage_pct >= 80).length;
    const tabs = [
      { k: "licenses", label: "1. 营业执照", cnt: c.entities.length },
      { k: "tax", label: "2. 税务申报", cnt: c.taxRegs.length, warn: warnTaxCnt > 0 },
      { k: "annual", label: "3. 工商年报", cnt: c.annuals.length },
      { k: "lps", label: "4. 委托客户", cnt: lps.length },
    ];
    const tab = state.entTab || "licenses";
    const createTbl = tab === "tax" ? "tax_registrations" : tab === "annual" ? "annual_reports" : tab === "lps" ? "legal_persons" : "business_entities";
    const createLbl = tab === "tax" ? "+ 新增税务" : tab === "annual" ? "+ 新增年报" : tab === "lps" ? "+ 新增客户" : "+ 新增执照";

    const dimKey = `entities:${tab}`;
    const dim = getViewDim(dimKey);
    const lpOpts = (state.boot.legal_persons || []).map((lp) => ({ value: lp.id, label: lp.name }));
    const entStaffsMap = {};
    for (const p of c.platforms) {
      if (p.business_entity_id && p.operator_staff) (entStaffsMap[p.business_entity_id] ||= new Set()).add(p.operator_staff);
    }
    for (const t of c.taxRegs) {
      if (t.business_entity_id && t.tax_officer_name) (entStaffsMap[t.business_entity_id] ||= new Set()).add(t.tax_officer_name);
    }
    for (const ar of c.annuals) {
      if (ar.business_entity_id && ar.liaison_name) (entStaffsMap[ar.business_entity_id] ||= new Set()).add(ar.liaison_name);
    }
    const staffOfEnt = (bid) => {
      const s = entStaffsMap[bid];
      return s && s.size ? [...s] : ["未分配"];
    };

    let mainBody = "";
    if (tab === "licenses") {
      const rows = c.entities.filter((e) => {
        if (dim.extra !== "ALL" && e.legal_person_id !== dim.extra) return false;
        if (dim.staff !== "ALL" && !staffOfEnt(e.id).includes(dim.staff)) return false;
        if (dim.status === "warn" && !(e.tax_registration && e.tax_registration.quota_usage_pct >= 80)) return false;
        if (dim.status === "ok" && (e.tax_registration && e.tax_registration.quota_usage_pct >= 80)) return false;
        return dimMatchSearch(e, dim.q, staffOfEnt(e.id));
      });
      const warnCnt = c.entities.filter((e) => e.tax_registration && e.tax_registration.quota_usage_pct >= 80).length;
      mainBody = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_lp", label: "按委托客户" },
            { key: "by_staff", label: "按负责人员" },
          ],
          selects: [
            { field: "extra", label: "委托客户", options: lpOpts },
            { field: "staff", label: "负责人员", options: idx.allStaffs },
          ],
          chips: [
            { value: "ALL", label: "全部执照", count: c.entities.length },
            { value: "warn", label: "季税≥80%关注", count: warnCnt, dot: warnCnt ? "amb" : "" },
            { value: "ok", label: "正常申报", count: c.entities.length - warnCnt, dot: "grn" },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, rows, {
          dim,
          isAlertFn: (e) => e.tax_registration && e.tax_registration.quota_usage_pct >= 80,
          groupDefs: {
            by_lp: { label: "委托客户", getKeys: (e) => [e.legal_person_name || "未归属"] },
            by_staff: { label: "负责/关联人员", getKeys: (e) => staffOfEnt(e.id) },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderEntitiesGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>编号</th><th>营业执照名称</th><th>主营赛道（三大类）</th><th>统一信用代码</th><th>委托人与店铺</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((e) => `
                  <tr>
                    <td class="mono"><strong>${esc(e.entity_code)}</strong></td>
                    <td><strong>${esc(e.entity_name)}</strong><span class="cell-sub">${esc(e.registration_authority)}</span></td>
                    <td>
                      <div class="op-btns">${majorBadgeHtml(e.biz_major_type)}<strong>${esc(e.biz_sub_category || "-")}</strong></div>
                      <span class="cell-sub">同执照专营 · 共 ${e.sales_store_count} 家在售店</span>
                    </td>
                    <td class="mono">${esc(e.uscc)}</td>
                    <td><strong>${esc(e.legal_person_name)}</strong><span class="cell-sub">${e.entity_type === "company" ? "有限公司·API转账" : "个体户·资金管家"} · ${e.alipay_count}户</span></td>
                    <td><span class="badge badge-green">${esc(e.license_status)}</span></td>
                    <td>${renderRowActions(`<button class="btn btn-outline btn-xs" data-detail-entity="${esc(e.id)}">穿透</button>`, [`<button type="button" data-edit-table="business_entities" data-edit-id="${esc(e.id)}">✏️ 编辑主体</button>`])}</td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else if (tab === "tax") {
      const rows = c.taxRegs.filter((t) => {
        if (dim.staff !== "ALL" && t.tax_officer_name !== dim.staff) return false;
        if (dim.status === "warn" && t.quota_usage_pct < 80) return false;
        if (dim.status === "ok" && t.quota_usage_pct >= 80) return false;
        return dimMatchSearch(t, dim.q);
      });
      mainBody = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_staff", label: "按办税人" },
          ],
          selects: [{ field: "staff", label: "办税人", options: idx.allStaffs }],
          chips: [
            { value: "ALL", label: "全部税户", count: c.taxRegs.length },
            { value: "warn", label: "≥80%额度预警", count: warnTaxCnt, dot: warnTaxCnt ? "amb" : "" },
            { value: "ok", label: "安全水位", count: c.taxRegs.length - warnTaxCnt, dot: "grn" },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, rows, {
          dim,
          isAlertFn: (t) => t.quota_usage_pct >= 80,
          groupDefs: { by_staff: { label: "办税人", getKeys: (t) => [t.tax_officer_name || "未分配"] } },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderTaxGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>所属执照</th><th>主管税务局</th><th>资质</th><th>办税人</th><th>季度申报额度 ${qTip("tax_30w")}</th><th>状态</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((t) => `
                  <tr class="${t.quota_usage_pct >= 80 ? "row-warn" : ""}">
                    <td class="mono"><strong>${esc(t.entity_code)}</strong></td>
                    <td>${esc(t.tax_bureau_name)}</td>
                    <td>${esc(t.taxpayer_type)} · ${esc(t.filing_cycle)}</td>
                    <td>${esc(t.tax_officer_name)}${t.bound_sim_id ? ` <span class="link-chip mono" data-detail-sim="${esc(t.bound_sim_id)}">${maskStr(t.bound_phone, "phone")}</span>` : ""}</td>
                    <td><span class="mono"><strong>${fenToShortYuan(t.quarter_sales_fen)}</strong> / 30万 (${t.quota_usage_pct}%)</span><div class="progress-bar"><div class="progress-fill ${t.quota_usage_pct >= 80 ? "warn" : ""}" style="width:${Math.min(100, t.quota_usage_pct)}%"></div></div></td>
                    <td><span class="badge ${t.quota_usage_pct >= 80 ? "badge-amber" : "badge-green"}">${esc(t.current_period)} · 已报</span></td>
                    <td><button class="btn btn-outline btn-xs" data-edit-table="tax_registrations" data-edit-id="${esc(t.id)}">编辑</button></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else if (tab === "annual") {
      const rows = c.annuals.filter((ar) => {
        if (dim.staff !== "ALL" && ar.liaison_name !== dim.staff) return false;
        if (dim.status === "pending" && ar.report_status === "publicized") return false;
        if (dim.status === "ok" && ar.report_status !== "publicized") return false;
        return dimMatchSearch(ar, dim.q);
      });
      const pendCnt = c.annuals.filter((a) => a.report_status !== "publicized").length;
      mainBody = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_staff", label: "按联络员" },
          ],
          selects: [{ field: "staff", label: "联络员", options: idx.allStaffs }],
          chips: [
            { value: "ALL", label: "全部年报", count: c.annuals.length },
            { value: "pending", label: "待填报", count: pendCnt, dot: pendCnt ? "amb" : "" },
            { value: "ok", label: "已公示", count: c.annuals.length - pendCnt, dot: "grn" },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, rows, {
          dim,
          isAlertFn: (ar) => ar.report_status !== "publicized",
          groupDefs: { by_staff: { label: "工商联络员", getKeys: (ar) => [ar.liaison_name || "未分配"] } },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderAnnualGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>所属执照</th><th>年度</th><th>监管局</th><th>联络员</th><th>状态</th><th>提交日期</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((ar) => `
                  <tr>
                    <td class="mono"><strong>${esc(ar.entity_code)}</strong></td>
                    <td class="mono">${ar.report_year}</td>
                    <td>${esc(ar.aic_bureau_name)}</td>
                    <td>${esc(ar.liaison_name)}${ar.liaison_sim_id ? ` <span class="link-chip mono" data-detail-sim="${esc(ar.liaison_sim_id)}">${maskStr(ar.liaison_phone, "phone")}</span>` : ""}</td>
                    <td><span class="badge ${ar.report_status === "publicized" ? "badge-green" : "badge-amber"}">${ar.report_status === "publicized" ? "已公示" : "待填报"}</span></td>
                    <td class="mono">${esc(ar.submitted_date || "-")}</td>
                    <td><button class="btn btn-outline btn-xs" data-edit-table="annual_reports" data-edit-id="${esc(ar.id)}">编辑</button></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else {
      const rows = lps.filter((lp) => dimMatchSearch(lp, dim.q));
      mainBody = `
        ${renderLedgerDimBar(dimKey, { dim, supportsGallery: true, searchPlaceholder: "搜委托客户姓名 / 合同号..." })}
        ${renderGroupedOrPagedRows(dimKey, rows, {
          dim,
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderClientsGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>委托客户</th><th>年龄与个人采购配额</th><th>主手机</th><th>响应时效</th><th>托管合同</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((lp) => `
                  <tr>
                    <td><strong>${esc(lp.name)}</strong><span class="cell-sub mono">${maskStr(lp.id_card_no, "idcard")}</span></td>
                    <td>
                      <span class="badge ${lp.is_senior_60_plus ? "badge-purple" : "badge-gray"}">${lp.client_age || "-"}岁${lp.is_senior_60_plus ? "(≥60可满3个)" : "(<60常规2个)"}</span>
                      <span class="cell-sub">个人采购户：已绑 ${lp.personal_alipay_used_count || 0}/${lp.personal_alipay_quota || 2} 个</span>
                    </td>
                    <td class="mono">${maskStr(lp.primary_phone, "phone")}</td>
                    <td><span class="badge badge-green">${esc(lp.face_verify_sla)}</span></td>
                    <td class="mono">${esc(lp.agency_contract_no)} · 至 ${esc(lp.contract_expires_at)}</td>
                    <td><button class="btn btn-outline btn-xs" data-edit-table="legal_persons" data-edit-id="${esc(lp.id)}">编辑</button></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    }

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>执照税务 ${qTip("entity_4shop")}</h2>
          <p class="vi-sub">${c.entities.length} 本受托执照 · ${c.taxRegs.length} 税局登记 · 按客户/人员分组透视，支持千级分页检索</p>
        </div>
        <div class="vi-actions">
          <button class="btn btn-primary btn-sm" data-open-create="${createTbl}">${createLbl}</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          ${tabs.map((t) => `<button type="button" class="sn-tab ${tab === t.k ? "on" : ""}" data-ent-tab="${t.k}"><span>${t.label}</span><em>${t.cnt}</em></button>`).join("")}
        </div>
      </nav>
      ${mainBody}
    `;
  }

  // ==================== 7. 视图：资金账户（多维透视 + 分页） ====================
  function renderAlipayView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const sub = state.alipaySubTab || "accounts";
    const dimKey = `alipay:${sub}`;
    const dim = getViewDim(dimKey);
    const entOpts = c.entities.map((e) => ({ value: e.id, label: `${e.entity_code}` }));
    const storeOpts = idx.allStores.map((s) => ({ value: s.id, label: s.label }));

    let bodyHtml = "";
    if (sub === "accounts") {
      const base = c.alipays.filter((a) => {
        const m = idx.alipayMeta(a);
        if (dim.staff !== "ALL" && !m.staffs.includes(dim.staff)) return false;
        if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
        if (dim.entity !== "ALL" && a.business_entity_id !== dim.entity) return false;
        return dimMatchSearch(a, dim.q, [...m.staffs, ...m.storeNames]);
      });
      const rows = dim.extra === "ALL"
        ? base
        : dim.extra === "personal_procurement"
        ? base.filter((a) => a.account_ownership === "personal_procurement")
        : base.filter((a) => a.trade_direction === dim.extra);
      bodyHtml = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_entity", label: "按营业执照" },
            { key: "by_staff", label: "按负责人员" },
            { key: "by_store", label: "按店铺视角" },
          ],
          selects: [
            { field: "staff", label: "负责人员", options: idx.allStaffs },
            { field: "store", label: "关联店铺", options: storeOpts },
            { field: "entity", label: "营业执照", options: entOpts },
          ],
          chips: [
            { field: "extra", value: "ALL", label: "全部", count: base.length },
            { field: "extra", value: "master_fund", label: "主池", count: base.filter((x) => x.trade_direction === "master_fund").length },
            { field: "extra", value: "purchase_only", label: "采购", count: base.filter((x) => x.trade_direction === "purchase_only").length },
            { field: "extra", value: "personal_procurement", label: "个人采购", count: base.filter((x) => x.account_ownership === "personal_procurement").length },
            { field: "extra", value: "sales_only", label: "销售", count: base.filter((x) => x.trade_direction === "sales_only").length },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, rows, {
          dim,
          groupDefs: {
            by_entity: { label: "营业执照主体", getKeys: (a) => [idx.alipayMeta(a).entityLabel] },
            by_staff: { label: "负责人员", getKeys: (a) => idx.alipayMeta(a).staffs },
            by_store: { label: "关联店铺视角", getKeys: (a) => idx.alipayMeta(a).storeNames },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderAlipayGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>账户名称 / 性质</th><th>主体 & 归集机制</th><th>角色 ${qTip("buy_sell_split")}</th><th>扣款 / 因公付关系 ${qTip("corporate_pay")}</th><th>安全手机</th><th>余额</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((a) => {
                  const aliCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("alipay", a.id) : null;
                  const isPersonal = a.account_ownership === "personal_procurement";
                  const poolTag = a.pooling_mode === "api_transfer" ? "有限公司·API转账" : "个体户·资金管家归集";
                  return `
                    <tr>
                      <td>
                        <strong>${esc(a.account_name)}</strong>
                        <span class="cell-sub mono">${isPersonal ? `<span class="badge badge-gray">个人采购户</span> ` : ""}${esc(a.account_code)} · ${esc(a.login_email)}</span>
                      </td>
                      <td>
                        <strong class="mono">${esc(a.entity_code || "-")}</strong>
                        <span class="cell-sub">${esc(poolTag)}</span>
                      </td>
                      <td>${roleBadge(a.trade_direction)}</td>
                      <td>${
                        a.is_entity_master_fund
                          ? `<span class="badge badge-gray">同执照主池 · 供${(a.corporate_pay_sub_accounts || []).length}个采购因公扣款</span>`
                          : isPersonal
                          ? `<span class="badge badge-gray">个人户因公扣 ${esc(a.master_account_code)}</span><span class="cell-sub">${esc(a.legal_person_name)}(${a.legal_person_age}岁) ${a.legal_person_personal_used}/${a.legal_person_personal_quota}个</span>`
                          : a.corporate_pay_enabled
                          ? `<span class="badge badge-gray">因公扣 ${esc(a.master_account_code)}</span>`
                          : `<span class="cell-sub">独立收款(${a.pooling_mode === "api_transfer" ? "API汇主池" : "资金管家汇主池"})</span>`
                      }</td>
                      <td>${a.bound_sim_id ? `<span class="link-chip mono" data-detail-sim="${esc(a.bound_sim_id)}">${maskStr(a.bound_phone, "phone")}</span>` : "-"}</td>
                      <td class="mono"><strong>${fenToYuan(a.balance_fen)}</strong></td>
                      <td>${renderRowActions(
                        aliCase && aliCase.status !== "completed"
                          ? `<button class="btn btn-primary btn-xs" data-open-wizard="${esc(aliCase.id)}">开户步骤</button>`
                          : `<button class="btn btn-outline btn-xs" data-detail-alipay="${esc(a.id)}">详情</button>`,
                        [
                          aliCase ? `<button type="button" data-open-wizard="${esc(aliCase.id)}">📖 查看开户清单</button>` : "",
                          state.viewerRole === "boss" ? `<button type="button" data-edit-table="alipay_accounts" data-edit-id="${esc(a.id)}">✏️ 编辑账户</button>` : "",
                        ]
                      )}</td>
                    </tr>`;
                }).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else if (sub === "finance") {
      const pas = c.platforms.filter((p) => {
        if (dim.staff !== "ALL" && (p.operator_staff || "未分配") !== dim.staff) return false;
        if (dim.entity !== "ALL" && p.business_entity_id !== dim.entity) return false;
        if (dim.extra !== "ALL" && (p.settlement_channel_label || "-") !== dim.extra) return false;
        return dimMatchSearch(p, dim.q);
      });
      const channels = [...new Set(c.platforms.map((p) => p.settlement_channel_label).filter(Boolean))].sort();
      bodyHtml = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_staff", label: "按负责人员" },
            { key: "by_entity", label: "按营业执照" },
            { key: "by_platform", label: "按平台" },
          ],
          selects: [
            { field: "staff", label: "负责人员", options: idx.allStaffs },
            { field: "entity", label: "营业执照", options: entOpts },
            { field: "extra", label: "清算通道", options: channels },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, pas, {
          dim,
          groupDefs: {
            by_staff: { label: "负责人员", getKeys: (p) => [p.operator_staff || "未分配"] },
            by_entity: { label: "营业执照", getKeys: (p) => [p.entity_code || "独立非执照"] },
            by_platform: { label: "平台类型", getKeys: (p) => [p.platform_label] },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderFinanceSlotGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>账号 / 平台</th><th>清算通道 ${qTip("account_finance_slot")}</th><th>费率</th><th>保证金</th><th>月销售 / 成本</th><th>预估净毛利</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((p) => `
                  <tr>
                    <td><strong>${esc(p.display_name)}</strong><span class="cell-sub mono">${esc(p.account_code)} · ${esc(p.platform_label)} · 负责:${esc(p.operator_staff || "-")}</span></td>
                    <td>${settlementBadge(p)}<span class="cell-sub mono">${esc(p.merchant_account_no || "-")}</span></td>
                    <td class="mono">${p.commission_rate_bps ? `${(p.commission_rate_bps / 100).toFixed(2)}%` : "-"}</td>
                    <td class="mono">${p.deposit_fen ? fenToYuan(p.deposit_fen) : "-"}</td>
                    <td class="mono">${p.account_role === "sales_only" ? `${fenToShortYuan(p.month_gmv_fen)} / ${fenToShortYuan(p.month_cost_fen)}` : p.account_role === "purchase_only" ? `采 ${fenToShortYuan(p.month_cost_fen)}` : `<span class="cell-sub">纯引流</span>`}</td>
                    <td>${p.account_role === "sales_only" ? `<strong class="mono" style="color:var(--green)">${fenToYuan(p.net_margin_fen)}</strong>` : `<span class="cell-sub">-</span>`}</td>
                    <td><button class="btn btn-outline btn-xs" data-detail-plat="${esc(p.id)}">详情</button></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else {
      const bills = c.bills.filter((b) => {
        if (dim.entity !== "ALL" && b.entity_code !== dim.entity) return false;
        if (dim.store !== "ALL" && b.related_platform_account_id !== dim.store) return false;
        if (dim.status === "matched" && b.reconcile_status !== "matched") return false;
        if (dim.status === "pending" && b.reconcile_status === "matched") return false;
        return dimMatchSearch(b, dim.q);
      });
      const entCodes = c.entities.map((e) => e.entity_code);
      const pendCnt = c.bills.filter((b) => b.reconcile_status !== "matched").length;
      bodyHtml = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_entity", label: "按营业执照" },
            { key: "by_store", label: "按关联店铺" },
          ],
          selects: [
            { field: "entity", label: "营业执照", options: entCodes },
            { field: "store", label: "关联店铺", options: storeOpts },
          ],
          chips: [
            { value: "ALL", label: "全部流水", count: c.bills.length },
            { value: "pending", label: "待核销", count: pendCnt, dot: pendCnt ? "amb" : "" },
            { value: "matched", label: "已核销", count: c.bills.length - pendCnt, dot: "grn" },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, bills, {
          dim,
          isAlertFn: (b) => b.reconcile_status !== "matched",
          groupDefs: {
            by_entity: { label: "营业执照", getKeys: (b) => [b.entity_code || "其他"] },
            by_store: { label: "关联店铺", getKeys: (b) => [b.related_account_name || "主池内部划转"] },
          },
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>日期</th><th>主体</th><th>发起账户</th><th>流向 ${qTip("refund_deposit_flow")}</th><th>业务摘要</th><th>金额</th><th>状态</th></tr></thead>
              <tbody>
                ${subRows.map((b) => `
                  <tr>
                    <td class="mono">${esc(b.bill_date)}</td>
                    <td class="mono">${esc(b.entity_code)}</td>
                    <td><strong>${esc(b.alipay_code)}</strong>${b.related_platform_account_id ? `<span class="cell-sub">${esc(b.related_account_name)}</span>` : ""}</td>
                    <td>${billDirectionBadge(b.flow_direction, b.flow_direction_label)}</td>
                    <td>${esc(b.biz_scene)}<span class="cell-sub mono">${esc(b.platform_order_ref || "-")}</span></td>
                    <td class="mono"><strong>${fenToYuan(b.amount_fen)}</strong></td>
                    <td><span class="badge ${b.reconcile_status === "matched" ? "badge-green" : "badge-amber"}">${b.reconcile_status === "matched" ? "已核销" : "待核销"}</span></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    }

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>资金账户 ${qTip("master_3in1")}</h2>
          <p class="vi-sub">${c.alipays.length} 个资金账户 · 有限公司用转账 API / 个体户用资金管家归集，实物类配个人采购因公付</p>
        </div>
        <div class="vi-actions">
          ${sub === "finance" ? `<a class="btn btn-outline btn-sm" href="/api/export/account_finance.csv" target="_blank">⬇ 导出财务CSV</a>` : ""}
          <button class="btn btn-primary btn-sm" data-open-create="${sub === "bills" ? "alipay_bills" : "alipay_accounts"}">${sub === "bills" ? "+ 登记流水" : "+ 新增企业支付宝"}</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${sub === "accounts" ? "on" : ""}" data-ali-sub="accounts"><span>1. 企业支付宝</span><em>${c.alipays.length}</em></button>
          <button type="button" class="sn-tab ${sub === "finance" ? "on" : ""}" data-ali-sub="finance"><span>2. 单号财务槽</span><em>${c.platforms.length}</em></button>
          <button type="button" class="sn-tab ${sub === "bills" ? "on" : ""}" data-ali-sub="bills"><span>3. 资金流水</span><em>${c.bills.length}</em></button>
        </div>
      </nav>
      ${bodyHtml}
    `;
  }

  // ==================== 8. 视图：账号矩阵（对照图2双层维度 · 零多余折叠框） ====================
  function renderPlatTableRows(rows) {
    return `
      <div class="panel-card">
        <div class="table-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>账号 / 店铺</th>
                <th>平台与在卖什么 ${qTip("buy_sell_split")}</th>
                <th>归属主体</th>
                <th>结算与费率 ${qTip("account_finance_slot")}</th>
                <th>网络与手机 ${qTip("proxy_reuse")}</th>
                <th>状态与操作</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((p) => {
                const platCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("platform", p.id) : null;
                const roleZh = p.account_role === "sales_only" ? "销售店" : p.account_role === "purchase_only" ? "采购号" : "引流号";
                const isAlert = (p.proxy_days_left !== null && p.proxy_days_left <= 7) || (platCase && platCase.has_rejected);
                const statusDotCls = isAlert ? "red" : (platCase && platCase.status !== "completed") ? "amb" : "grn";
                const statusTxt = (p.proxy_days_left !== null && p.proxy_days_left < 0)
                  ? `代理过期${Math.abs(p.proxy_days_left)}天`
                  : (platCase && platCase.has_rejected) ? "待重交"
                  : (platCase && platCase.status !== "completed") ? `${platCase.completed_steps}/5 步开店`
                  : "正常在用";
                const sellingSummary = (p.selling_items || p.virtual_biz_usage || "").trim();
                const crawlBadge = p.homepage_crawl_status === "ok"
                  ? `<span class="sell-snap-tag ok" title="已抓到主页">主页已抓</span>`
                  : p.homepage_crawl_status === "login_required"
                  ? `<span class="sell-snap-tag warn" title="平台要求登录">需登录</span>`
                  : "";
                const priBtn = platCase && platCase.status !== "completed"
                  ? `<button class="btn btn-primary btn-xs" data-open-wizard="${esc(platCase.id)}">继续开店</button>`
                  : `<button class="btn btn-outline btn-xs" data-detail-plat="${esc(p.id)}">详情</button>`;
                return `
                <tr class="${isAlert ? "row-danger" : ""}">
                  <td>
                    <div class="store-name-line">
                      <strong>${esc(p.display_name)}</strong>
                      ${p.store_url ? `<a class="store-link-inline" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer" title="打开店铺主页">🔗 主页↗</a>` : ""}
                    </div>
                    <span class="cell-sub mono">${esc(p.account_code)} · 负责：${esc(p.operator_staff || "-")}</span>
                  </td>
                  <td>
                    <div class="sell-plat-top">
                      ${majorBadgeHtml(p.biz_major_type)}
                      <span class="badge badge-gray">${esc(p.platform_label)} · ${roleZh}</span>
                      ${p.selling_category && p.account_role === "sales_only" ? `<span class="sell-cat-sub">${esc(p.selling_category)}</span>` : ""}
                      ${crawlBadge}
                    </div>
                    <div class="sell-inline-row">
                      <span class="sell-inline-txt" title="${esc(sellingSummary || "未登记在卖商品")}">${esc(sellingSummary || "暂未登记卖什么")}</span>
                      <button type="button" class="sell-quick-btn" data-quick-catalog="${esc(p.id)}" title="快捷登记卖什么和抓店铺主页">${sellingSummary ? "✎ 记卖什么" : "+ 记卖什么"}</button>
                    </div>
                  </td>
                  <td>
                    ${p.business_entity_id
                      ? `<span class="link-chip mono" data-detail-entity="${esc(p.business_entity_id)}">${esc(p.entity_code)}</span>`
                      : `<span class="cell-sub">独立非执照</span>`}
                  </td>
                  <td>
                    ${settlementBadge(p)}
                    ${p.alipay_account_id ? `<span class="cell-sub mono link-chip" data-detail-alipay="${esc(p.alipay_account_id)}">${esc(p.alipay_code)}</span>` : ""}
                  </td>
                  <td>
                    <div>${p.proxy_ip_id ? `<span class="link-chip mono" data-detail-proxy="${esc(p.proxy_ip_id)}">${esc(p.proxy_code)}</span>` : `<span class="cell-sub">真机/待绑</span>`}${p.proxy_days_left !== null && p.proxy_days_left <= 7 ? ` <span class="badge badge-red">剩${p.proxy_days_left}天</span>` : ""}</div>
                    ${p.bound_sim_id ? `<span class="cell-sub mono link-chip" data-detail-sim="${esc(p.bound_sim_id)}">${maskStr(p.bound_phone, "phone")}</span>` : ""}
                  </td>
                  <td>
                    ${renderRowActions(
                      `<span class="inline-stat" style="margin-right:8px;"><i class="sem-dot ${statusDotCls}"></i>${esc(statusTxt)}</span>${priBtn}`,
                      [
                        `<button type="button" data-quick-catalog="${esc(p.id)}">🏷️ 记卖什么 / 抓主页</button>`,
                        p.store_url ? `<a class="row-menu-link" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer">🌐 打开店铺主页 ↗</a>` : "",
                        `<button type="button" data-detail-plat="${esc(p.id)}">🔍 查看账号穿透</button>`,
                        platCase ? `<button type="button" data-open-wizard="${esc(platCase.id)}">⚡ 打开 5 步开店清单</button>` : "",
                        state.viewerRole === "boss" ? `<button type="button" data-edit-table="platform_accounts" data-edit-id="${esc(p.id)}">✏️ 编辑账号</button>` : "",
                      ]
                    )}
                  </td>
                </tr>
              `;}).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderPlatformsView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const dim = getViewDim("platforms");
    const catBuckets = {
      xianyu: ["xianyu"],
      xhs: ["xiaohongshu_mkt", "xiaohongshu_shop"],
      wx: ["wechat", "wechat_shop"],
      voucher: ["dianping", "douyin", "doushengsheng"],
      shops: ["doudian", "taobao_store", "taobao_buyer", "jd_store", "jd_buyer"],
    };
    const isPlatAlert = (p) => {
      const pc = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("platform", p.id) : null;
      return (p.proxy_days_left !== null && p.proxy_days_left <= 7) || (pc && pc.has_rejected);
    };
    const roleFiltered = c.platforms.filter((p) => {
      if (state.platRole !== "ALL" && p.account_role !== state.platRole) return false;
      if (dim.staff !== "ALL" && (p.operator_staff || "未分配") !== dim.staff) return false;
      if (dim.extra !== "ALL" && (p.selling_category || "未分类") !== dim.extra) return false;
      if (dim.entity !== "ALL" && (p.business_entity_id || "none") !== dim.entity) return false;
      if (dim.status !== "ALL") {
        const pc = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("platform", p.id) : null;
        if (dim.status === "alert" && !isPlatAlert(p)) return false;
        if (dim.status === "opening" && !(pc && pc.status !== "completed")) return false;
        if (dim.status === "no_catalog" && (p.selling_items || "").trim()) return false;
        if (dim.status === "ok" && (isPlatAlert(p) || (pc && pc.status !== "completed"))) return false;
      }
      return dimMatchSearch(p, dim.q);
    });
    const platCat = state.platCat || "ALL";
    const rows = platCat === "ALL" ? roleFiltered : roleFiltered.filter((p) => (catBuckets[platCat] || []).includes(p.platform));

    const sellTotal = c.platforms.filter((x) => x.account_role === "sales_only").length;
    const buyTotal = c.platforms.filter((x) => x.account_role === "purchase_only").length;
    const mktTotal = c.platforms.filter((x) => x.account_role === "marketing_only").length;
    const cntOf = (k) => roleFiltered.filter((p) => catBuckets[k].includes(p.platform)).length;

    const sellingCats = [...new Set(c.platforms.map((p) => p.selling_category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh"));
    const entOpts = [...c.entities.map((e) => ({ value: e.id, label: e.entity_code })), { value: "none", label: "独立非执照" }];

    const subTabsHtml = `
      <nav class="vi-subnav" aria-label="账号分组维度">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${state.platGroupBy === "category" && state.platRole === "ALL" ? "on" : ""}" data-plat-grp="category" data-plat-role="ALL"><span>1. 全部账号</span><em>${c.platforms.length}</em></button>
          <button type="button" class="sn-tab ${state.platGroupBy === "category" && state.platRole === "sales_only" ? "on" : ""}" data-plat-grp="category" data-plat-role="sales_only"><span>2. 销售小店</span><em>${sellTotal}</em></button>
          <button type="button" class="sn-tab ${state.platGroupBy === "category" && state.platRole === "purchase_only" ? "on" : ""}" data-plat-grp="category" data-plat-role="purchase_only"><span>3. 采购买券</span><em>${buyTotal}</em></button>
          <button type="button" class="sn-tab ${state.platGroupBy === "category" && state.platRole === "marketing_only" ? "on" : ""}" data-plat-grp="category" data-plat-role="marketing_only"><span>4. 社媒引流</span><em>${mktTotal}</em></button>
          <button type="button" class="sn-tab ${state.platGroupBy === "entity" ? "on" : ""}" data-plat-grp="entity" data-plat-role="ALL"><span>5. 按主体分组</span><em>${c.entities.length}</em></button>
        </div>
      </nav>
    `;

    const effectiveGroup = state.platGroupBy === "entity" && dim.groupBy === "flat" ? "by_entity" : dim.groupBy;
    const effectiveDim = { ...dim, groupBy: effectiveGroup };
    const isDimDirty = Boolean(
      dim.q || dim.staff !== "ALL" || dim.extra !== "ALL" || dim.entity !== "ALL" || dim.status !== "ALL" || effectiveGroup !== "flat"
    );

    const dimBarHtml = `
      <div class="ledger-dim-wrap compact-top" data-dim-wrap="platforms">
        <div class="dim-bar">
          <div class="dim-seg-group" role="group" aria-label="视角切换">
            <span class="dim-label">视角</span>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "flat" ? "on" : ""}" data-dim-group="flat" data-dim-key="platforms">平铺</button>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "by_major" ? "on" : ""}" data-dim-group="by_major" data-dim-key="platforms">三大类</button>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "by_staff" ? "on" : ""}" data-dim-group="by_staff" data-dim-key="platforms">按人</button>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "by_category" ? "on" : ""}" data-dim-group="by_category" data-dim-key="platforms">按品类</button>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "by_entity" ? "on" : ""}" data-dim-group="by_entity" data-dim-key="platforms">按执照</button>
            <button type="button" class="dim-seg-btn ${effectiveGroup === "by_platform" ? "on" : ""}" data-dim-group="by_platform" data-dim-key="platforms">按平台</button>
          </div>
          <div class="dim-select-row">
            <select class="dim-select ${dim.staff !== "ALL" ? "active" : ""}" data-dim-select="staff" data-dim-key="platforms">
              <option value="ALL">全部人员</option>
              ${idx.allStaffs.map((s) => `<option value="${esc(s)}" ${dim.staff === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
            </select>
            <select class="dim-select ${dim.extra !== "ALL" ? "active" : ""}" data-dim-select="extra" data-dim-key="platforms">
              <option value="ALL">全部在卖类目</option>
              ${sellingCats.map((sc) => `<option value="${esc(sc)}" ${dim.extra === sc ? "selected" : ""}>${esc(sc)}</option>`).join("")}
            </select>
            <select class="dim-select ${dim.entity !== "ALL" ? "active" : ""}" data-dim-select="entity" data-dim-key="platforms">
              <option value="ALL">全部营业执照</option>
              ${entOpts.map((eo) => `<option value="${esc(eo.value)}" ${dim.entity === eo.value ? "selected" : ""}>${esc(eo.label)}</option>`).join("")}
            </select>
            <select class="dim-select ${dim.status !== "ALL" ? "active" : ""}" data-dim-select="status" data-dim-key="platforms">
              <option value="ALL">全部状态</option>
              <option value="alert" ${dim.status === "alert" ? "selected" : ""}>🔴 代理临期/待重交</option>
              <option value="opening" ${dim.status === "opening" ? "selected" : ""}>🟡 开店进行中</option>
              <option value="no_catalog" ${dim.status === "no_catalog" ? "selected" : ""}>⚪ 未记卖什么</option>
              <option value="ok" ${dim.status === "ok" ? "selected" : ""}>🟢 正常在用</option>
            </select>
            <input type="search" class="dim-search" data-dim-search="platforms" value="${esc(dim.q || "")}" placeholder="搜店名/商品/人..." />
            ${isDimDirty ? `<button type="button" class="dim-reset-btn" data-dim-reset="platforms">✕ 重置</button>` : ""}
          </div>
        </div>
        <div class="pills-row">
          <button type="button" class="fchip ${platCat === "ALL" ? "on" : ""}" data-plat-cat="ALL">全部平台 (${roleFiltered.length})</button>
          <button type="button" class="fchip ${platCat === "xianyu" ? "on" : ""}" data-plat-cat="xianyu">闲鱼 (${cntOf("xianyu")})</button>
          <button type="button" class="fchip ${platCat === "xhs" ? "on" : ""}" data-plat-cat="xhs">小红书 (${cntOf("xhs")})</button>
          <button type="button" class="fchip ${platCat === "wx" ? "on" : ""}" data-plat-cat="wx">微信 (${cntOf("wx")})</button>
          <button type="button" class="fchip ${platCat === "voucher" ? "on" : ""}" data-plat-cat="voucher">团购买券 (${cntOf("voucher")})</button>
          <button type="button" class="fchip ${platCat === "shops" ? "on" : ""}" data-plat-cat="shops">抖店 / 淘宝 / 京东 (${cntOf("shops")})</button>
          ${renderViewModeSwitch("platforms", effectiveDim.viewMode)}
        </div>
      </div>
    `;

    const mainBody = renderGroupedOrPagedRows("platforms", rows, {
      dim: effectiveDim,
      isAlertFn: isPlatAlert,
      groupDefs: {
        by_major: { label: "三大主营大类", getKeys: (p) => [p.biz_major_label || "未分类"] },
        by_staff: { label: "负责人员", getKeys: (p) => [p.operator_staff || "未分配人员"] },
        by_category: { label: "在卖品类/业务", getKeys: (p) => [p.selling_category || "暂未记在卖类目"] },
        by_entity: { label: "归属营业执照", getKeys: (p) => [p.business_entity_id ? `${p.entity_code} · ${(p.entity_name || "").replace(/^杭州市?/, "")}` : "独立非执照采购/引流号"] },
        by_platform: { label: "所属平台", getKeys: (p) => [p.platform_label] },
      },
      renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderPlatformGallery(subRows) : renderPlatTableRows(subRows),
      renderTableFn: (subRows) => renderPlatTableRows(subRows),
    });

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>账号矩阵 ${qTip("virtual_matrix")}</h2>
          <p class="vi-sub">${c.platforms.length} 个托管账号 · ${sellTotal} 家销售小店 · ${buyTotal} 个买券采购号 · ${mktTotal} 个社媒引流号</p>
        </div>
        <div class="vi-actions">
          <button type="button" class="btn btn-outline btn-sm" data-jump-view="store_directory">🏪 店铺大全分类</button>
          <button class="btn btn-primary btn-sm" data-open-create="platform_accounts">+ 新增账号</button>
        </div>
      </header>
      ${subTabsHtml}
      ${dimBarHtml}
      ${mainBody}
    `;
  }

  // ==================== 8B. 视图：店铺大全（极简两栏三级画廊：三大类 -> 12子品类实景 -> 官方品牌Logo钻取 -> 在售店铺） ====================
  const dirFoldState = { entity: false, item: false };

  function renderStoreDirectoryView(c) {
    const dim = getViewDim("store_directory", { groupBy: "by_category", pageSize: 12 });
    const allSales = c.platforms.filter((p) => p.account_role === "sales_only");
    const LG = window.LedgerGallery;
    const subcatVisualMap = (LG && LG.SUBCAT_VISUAL_MAP) || {};

    const itemTagsOf = (p) => {
      if (Array.isArray(p.selling_item_tags) && p.selling_item_tags.length) return p.selling_item_tags;
      const raw = (p.selling_items || p.virtual_biz_usage || "").trim();
      return raw ? raw.split(/[、,，/;\n]+/).map((s) => s.trim()).filter(Boolean) : [];
    };

    const majorDefs = [
      { key: "ALL", label: "全部" },
      { key: "virtual", label: "虚拟" },
      { key: "physical", label: "实物" },
      { key: "service", label: "服务" },
    ];
    const majorCounts = {
      ALL: allSales.length,
      virtual: allSales.filter((p) => p.biz_major_type === "virtual").length,
      physical: allSales.filter((p) => p.biz_major_type === "physical").length,
      service: allSales.filter((p) => p.biz_major_type === "service").length,
    };

    // 构建左侧 3 大类 -> 12 子品类树（按预设顺序 + 统计实有在售店铺）
    const catCountAll = new Map();
    const catMajorByName = new Map();
    for (const p of allSales) {
      const cat = p.selling_category || "未分类";
      catCountAll.set(cat, (catCountAll.get(cat) || 0) + 1);
      if (!catMajorByName.has(cat)) catMajorByName.set(cat, p.biz_major_type || "virtual");
    }

    const subCatGroups = [
      { major: "virtual", label: "虚拟卡券与票务" },
      { major: "physical", label: "实物数码与家电" },
      { major: "service", label: "技术与 AI 服务" },
    ].map((grp) => {
      const ordered = Object.entries(subcatVisualMap)
        .filter(([, meta]) => meta.major === grp.major)
        .map(([name]) => name);
      const extra = [...catCountAll.keys()].filter(
        (cat) => !ordered.includes(cat) && (catMajorByName.get(cat) || "virtual") === grp.major
      );
      const items = [...ordered, ...extra]
        .map((cat) => [cat, catCountAll.get(cat) || 0])
        .filter(([, cnt]) => cnt > 0);
      return { ...grp, items };
    }).filter((g) => g.items.length > 0);

    // 执照列表（折叠栏内）
    const entCounts = new Map();
    for (const p of allSales) {
      if (!p.business_entity_id) continue;
      if (!entCounts.has(p.business_entity_id)) {
        entCounts.set(p.business_entity_id, {
          id: p.business_entity_id,
          code: p.entity_code || "-",
          lp: p.legal_person_name || "-",
          subCat: p.selling_category || "-",
          cnt: 0,
        });
      }
      entCounts.get(p.business_entity_id).cnt += 1;
    }
    const entityList = [...entCounts.values()].sort((a, b) => a.code.localeCompare(b.code));

    // 具体商品列表（折叠栏内）
    const itemCountMap = new Map();
    for (const p of allSales) {
      for (const tg of itemTagsOf(p)) {
        itemCountMap.set(tg, (itemCountMap.get(tg) || 0) + 1);
      }
    }
    const itemEntries = [...itemCountMap.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh"));

    // 先按 大类 + 子品类 + 执照 + 搜索 过滤（用于构建当前层级可见的官方品牌墙）
    const preBrandRows = allSales.filter((p) => {
      if (dim.status !== "ALL" && p.biz_major_type !== dim.status) return false;
      if (dim.extra !== "ALL" && (p.selling_category || "未分类") !== dim.extra) return false;
      if (dim.entity !== "ALL" && p.business_entity_id !== dim.entity) return false;
      return dimMatchSearch(p, dim.q, [p.biz_major_label || "", p.legal_person_name || "", ...itemTagsOf(p)]);
    });

    // 品牌筛选（点击品牌官方 Logo 后只保留匹配该品牌的在售店铺）
    const activeBrandObj = dim.store && dim.store !== "ALL" && LG && LG.BRAND_BY_ID ? LG.BRAND_BY_ID[dim.store] : null;
    const rows = activeBrandObj
      ? preBrandRows.filter((p) => LG.detectStoreBrands(p).some((b) => b.id === activeBrandObj.id))
      : preBrandRows;

    // 分页参数（12 / 24 / 48）
    const pageSize = Math.max(12, Number(dim.pageSize || 12));
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    const page = Math.min(Math.max(1, Number(dim.page || 1)), totalPages);
    dim.page = page;
    const pagedRows = rows.slice((page - 1) * pageSize, page * pageSize);

    const isFiltered =
      dim.status !== "ALL" ||
      dim.extra !== "ALL" ||
      dim.entity !== "ALL" ||
      (dim.store && dim.store !== "ALL") ||
      Boolean((dim.q || "").trim());

    // L1 子品类实景卡片（未锁定单个子品类时展示）
    let categoryShowcaseHtml = "";
    if (dim.extra === "ALL" && dim.entity === "ALL" && !(dim.q || "").trim() && LG && LG.renderCategoryShowcase) {
      const visibleGroups = dim.status === "ALL" ? subCatGroups : subCatGroups.filter((g) => g.major === dim.status);
      const subcatCards = visibleGroups.flatMap((grp) =>
        grp.items.map(([name, count]) => ({
          name,
          major: grp.major,
          count,
        }))
      );
      if (subcatCards.length > 0) {
        categoryShowcaseHtml = `
          <div class="dir-stage-block">
            <div class="dir-stage-head">
              <strong>按细分子品类查看（点卡片进品牌官方 Logo 与在售店铺）</strong>
              <span class="cell-sub mono">${subcatCards.length} 个子类</span>
            </div>
            ${LG.renderCategoryShowcase(subcatCards, dim.extra)}
          </div>
        `;
      }
    }

    // L2 品牌/平台官方 Logo 钻取墙（进入具体子品类，或筛选品牌时展示）
    let brandWallHtml = "";
    if (LG && LG.renderBrandLogoWall && dim.extra !== "ALL") {
      const brandMap = new Map();
      const presetBrandIds = (subcatVisualMap[dim.extra] && subcatVisualMap[dim.extra].brands) || [];
      for (const p of preBrandRows) {
        for (const br of LG.detectStoreBrands(p)) {
          if (!brandMap.has(br.id)) brandMap.set(br.id, { brand: br, count: 0 });
          brandMap.get(br.id).count += 1;
        }
      }
      // 保持预设品牌顺序优先，随后按店铺数排序
      const orderedBrands = [];
      for (const bid of presetBrandIds) {
        if (brandMap.has(bid)) orderedBrands.push(brandMap.get(bid));
      }
      for (const item of brandMap.values()) {
        if (!presetBrandIds.includes(item.brand.id)) orderedBrands.push(item);
      }
      if (orderedBrands.length > 0) {
        brandWallHtml = `
          <div class="dir-stage-block">
            <div class="dir-stage-head">
              <strong>选择品牌 / 平台筛选</strong>
              ${activeBrandObj
                ? `<button type="button" class="btn btn-ghost btn-xs" data-dir-brand="ALL">显示本类全部 ${preBrandRows.length} 家店铺</button>`
                : `<span class="cell-sub">点下方官方 Logo 看该品牌在售店铺</span>`}
            </div>
            ${LG.renderBrandLogoWall(orderedBrands, activeBrandObj ? activeBrandObj.id : "")}
          </div>
        `;
      }
    }

    const activeEntityObj = dim.entity !== "ALL" ? entityList.find((e) => e.id === dim.entity) : null;
    const majorLabelNow = majorDefs.find((m) => m.key === dim.status)?.label || "全部";
    const breadcrumbParts = [
      `<button type="button" class="dir-crumb-btn ${!isFiltered ? "on" : ""}" data-dim-reset="store_directory">全部品类</button>`,
    ];
    if (dim.status !== "ALL") {
      breadcrumbParts.push(`<span class="dir-crumb-sep">›</span>`);
      breadcrumbParts.push(`<button type="button" class="dir-crumb-btn ${dim.extra === "ALL" && !activeBrandObj ? "on" : ""}" data-dir-major="${esc(dim.status)}">${esc(majorLabelNow)}</button>`);
    }
    if (dim.extra !== "ALL") {
      breadcrumbParts.push(`<span class="dir-crumb-sep">›</span>`);
      breadcrumbParts.push(`<button type="button" class="dir-crumb-btn ${!activeBrandObj ? "on" : ""}" data-dir-brand="ALL">${esc(dim.extra)}</button>`);
    }
    if (activeBrandObj) {
      breadcrumbParts.push(`<span class="dir-crumb-sep">›</span>`);
      breadcrumbParts.push(`<span class="dir-crumb-cur">${esc(activeBrandObj.name)}</span>`);
    }
    if (activeEntityObj) {
      breadcrumbParts.push(`<span class="dir-crumb-sep">›</span>`);
      breadcrumbParts.push(`<span class="dir-crumb-cur">${esc(activeEntityObj.code)} (${esc(activeEntityObj.lp)})</span>`);
    }

    const renderDirTable = (subRows) => `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>店铺与网址</th>
              <th>平台</th>
              <th>细分子品类</th>
              <th>主打商品 / 品牌</th>
              <th>营业执照</th>
              <th>委托人 / 运营</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${subRows.map((p) => {
              const tags = itemTagsOf(p).slice(0, 3);
              return `
                <tr>
                  <td>
                    <div class="store-name-line">
                      <strong>${esc(p.display_name)}</strong>
                      ${p.store_url ? `<a class="store-link-inline" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer">主页↗</a>` : ""}
                    </div>
                  </td>
                  <td><span class="badge badge-gray">${esc(p.platform_label)}</span></td>
                  <td><strong>${esc(p.selling_category || "未分类")}</strong></td>
                  <td>${esc(tags.join(" · ") || "暂未登记")}</td>
                  <td>${p.business_entity_id ? `<span class="link-chip mono" data-detail-entity="${esc(p.business_entity_id)}">${esc(p.entity_code)}</span>` : "-"}</td>
                  <td>${esc(p.legal_person_name || "-")} <span class="cell-sub">${esc(p.operator_staff || "-")}</span></td>
                  <td>
                    ${renderRowActions(
                      `<button type="button" class="btn btn-outline btn-xs" data-quick-catalog="${esc(p.id)}">🏷 卖什么</button>`,
                      [
                        `<button type="button" data-detail-plat="${esc(p.id)}">🔍 店铺档案穿透</button>`,
                        p.store_url ? `<a class="row-menu-link" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer">🌐 打开店铺主页 ↗</a>` : "",
                      ]
                    )}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div></div>
    `;

    const entFoldOpen = dirFoldState.entity || dim.entity !== "ALL";
    const itemFoldOpen = dirFoldState.item || Boolean((dim.q || "").trim() && itemCountMap.has(dim.q));

    const pagerHtml = rows.length > pageSize || totalPages > 1 ? `
      <div class="ledger-pager" style="margin-top:14px;">
        <span class="pager-meta">共 <strong class="mono">${rows.length}</strong> 家店铺 · 第 <strong class="mono">${page}</strong>/${totalPages} 页</span>
        <div class="op-btns">
          <select class="dim-select" data-dim-pagesize="store_directory">
            ${[12, 24, 48].map((sz) => `<option value="${sz}" ${pageSize === sz ? "selected" : ""}>每页 ${sz} 店</option>`).join("")}
          </select>
          <button type="button" class="btn btn-outline btn-xs" data-dim-page="${page - 1}" data-dim-key="store_directory" ${page <= 1 ? "disabled" : ""}>← 上一页</button>
          <button type="button" class="btn btn-outline btn-xs" data-dim-page="${page + 1}" data-dim-key="store_directory" ${page >= totalPages ? "disabled" : ""}>下一页 →</button>
        </div>
      </div>
    ` : "";

    const mainBody = rows.length === 0
      ? `
        <div class="panel-card" style="padding:40px 24px;text-align:center;color:var(--ink-muted);">
          <div style="font-size:15px;font-weight:700;color:var(--ink-primary);margin-bottom:6px;">当前筛选下暂无在售店铺</div>
          <button type="button" class="btn btn-outline btn-sm" style="margin-top:8px;" data-dim-reset="store_directory">查看全部店铺</button>
        </div>
      `
      : `
        ${dim.viewMode !== "table" && LG ? LG.renderPlatformGallery(pagedRows, { compactDirectory: true }) : renderDirTable(pagedRows)}
        ${pagerHtml}
      `;

    return `
      <header class="vi-head" style="margin-bottom:14px;">
        <div class="vi-title-row">
          <h2>店铺大全 ${qTip("virtual_matrix")}</h2>
        </div>
        <div class="vi-actions">
          <button type="button" class="btn btn-primary btn-sm" data-open-create="platform_accounts">+ 新增店铺</button>
        </div>
      </header>

      <div class="dir-topbar">
        <div class="dir-major-tabs">
          ${majorDefs.map((md) => `
            <button type="button"
              class="dir-major-tab ${dim.status === md.key ? "active" : ""}"
              data-dir-major="${md.key}">
              ${esc(md.label)} <span class="mono">${majorCounts[md.key]}</span>
            </button>
          `).join("")}
        </div>
        <div class="dir-topbar-right">
          <input type="search" class="dim-search dir-search" data-dim-search="store_directory" value="${esc(dim.q)}" placeholder="搜品牌、商品、店铺或委托人..." />
          <div class="gal-view-switch">
            <button type="button" class="gal-sw-btn ${dim.viewMode !== "table" ? "on" : ""}" data-dim-viewmode="gallery" data-dim-key="store_directory">⊞ 画廊</button>
            <button type="button" class="gal-sw-btn ${dim.viewMode === "table" ? "on" : ""}" data-dim-viewmode="table" data-dim-key="store_directory">≡ 表格</button>
          </div>
        </div>
      </div>

      <div class="dir-layout">
        <aside class="dir-rail">
          <div class="dir-rail-section">
            <button type="button" class="dir-rail-btn ${!isFiltered ? "active" : ""}" data-dim-reset="store_directory">
              <span>全部品类</span>
              <span class="dir-rail-cnt mono">${allSales.length}</span>
            </button>
            ${subCatGroups.map((grp) => `
              <div class="dir-rail-group">
                <div class="dir-rail-gtitle">${esc(grp.label)}</div>
                ${grp.items.map(([subCat, cnt]) => `
                  <button type="button"
                    class="dir-rail-btn ${dim.extra === subCat ? "active" : ""}"
                    data-dir-subcat="${esc(subCat)}"
                    data-dir-submajor="${esc(grp.major)}">
                    <span>${esc(subCat)}</span>
                    <span class="dir-rail-cnt mono">${cnt}</span>
                  </button>
                `).join("")}
              </div>
            `).join("")}
          </div>

          <details class="dir-rail-fold" data-dir-fold="entity" ${entFoldOpen ? "open" : ""}>
            <summary>按营业执照 / 委托人 <span class="mono">${entityList.length}</span></summary>
            <div class="dir-rail-fold-body">
              ${entityList.map((ent) => `
                <button type="button"
                  class="dir-rail-btn sm ${dim.entity === ent.id ? "active" : ""}"
                  data-dir-entity="${esc(ent.id)}"
                  title="${esc(ent.subCat)}">
                  <span>${esc(ent.code)} · ${esc(ent.lp)}</span>
                  <span class="dir-rail-cnt mono">${ent.cnt}</span>
                </button>
              `).join("")}
            </div>
          </details>

          <details class="dir-rail-fold" data-dir-fold="item" ${itemFoldOpen ? "open" : ""}>
            <summary>按具体商品/品牌反查 <span class="mono">${itemEntries.length}</span></summary>
            <div class="dir-rail-fold-body">
              ${itemEntries.map(([tg, cnt]) => `
                <button type="button"
                  class="dir-rail-btn sm ${dim.q === tg ? "active" : ""}"
                  data-dir-pick-item="${esc(tg)}">
                  <span>${esc(tg)}</span>
                  <span class="dir-rail-cnt mono">${cnt}</span>
                </button>
              `).join("")}
            </div>
          </details>
        </aside>

        <section class="dir-main">
          <div class="dir-main-meta">
            <nav class="dir-breadcrumb">${breadcrumbParts.join("")}</nav>
            <div class="op-btns">
              <span class="cell-sub">共 <b class="mono">${rows.length}</b> 家店铺</span>
              ${isFiltered ? `<button type="button" class="btn btn-ghost btn-xs" data-dim-reset="store_directory">✕ 重置</button>` : ""}
            </div>
          </div>
          ${categoryShowcaseHtml}
          ${brandWallHtml}
          ${categoryShowcaseHtml ? `<div class="dir-stage-head" style="margin-top:6px;"><strong>在售店铺画廊</strong><span class="cell-sub mono">${rows.length} 家</span></div>` : ""}
          ${mainBody}
        </section>
      </div>
    `;
  }

  // ==================== 9. 视图：家宽代理与专窗（多维透视 + 分页） ====================
  function renderProxyTable(rows) {
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>编号</th>
              <th>地区线路</th>
              <th>出口家宽 IP</th>
              <th>到期倒计时</th>
              <th>窗内不同平台账号 ${qTip("proxy_reuse")}</th>
              <th>独占绑定窗口</th>
              <th>操作 ${qTip("proxy_anti_direct")}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((px) => `
              <tr class="${px.days_left < 0 ? "row-danger" : px.days_left <= 7 ? "row-warn" : ""}">
                <td class="mono"><strong>${esc(px.proxy_code)}</strong></td>
                <td>${esc(px.isp_region)}<span class="cell-sub mono">${fenToYuan(px.monthly_cost_fen)}/月</span></td>
                <td class="mono"><strong>${esc(px.exit_ip)}</strong></td>
                <td>${proxyCountdownBadge(px.days_left, px.expires_at)} <span class="cell-sub mono">${esc(px.expires_at)}</span></td>
                <td>
                  ${window.LedgerGallery && window.LedgerGallery.renderProxyBoundStoresChips
                    ? window.LedgerGallery.renderProxyBoundStoresChips(px.reused_accounts)
                    : `<div class="matrix-tags">${px.reused_accounts.length === 0 ? `<span class="badge badge-gray">空闲备用</span>` : px.reused_accounts.slice(0, 2).map((r) => `<span class="badge badge-gray">${esc(r.platform_label)}:${esc(r.display_name)}</span>`).join("")}</div>`}
                </td>
                <td class="mono">${px.bound_window_count} 窗</td>
                <td>
                  ${renderRowActions(
                    px.days_left <= 7 ? `<button class="btn btn-success btn-xs" data-renew-proxy="${esc(px.id)}">+续1月</button>` : `<button class="btn btn-outline btn-xs" data-detail-proxy="${esc(px.id)}">穿透</button>`,
                    [
                      `<button type="button" data-detail-proxy="${esc(px.id)}">🔍 查看详情</button>`,
                      `<button type="button" data-renew-proxy="${esc(px.id)}">➕ 续费 1 个月</button>`,
                      `<button type="button" data-edit-table="proxy_ips" data-edit-id="${esc(px.id)}">✏️ 编辑代理</button>`,
                      `<button type="button" class="kebab-danger" data-del-table="proxy_ips" data-del-id="${esc(px.id)}">🗑 删除代理</button>`,
                    ]
                  )}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderNetworkAdsView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const storeOpts = idx.allStores.map((s) => ({ value: s.id, label: s.label }));
    let bodyHtml = "";

    if (state.netSubTab === "proxies") {
      const pxSorted = [...c.proxies].sort((a, b) => (a.days_left ?? 999) - (b.days_left ?? 999));
      const dim = getViewDim("net_proxies");
      const regions = [...new Set(pxSorted.map((p) => idx.proxyMeta(p).region))].sort((a, b) => a.localeCompare(b, "zh"));
      const base = pxSorted.filter((px) => {
        const m = idx.proxyMeta(px);
        if (dim.staff !== "ALL" && !m.staffs.includes(dim.staff)) return false;
        if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
        if (dim.extra !== "ALL" && m.region !== dim.extra) return false;
        return dimMatchSearch(px, dim.q, [...m.staffs, ...m.storeNames]);
      });
      const rows = base.filter((px) => {
        if (dim.status === "expired") return px.days_left !== null && px.days_left < 0;
        if (dim.status === "soon") return px.days_left !== null && px.days_left >= 0 && px.days_left <= 7;
        if (dim.status === "ok") return px.days_left === null || px.days_left > 7;
        if (dim.status === "idle") return !px.reused_accounts || px.reused_accounts.length === 0;
        return true;
      });
      bodyHtml = `
        ${renderLedgerDimBar("net_proxies", {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_store", label: "按店铺视角" },
            { key: "by_staff", label: "按负责人员" },
            { key: "by_region", label: "按地区线路" },
          ],
          selects: [
            { field: "staff", label: "负责人员", options: idx.allStaffs },
            { field: "store", label: "关联店铺", options: storeOpts },
            { field: "extra", label: "地区线路", options: regions },
          ],
          chips: [
            { value: "ALL", label: "全部家宽", count: base.length },
            { value: "expired", label: "已过期", count: base.filter((p) => p.days_left !== null && p.days_left < 0).length, dot: "red" },
            { value: "soon", label: "7天内临期", count: base.filter((p) => p.days_left !== null && p.days_left >= 0 && p.days_left <= 7).length, dot: "amb" },
            { value: "ok", label: "正常在用", count: base.filter((p) => p.days_left === null || p.days_left > 7).length, dot: "grn" },
            { value: "idle", label: "空闲备用", count: base.filter((p) => !p.reused_accounts || p.reused_accounts.length === 0).length },
          ],
        })}
        ${renderGroupedOrPagedRows("net_proxies", rows, {
          dim,
          isAlertFn: (px) => px.days_left !== null && px.days_left <= 7,
          groupDefs: {
            by_store: { label: "店铺视角", getKeys: (px) => idx.proxyMeta(px).storeNames },
            by_staff: { label: "负责人员", getKeys: (px) => idx.proxyMeta(px).staffs },
            by_region: { label: "地区线路", getKeys: (px) => [idx.proxyMeta(px).region] },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderProxiesGallery(subRows) : renderProxyTable(subRows),
          renderTableFn: (subRows) => renderProxyTable(subRows),
        })}
      `;
    } else {
      const dim = getViewDim("net_ads");
      const hosts = [...new Set(c.ads.map((w) => idx.adsMeta(w).host))].sort();
      const base = c.ads.filter((w) => {
        const m = idx.adsMeta(w);
        if (dim.staff !== "ALL" && !m.staffs.includes(dim.staff)) return false;
        if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
        if (dim.extra !== "ALL" && m.host !== dim.extra) return false;
        return dimMatchSearch(w, dim.q, [...m.staffs, ...m.storeNames]);
      });
      const rows = dim.status === "ALL" ? base : base.filter((w) => w.role_isolation === dim.status);
      bodyHtml = `
        ${renderLedgerDimBar("net_ads", {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_host", label: "按宿主机" },
            { key: "by_staff", label: "按负责人员" },
            { key: "by_store", label: "按店铺视角" },
          ],
          selects: [
            { field: "staff", label: "负责人员", options: idx.allStaffs },
            { field: "extra", label: "宿主机", options: hosts },
            { field: "store", label: "关联店铺", options: storeOpts },
          ],
          chips: [
            { value: "ALL", label: "全部专窗", count: base.length },
            { value: "sales_only", label: "销售专窗", count: base.filter((w) => w.role_isolation === "sales_only").length, dot: "grn" },
            { value: "purchase_only", label: "采购专窗", count: base.filter((w) => w.role_isolation === "purchase_only").length, dot: "amb" },
            { value: "marketing_only", label: "社媒专窗", count: base.filter((w) => w.role_isolation === "marketing_only").length },
          ],
        })}
        ${renderGroupedOrPagedRows("net_ads", rows, {
          dim,
          groupDefs: {
            by_host: { label: "宿主机（DDR3 集群）", getKeys: (w) => [idx.adsMeta(w).host] },
            by_staff: { label: "负责人员", getKeys: (w) => idx.adsMeta(w).staffs },
            by_store: { label: "店铺视角", getKeys: (w) => idx.adsMeta(w).storeNames },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderAdsWindowsGallery(subRows) : "",
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>窗口码</th><th>窗口名称</th><th>宿主与隔离</th><th>绑定家宽</th><th>登录账号 ${qTip("adspower_blind_custody")}</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((w) => `
                  <tr>
                    <td class="mono"><strong>${esc(w.profile_code)}</strong></td>
                    <td><strong>${esc(w.window_name)}</strong><span class="cell-sub mono">${esc(w.ads_user_id)}</span></td>
                    <td>${roleBadge(w.role_isolation)}<span class="cell-sub mono">${esc(w.host_device_code || "-")}</span></td>
                    <td><span class="link-chip mono" data-detail-proxy="${esc(w.proxy_ip_id)}">${esc(w.proxy_code)} (${esc(w.proxy_exit_ip)})</span></td>
                    <td>${w.bound_accounts.map((a) => `<span class="badge badge-gray">${esc(a.platform_label)}:${esc(a.display_name)}</span>`).join(" ") || "-"}</td>
                    <td>${renderRowActions(`<button type="button" class="btn btn-outline btn-xs" data-open-adspower-win="${esc(w.id)}">启动</button>`, [`<button type="button" data-edit-table="adspower_profiles" data-edit-id="${esc(w.id)}">✏️ 编辑窗口</button>`])}</td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    }

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>家宽代理 ${qTip("proxy_reuse")}</h2>
          <p class="vi-sub">${c.proxies.length} 条独享家宽 · ${c.ads.length} 个指纹专窗 · 支持按店铺 / 人员 / 地区分组穿透</p>
        </div>
        <div class="vi-actions">
          <button class="btn btn-primary btn-sm" data-open-create="${state.netSubTab === "adspower" ? "adspower_profiles" : "proxy_ips"}">${state.netSubTab === "adspower" ? "+ 新增专窗" : "+ 新增家宽"}</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${state.netSubTab === "proxies" ? "on" : ""}" data-net-sub="proxies"><span>1. 家宽代理</span><em>${c.proxies.length}</em></button>
          <button type="button" class="sn-tab ${state.netSubTab === "adspower" ? "on" : ""}" data-net-sub="adspower"><span>2. 店铺专窗</span><em>${c.ads.length}</em></button>
        </div>
      </nav>
      ${bodyHtml}
    `;
  }

  // ==================== 10. 视图：设备号卡（多维透视 + 分页） ====================
  function renderDeviceGroupTable(rows) {
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>资产码 / 设备</th>
              <th>型号与原值 ${qTip("asset_retire_guard")}</th>
              <th>负载温度</th>
              <th>在岗网络状态 ${qTip("loc_corp_net_policy")}</th>
              <th>插卡槽位</th>
              <th>负责与协议</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((d) => {
              const lvl = d.loc_net_compliance_level || "green";
              const bCls = lvl === "red" ? "badge-red" : lvl === "amber" ? "badge-amber" : "badge-green";
              const trCls = lvl === "red" || (d.temp_c >= 75) || (d.device_kind !== "adspower_pc_host" && d.temp_c >= 40) ? "row-danger" : "";
              return `
                <tr class="${trCls}">
                  <td class="mono"><strong>${esc(d.asset_no || "-")}</strong><span class="cell-sub mono">${esc(d.device_code)}</span></td>
                  <td><strong>${esc(d.brand_model)}</strong><span class="cell-sub mono">原值 ${fenToYuan(d.purchase_cost_fen || 0)}</span></td>
                  <td class="mono">CPU ${d.cpu_load_pct ?? 15}% · <strong style="color:${(d.device_kind === "adspower_pc_host" ? d.temp_c >= 75 : d.temp_c >= 40) ? "var(--red-ink)" : "var(--green)"}">${d.temp_c ?? 34}℃</strong><span class="cell-sub mono">${esc(d.ram_summary_text || "-")}</span></td>
                  <td><span class="badge ${bCls}">${esc(d.loc_net_compliance_label || "在司·公司网")}</span><span class="cell-sub mono">${esc(d.geo_location_label || d.workstation_loc)}</span></td>
                  <td>${d.sim_slot_1_id ? `<span class="link-chip mono" data-detail-sim="${esc(d.sim_slot_1_id)}">${maskStr(d.slot_1_phone, "phone")}</span>` : `<span class="cell-sub">卡1空</span>`}${d.sim_slot_2_id ? ` <span class="link-chip mono" data-detail-sim="${esc(d.sim_slot_2_id)}">${maskStr(d.slot_2_phone, "phone")}</span>` : ""}</td>
                  <td><strong>${esc(d.custodian_staff)}</strong><span class="cell-sub mono">${esc(d.control_agreement_no || "已签")}</span></td>
                  <td>${renderRowActions(`<button type="button" class="btn btn-outline btn-xs" data-detail-device="${esc(d.id)}">详情</button>`, [`<button type="button" data-edit-table="physical_devices" data-edit-id="${esc(d.id)}">✏️ 编辑设备</button>`])}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderDevicesView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const dim = getViewDim("devices");
    const hosts = c.devices.filter((d) => d.device_kind === "adspower_pc_host");
    const buyPhones = c.devices.filter((d) => d.device_kind === "procurement_phone");
    const sellPhones = c.devices.filter((d) => d.device_kind !== "adspower_pc_host" && d.device_kind !== "procurement_phone");
    const violDevices = c.devices.filter((d) => d.loc_net_compliance_level === "red" || d.loc_net_compliance_level === "amber");
    const tab = state.devTab || "all";
    const tabBase = tab === "hosts" ? hosts : tab === "sell" ? sellPhones : tab === "buy" ? buyPhones : tab === "alerts" ? violDevices : c.devices;

    const isDevAlert = (d) => d.loc_net_compliance_level === "red" || (d.temp_c >= 75) || (d.device_kind !== "adspower_pc_host" && d.temp_c >= 40);
    const storeOpts = idx.allStores.map((s) => ({ value: s.id, label: s.label }));

    const filteredBase = tabBase.filter((d) => {
      const m = idx.deviceMeta(d);
      if (dim.staff !== "ALL" && m.staff !== dim.staff) return false;
      if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
      return dimMatchSearch(d, dim.q, [m.staff, ...m.storeNames]);
    });
    const shown = filteredBase.filter((d) => {
      if (dim.status === "red") return isDevAlert(d);
      if (dim.status === "amber") return d.loc_net_compliance_level === "amber";
      if (dim.status === "ok") return !isDevAlert(d) && d.loc_net_compliance_level !== "amber";
      return true;
    });

    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>设备号卡 ${qTip("asset_retire_guard")}</h2>
          <p class="vi-sub">${c.devices.length} 台受控设备 · 按领用员工 / 关联店铺 / 合规状态分层管控</p>
        </div>
        <div class="vi-actions">
          <button class="btn btn-outline btn-sm" data-jump-view="sims">号卡台账</button>
          <button class="btn btn-primary btn-sm" data-open-create="physical_devices">+ 新增设备</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${tab === "all" ? "on" : ""}" data-dev-tab="all"><span>1. 全部设备</span><em>${c.devices.length}</em></button>
          <button type="button" class="sn-tab ${tab === "hosts" ? "on" : ""}" data-dev-tab="hosts"><span>2. DDR3 主机</span><em>${hosts.length}</em></button>
          <button type="button" class="sn-tab ${tab === "sell" ? "on" : ""}" data-dev-tab="sell"><span>3. 业务/群控机</span><em>${sellPhones.length}</em></button>
          <button type="button" class="sn-tab ${tab === "buy" ? "on" : ""}" data-dev-tab="buy"><span>4. 采购群控机</span><em>${buyPhones.length}</em></button>
          ${violDevices.length > 0 ? `<button type="button" class="sn-tab ${tab === "alerts" ? "on" : ""}" data-dev-tab="alerts"><span>5. 异常告警</span><em>${violDevices.length}</em></button>` : ""}
        </div>
      </nav>
      ${renderLedgerDimBar("devices", {
        dim,
        supportsGallery: true,
        groups: [
          { key: "flat", label: "平铺分页" },
          { key: "by_staff", label: "按领用人员" },
          { key: "by_store", label: "按店铺视角" },
          { key: "by_status", label: "按合规状态" },
        ],
        selects: [
          { field: "staff", label: "领用人员", options: idx.allStaffs },
          { field: "store", label: "关联店铺", options: storeOpts },
        ],
        chips: [
          { value: "ALL", label: "全部", count: filteredBase.length },
          { value: "red", label: "违规/高温", count: filteredBase.filter(isDevAlert).length, dot: "red" },
          { value: "amber", label: "待巡检", count: filteredBase.filter((d) => d.loc_net_compliance_level === "amber").length, dot: "amb" },
          { value: "ok", label: "在岗正常", count: filteredBase.filter((d) => !isDevAlert(d) && d.loc_net_compliance_level !== "amber").length, dot: "grn" },
        ],
      })}
      ${renderGroupedOrPagedRows("devices", shown, {
        dim,
        isAlertFn: isDevAlert,
        groupDefs: {
          by_staff: { label: "领用人员", getKeys: (d) => [idx.deviceMeta(d).staff] },
          by_store: { label: "店铺视角", getKeys: (d) => idx.deviceMeta(d).storeNames },
          by_status: { label: "在岗合规状态", getKeys: (d) => [isDevAlert(d) ? "🔴 违规或高温预警" : d.loc_net_compliance_level === "amber" ? "🟡 居家/待核查" : "🟢 在岗正常合规"] },
        },
        renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderDevicesGallery(subRows) : renderDeviceGroupTable(subRows),
        renderTableFn: (subRows) => renderDeviceGroupTable(subRows),
      })}
    `;
  }

  // ==================== 11. 视图：号卡话费（一主4副 · 只充主号透视 + 分页） ====================
  function renderSimRowsTable(rows) {
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead><tr><th>手机号</th><th>运营商 / 主副关系 ${qTip("sim_1m4s")}</th><th>实名与保管人</th><th>插槽</th><th>话费池与月租 ${qTip("sim_fee_oa")}</th><th>合约到期 ${qTip("external_sim")}</th><th>操作</th></tr></thead>
          <tbody>
            ${rows.map((s) => {
              const isMaster = s.card_category === "company_master";
              const isSub = !s.needs_direct_recharge;
              const bal = s.billing_mode === "shared_master" ? s.effective_balance_fen : s.balance_fen;
              const relBadge = isMaster
                ? `<span class="badge badge-blue">主卡 · 带${s.sub_count || 0}/4副</span>`
                : isSub
                  ? `<span class="badge badge-gray">副卡 · 免充</span> <span class="cell-sub mono">→ 随主号 ${maskStr(s.recharge_target_phone, "phone")}</span>`
                  : simCategoryBadge(s.card_category);
              const feeCell = isMaster
                ? `<strong style="color:${s.is_low_balance ? "var(--red)" : "var(--green)"}">主号池 ${fenToYuan(bal)}</strong><span class="cell-sub">含副卡合计 ${fenToYuan(s.group_monthly_rent_fen || s.monthly_rent_fen)}/月</span>`
                : isSub
                  ? `<span class="cell-sub" style="color:${s.master_is_low_balance ? "var(--amber-ink)" : "var(--green)"}">走主号池 ${fenToYuan(bal)}</span><span class="cell-sub">月租 ${fenToYuan(s.monthly_rent_fen)} 随主号扣</span>`
                  : `<strong style="color:${s.is_low_balance ? "var(--red)" : "var(--green)"}">${fenToYuan(bal)}</strong><span class="cell-sub">${fenToYuan(s.monthly_rent_fen)}/月</span>`;
              const primaryBtn = isSub
                ? `<button type="button" class="btn btn-outline btn-xs" data-detail-sim="${esc(s.recharge_target_sim_id)}">去充主号</button>`
                : `<button type="button" class="btn ${s.is_low_balance ? "btn-red" : "btn-outline"} btn-xs" data-detail-sim="${esc(s.id)}">${isMaster ? "充主号" : "详情"}</button>`;
              return `
              <tr class="${s.is_low_balance ? "row-danger" : s.is_contract_expiring ? "row-warn" : ""}">
                <td class="mono"><strong>${maskStr(s.phone_number, "phone")}</strong></td>
                <td>${esc(s.carrier)} · ${relBadge}</td>
                <td><strong>${esc(s.real_name_holder)}</strong><span class="cell-sub">保管：${esc(s.custodian_staff || "-")}</span></td>
                <td class="mono">${esc(s.device_slot_label)}</td>
                <td class="mono">${feeCell}</td>
                <td>${s.is_external ? `<span class="badge ${s.is_contract_expiring ? "badge-amber" : "badge-gray"}">剩 ${s.contract_days_left} 天</span>` : `<span class="cell-sub">${isSub ? "随主号扣费" : "长期自有"}</span>`}</td>
                <td>${renderRowActions(primaryBtn, [
                  isSub ? `<button type="button" data-detail-sim="${esc(s.id)}">🔍 查看副卡详情</button>` : "",
                  `<button type="button" data-edit-table="sim_cards" data-edit-id="${esc(s.id)}">✏️ 编辑号卡</button>`,
                ])}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderSimsView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const alertSims = c.sims.filter((s) => s.is_low_balance || s.is_contract_expiring);
    const allBindings = (state.boot.phone_bindings || []).filter((b) => matchSearch(b));
    const tab = state.simTab || "all";
    const storeOpts = idx.allStores.map((s) => ({ value: s.id, label: s.label }));
    const carriers = [...new Set(c.sims.map((s) => s.carrier).filter(Boolean))].sort();

    let bodyHtml = "";
    if (tab === "quotas") {
      const dim = getViewDim("sims:quotas");
      const rows = c.quotas.filter((q) => dimMatchSearch(q, dim.q));
      bodyHtml = `
        ${renderLedgerDimBar("sims:quotas", { dim, searchPlaceholder: "搜实名人 / 运营商..." })}
        ${renderGroupedOrPagedRows("sims:quotas", rows, {
          dim,
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>实名人</th><th>运营商</th><th>上限</th><th>原自用</th><th>公司可开</th><th>已开</th><th>余量</th><th>操作</th></tr></thead>
              <tbody>
                ${subRows.map((q) => `
                  <tr>
                    <td><strong>${esc(q.holder_name)}</strong></td>
                    <td><span class="badge badge-gray">${esc(q.carrier)}</span></td>
                    <td class="mono">${q.statutory_limit} 张</td>
                    <td class="mono">${q.existing_personal_cards} 张</td>
                    <td class="mono"><strong>${q.max_company_openable} 张</strong></td>
                    <td class="mono">${q.opened_company_cards} 张</td>
                    <td>${q.remaining_slots <= 0 ? `<span class="badge badge-amber">已满</span>` : `<span class="badge badge-green">余 ${q.remaining_slots} 张</span>`}</td>
                    <td><button class="btn btn-outline btn-xs" data-edit-table="carrier_quotas" data-edit-id="${esc(q.id)}">编辑</button></td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}`;
    } else if (tab === "fees") {
      const dim = getViewDim("sims:fees");
      const rows = c.simFees.filter((f) => dimMatchSearch(f, dim.q));
      bodyHtml = `
        ${renderLedgerDimBar("sims:fees", { dim, searchPlaceholder: "搜手机号 / 单号 / 备注..." })}
        ${renderGroupedOrPagedRows("sims:fees", rows, {
          dim,
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>日期</th><th>手机号</th><th>类型</th><th>金额</th><th>余额</th><th>单号</th><th>备注</th></tr></thead>
              <tbody>
                ${subRows.map((f) => `
                  <tr>
                    <td class="mono">${esc(f.occurred_date)}</td>
                    <td class="mono">${maskStr(f.phone_number, "phone")}</td>
                    <td><span class="badge ${f.amount_fen >= 0 ? "badge-green" : "badge-gray"}">${f.change_type === "recharge" ? "充值" : "扣费"}</span></td>
                    <td class="mono"><strong>${f.amount_fen >= 0 ? "+" : ""}${fenToYuan(f.amount_fen)}</strong></td>
                    <td class="mono">${fenToYuan(f.balance_after_fen)}</td>
                    <td><span class="badge badge-gray">${esc(f.oa_approval_ref)}</span></td>
                    <td>${esc(f.notes)}</td>
                  </tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}`;
    } else if (tab === "bindings") {
      const dim = getViewDim("sims:bindings");
      const rows = allBindings.filter((b) => dimMatchSearch(b, dim.q));
      bodyHtml = `
        ${renderLedgerDimBar("sims:bindings", { dim, searchPlaceholder: "搜平台 / 关联对象 / 角色..." })}
        ${renderGroupedOrPagedRows("sims:bindings", rows, {
          dim,
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>手机号</th><th>平台</th><th>关联对象</th><th>角色</th><th>紧急度</th></tr></thead>
              <tbody>
                ${subRows.map((b) => {
                  const sim = state.boot.sim_cards.find((s) => s.id === b.sim_card_id) || {};
                  return `<tr><td><span class="link-chip mono" data-detail-sim="${esc(b.sim_card_id)}">${maskStr(sim.phone_number || "", "phone")}</span></td><td><strong>${esc(b.platform_or_org)}</strong></td><td>${esc(b.target_name_snapshot)}</td><td>${esc(b.binding_role)}</td><td><span class="badge ${b.rebind_priority === "critical" ? "badge-red" : "badge-amber"}">${esc(b.rebind_priority)}</span></td></tr>`;
                }).join("")}
              </tbody>
            </table></div></div>`,
        })}`;
    } else {
      const dim = getViewDim("sims:cards");
      const simBase = (tab === "alerts" ? alertSims : c.sims).filter((s) => {
        const m = idx.simMeta(s);
        if (dim.staff !== "ALL" && !m.staffs.includes(dim.staff)) return false;
        if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
        if (dim.extra !== "ALL" && s.carrier !== dim.extra) return false;
        return dimMatchSearch(s, dim.q, [...m.staffs, ...m.storeNames]);
      });
      const shownSims = simBase.filter((s) => {
        if (dim.status === "master_only") return s.needs_direct_recharge;
        if (dim.status === "low") return s.is_low_balance;
        if (dim.status === "expiring") return s.is_contract_expiring;
        if (dim.status === "ok") return !s.is_low_balance && !s.is_contract_expiring;
        return true;
      }).sort((a, b) => Number(b.is_low_balance || b.is_contract_expiring) - Number(a.is_low_balance || a.is_contract_expiring));

      const masterSimById = Object.fromEntries(c.sims.filter((x) => x.card_category === "company_master").map((x) => [x.id, x]));
      const rechargeCardCount = simBase.filter((s) => s.needs_direct_recharge).length;

      bodyHtml = `
        ${renderLedgerDimBar("sims:cards", {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_master", label: "按主副号组" },
            { key: "by_staff", label: "按保管/人员" },
            { key: "by_store", label: "按店铺视角" },
            { key: "by_carrier", label: "按运营商" },
          ],
          selects: [
            { field: "staff", label: "保管/人员", options: idx.allStaffs },
            { field: "store", label: "关联店铺", options: storeOpts },
            { field: "extra", label: "运营商", options: carriers },
          ],
          chips: [
            { value: "ALL", label: "全部号卡", count: simBase.length },
            { value: "master_only", label: "只需充值主号/独立号", count: rechargeCardCount },
            { value: "low", label: "低余额", count: simBase.filter((s) => s.is_low_balance).length, dot: "red" },
            { value: "expiring", label: "合约临期", count: simBase.filter((s) => s.is_contract_expiring).length, dot: "amb" },
            { value: "ok", label: "正常在用", count: simBase.filter((s) => !s.is_low_balance && !s.is_contract_expiring).length, dot: "grn" },
          ],
        })}
        ${renderGroupedOrPagedRows("sims:cards", shownSims, {
          dim,
          isAlertFn: (s) => s.is_low_balance || s.is_contract_expiring,
          groupDefs: {
            by_master: {
              label: "主副号话费组",
              getKeys: (s) => {
                if (s.card_category === "company_master") {
                  return [`📌 主号 ${maskStr(s.phone_number, "phone")}（${s.carrier} · 1主${s.sub_count || 0}副 · 只充此主号）`];
                }
                if (s.card_category === "company_sub" && s.master_sim_id && masterSimById[s.master_sim_id]) {
                  const m = masterSimById[s.master_sim_id];
                  return [`📌 主号 ${maskStr(m.phone_number, "phone")}（${m.carrier} · 1主${m.sub_count || 0}副 · 只充此主号）`];
                }
                return ["💳 独立/第三方授权合约卡（各自单独充值）"];
              },
            },
            by_staff: { label: "保管人与使用员工", getKeys: (s) => idx.simMeta(s).staffs },
            by_store: { label: "店铺视角", getKeys: (s) => idx.simMeta(s).storeNames },
            by_carrier: { label: "运营商", getKeys: (s) => [s.carrier || "其他"] },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderSimsGallery(subRows) : renderSimRowsTable(subRows),
          renderTableFn: (subRows) => renderSimRowsTable(subRows),
        })}
      `;
    }

    const totalNeedRecharge = c.sims.filter((s) => s.needs_direct_recharge).length;
    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2>号卡话费 ${qTip("sim_1m4s")}</h2>
          <p class="vi-sub">${c.sims.length} 张手机卡 · 仅需盯 ${totalNeedRecharge} 张主号/独立号充值（副卡随主号自动扣费，不用单充）· ${alertSims.length} 张告警</p>
        </div>
        <div class="vi-actions">
          <button class="btn btn-primary btn-sm" data-open-create="${tab === "quotas" ? "carrier_quotas" : "sim_cards"}">${tab === "quotas" ? "+ 登记配额" : "+ 新增号卡"}</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          <button type="button" class="sn-tab ${tab === "all" ? "on" : ""}" data-sim-tab="all"><span>1. 全部号卡</span><em>${c.sims.length}</em></button>
          <button type="button" class="sn-tab ${tab === "alerts" ? "on" : ""}" data-sim-tab="alerts"><span>2. 欠费与临期</span><em>${alertSims.length}</em></button>
          <button type="button" class="sn-tab ${tab === "quotas" ? "on" : ""}" data-sim-tab="quotas"><span>3. 开卡配额</span><em>${c.quotas.length}</em></button>
          <button type="button" class="sn-tab ${tab === "fees" ? "on" : ""}" data-sim-tab="fees"><span>4. 话费流水</span><em>${c.simFees.length}</em></button>
          <button type="button" class="sn-tab ${tab === "bindings" ? "on" : ""}" data-sim-tab="bindings"><span>5. 关联索引</span><em>${allBindings.length}</em></button>
        </div>
      </nav>
      ${bodyHtml}
    `;
  }

  // ==================== 12B. 视图：密码专窗（双层极简平铺） ====================
  const VAULT_CAT_META = [
    { key: "platform", label: "1. 店铺与平台" },
    { key: "alipay", label: "2. 企业支付宝" },
    { key: "network_ads", label: "3. 专窗与代理" },
    { key: "gov_tax", label: "4. 税局与年报" },
    { key: "device_sim", label: "5. 手机与号卡" },
  ];

  function renderVaultSecretRowActions(v) {
    const unlocked = isVaultUnlocked();
    const sec = state.revealedSecrets[v.id];
    const syncMenuBtn = v.adspower_profile_id
      ? `<button type="button" data-sync-adspower-cred="${esc(v.id)}" data-ads-profile-id="${esc(v.adspower_profile_id)}">🔄 同步专窗</button>`
      : "";
    if (!unlocked) {
      return renderRowActions(
        `<button type="button" class="btn btn-amber btn-xs" data-vault-reveal="${esc(v.id)}">扫码查看</button>`,
        [syncMenuBtn]
      );
    }
    const primaryBtn = sec
      ? `<button type="button" class="btn btn-outline btn-xs" data-vault-hide="${esc(v.id)}">隐藏</button>`
      : `<button type="button" class="btn btn-primary btn-xs" data-vault-reveal="${esc(v.id)}">显密</button>`;
    return renderRowActions(primaryBtn, [
      v.has_login_pwd ? `<button type="button" data-vault-copy="${esc(v.id)}" data-copy-field="login_password">📋 复制登录密码</button>` : "",
      v.has_secondary_pwd ? `<button type="button" data-vault-copy="${esc(v.id)}" data-copy-field="secondary_password">📋 复制二级密码</button>` : "",
      syncMenuBtn,
      `<button type="button" data-vault-edit="${esc(v.id)}">✏️ 编辑条目</button>`,
    ]);
  }

  function renderVaultRowsTable(rows) {
    const unlocked = isVaultUnlocked();
    return `
      <div class="panel-card"><div class="table-wrap">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>业务对象</th>
              <th>登录账号</th>
              <th>登录密码 ${qTip("vault_envelope")}</th>
              <th>二级密码</th>
              <th>专窗与动态码 ${qTip("adspower_blind_custody")}</th>
              <th>轮换日期</th>
              <th>操作 ${qTip("vault_2fa")}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((v) => {
              const sec = unlocked ? state.revealedSecrets[v.id] : null;
              return `
                <tr>
                  <td>
                    <strong>${esc(v.title)}</strong>
                    <span class="cell-sub">${v.assigned_staff ? `授权员工：${esc(v.assigned_staff)}` : "仅老板可见"}</span>
                    ${sec && sec.recovery_note ? `<span class="cell-sub" style="color:var(--blue-dark);">${esc(sec.recovery_note)}</span>` : ""}
                  </td>
                  <td class="mono"><strong>${esc(v.login_account)}</strong> <button type="button" class="btn btn-ghost btn-xs" data-copy-raw="${esc(v.login_account)}">复制</button></td>
                  <td class="mono">${sec ? `<span class="secret-pill"><code>${esc(sec.login_password || "-")}</code></span>` : `<span class="cell-sub mono">••••••••</span>`}</td>
                  <td class="mono"><span class="cell-sub">${esc(v.secondary_label)}</span> ${!v.has_secondary_pwd ? "" : sec ? `<span class="secret-pill"><code>${esc(sec.secondary_password)}</code></span>` : `<span class="cell-sub mono">••••••</span>`}</td>
                  <td class="mono">${v.adspower_sync_status === "synced" ? `<span class="badge badge-gray">已同步专窗</span> ` : ""}${!(v.has_sub_totp || v.has_totp) ? "-" : sec && sec.sub_totp_code ? `<span class="badge badge-green mono">${esc(sec.sub_totp_code)}</span>` : `<span class="badge badge-gray">托管动态码</span>`}</td>
                  <td class="mono">${esc(v.password_rotated_at)}</td>
                  <td>${renderVaultSecretRowActions(v)}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div></div>
    `;
  }

  function renderVaultView(c) {
    const idx = buildLedgerLinkIndex(state.boot);
    const vMeta = state.boot.vault || { total_count: 0, audit_logs: [] };
    const items = c.vaultItems || [];
    const unlocked = isVaultUnlocked();
    const tab = state.vaultTab || "platform";
    const logs = vMeta.audit_logs || [];
    const storeOpts = idx.allStores.map((s) => ({ value: s.id, label: s.label }));
    const vaultStaffOpts = [...idx.allStaffs, "仅老板可见"];

    let bodyHtml = "";
    if (tab === "audit") {
      const dim = getViewDim("vault:audit");
      const logRows = logs.filter((lg) => dimMatchSearch(lg, dim.q));
      bodyHtml = `
        ${renderLedgerDimBar("vault:audit", { dim, searchPlaceholder: "搜审计动作 / 账号 / 终端..." })}
        ${renderGroupedOrPagedRows("vault:audit", logRows, {
          dim,
          renderTableFn: (subRows) => `
            <div class="panel-card"><div class="table-wrap"><table class="ledger-table">
              <thead><tr><th>时间</th><th>动作</th><th>验证方式</th><th>目标</th><th>终端</th><th>详情</th></tr></thead>
              <tbody>
                ${subRows.map((lg) => `<tr><td class="mono">${esc(lg.occurred_at)}</td><td><span class="badge ${lg.action.includes("FAIL") ? "badge-red" : lg.action === "REVEAL_SECRET" ? "badge-amber" : "badge-gray"}">${esc(lg.action)}</span></td><td>${esc(lg.auth_method)}</td><td><strong>${esc(lg.target_title)}</strong></td><td class="mono">${esc(lg.client_ip)}</td><td>${esc(lg.detail)}</td></tr>`).join("")}
              </tbody>
            </table></div></div>`,
        })}
      `;
    } else {
      const dimKey = `vault:${tab}`;
      const dim = getViewDim(dimKey);
      const tabItems = items.filter((x) => x.category === tab);
      const base = tabItems.filter((v) => {
        const m = idx.vaultMeta(v);
        if (dim.staff !== "ALL" && m.staff !== dim.staff) return false;
        if (dim.store !== "ALL" && !m.storeIds.includes(dim.store)) return false;
        return dimMatchSearch(v, dim.q, [m.staff, ...m.storeNames]);
      });
      const shown = base.filter((v) => {
        if (dim.status === "synced") return v.adspower_sync_status === "synced";
        if (dim.status === "totp") return Boolean(v.has_sub_totp || v.has_totp);
        if (dim.status === "boss") return !v.assigned_staff;
        return true;
      });
      bodyHtml = `
        ${renderLedgerDimBar(dimKey, {
          dim,
          supportsGallery: true,
          groups: [
            { key: "flat", label: "平铺分页" },
            { key: "by_staff", label: "按授权员工" },
            { key: "by_store", label: "按店铺视角" },
            { key: "by_sync", label: "按专窗同步" },
          ],
          selects: [
            { field: "staff", label: "授权人员", options: vaultStaffOpts },
            { field: "store", label: "关联店铺", options: storeOpts },
          ],
          chips: [
            { value: "ALL", label: "全部凭据", count: base.length },
            { value: "synced", label: "已同步专窗", count: base.filter((v) => v.adspower_sync_status === "synced").length, dot: "grn" },
            { value: "totp", label: "含动态码", count: base.filter((v) => v.has_sub_totp || v.has_totp).length },
            { value: "boss", label: "仅老板可见", count: base.filter((v) => !v.assigned_staff).length, dot: "amb" },
          ],
        })}
        ${renderGroupedOrPagedRows(dimKey, shown, {
          dim,
          groupDefs: {
            by_staff: { label: "授权人员", getKeys: (v) => [idx.vaultMeta(v).staff] },
            by_store: { label: "店铺视角", getKeys: (v) => idx.vaultMeta(v).storeNames },
            by_sync: { label: "专窗同步状态", getKeys: (v) => [v.adspower_sync_status === "synced" ? "🟢 已同步指纹专窗" : "⚪ 未同步/非专窗凭据"] },
          },
          renderGalleryFn: (subRows) => window.LedgerGallery ? window.LedgerGallery.renderVaultGallery(subRows) : renderVaultRowsTable(subRows),
          renderTableFn: (subRows) => renderVaultRowsTable(subRows),
        })}
      `;
    }

    const gLogo = window.LedgerGallery ? window.LedgerGallery.assetUrl("/assets/brands/google_authenticator.webp") : "/assets/brands/google_authenticator.webp";
    return `
      <header class="vi-head">
        <div class="vi-title-row">
          <h2 style="display:flex;align-items:center;gap:8px;"><img src="${esc(gLogo)}" alt="Google Authenticator" class="gauth-icon-md" /><span>密码专窗 · Google Authenticator</span> ${qTip("vault_2fa")}</h2>
          <p class="vi-sub">Google 验证器二次保护 · 共 ${items.length} 条加密凭据 · ${unlocked ? `已解锁（剩 ${formatMMSS(state.vaultTimerSec)}）` : "当前已安全锁定，支持按授权员工 / 店铺分组查看"}</p>
        </div>
        <div class="vi-actions">
          ${unlocked ? `<button type="button" class="btn btn-amber btn-sm" id="btn-vault-lock-page">立即上锁</button>` : `<button type="button" class="btn btn-outline btn-sm" data-open-vault-modal="1">扫码解锁</button>`}
          <button type="button" class="btn btn-primary btn-sm" data-vault-create="1">+ 新增密码</button>
        </div>
      </header>
      <nav class="vi-subnav">
        <div class="subnav-tabs">
          ${VAULT_CAT_META.map((m) => `<button type="button" class="sn-tab ${tab === m.key ? "on" : ""}" data-vault-tab="${m.key}"><span>${m.label}</span><em>${items.filter((x) => x.category === m.key).length}</em></button>`).join("")}
          <button type="button" class="sn-tab ${tab === "audit" ? "on" : ""}" data-vault-tab="audit"><span>6. 审计日志</span><em>${logs.length}</em></button>
        </div>
      </nav>
      ${bodyHtml}
    `;
  }

  function updateTopbarBreadcrumb() {
    const grp = document.getElementById("tb-group-name");
    const vw = document.getElementById("tb-view-name");
    if (!grp || !vw) return;
    const allNav = [
      ...BOSS_NAV_ITEMS, ...BOSS_RESERVE_NAV_ITEMS,
      ...GM_NAV_ITEMS, ...GM_RESERVE_NAV_ITEMS,
      ...SUP_NAV_ITEMS, ...SUP_RESERVE_NAV_ITEMS,
      ...OTHER_SUP_NAV_ITEMS, ...OTHER_SUP_RESERVE_NAV_ITEMS,
      ...EMP_NAV_ITEMS, ...EMP_RESERVE_NAV_ITEMS,
    ];
    const hit = allNav.find((x) => x.key === state.view);
    grp.textContent = "业务模块";
    vw.textContent = hit ? hit.title : "账号矩阵";
  }

  function renderCurrentView() {
    if (!state.boot) return;
    updateTopbarBreadcrumb();
    const container = document.getElementById("view-container");
    const c = getFilteredCollections();
    const P = window.LedgerPortals;
    const G = window.LedgerGovernance;
    const H = window.LedgerHealth;
    if (state.view === "overview") container.innerHTML = renderOverview(c);
    else if (state.view === "ads_device_health" && H) container.innerHTML = H.renderAdsDeviceHealthView();
    else if (state.view === "tutorial_ledger" && window.LedgerTutorials) container.innerHTML = window.LedgerTutorials.renderTutorialLedgerView();
    else if (state.view === "manual" && window.LedgerTutorials && window.LedgerTutorials.renderManualView) container.innerHTML = window.LedgerTutorials.renderManualView();
    else if (state.view === "gov_hub" && G) container.innerHTML = G.renderBossAndGmGovHub();
    else if (state.view === "gov_kpi_okr" && G) container.innerHTML = G.renderGovKpiOkrView();
    else if (state.view === "gov_wiki_video" && G) container.innerHTML = G.renderGovWikiVideoView();
    else if (state.view === "gov_sup_my" && G) container.innerHTML = G.renderSupervisorMyGovView(false);
    else if (state.view === "gov_sup_published" && G) container.innerHTML = G.renderSupervisorMyGovView(true);
    else if (state.view === "onboarding_hub" && P) container.innerHTML = P.renderBossOnboardingHub();
    else if (state.view === "sup_reviews" && P) container.innerHTML = P.renderSupervisorReviewsView();
    else if (state.view === "sup_authoring" && P) container.innerHTML = P.renderSupervisorAuthoringView();
    else if (state.view === "sup_dispatch" && P) container.innerHTML = P.renderSupervisorDispatchView();
    else if (state.view === "emp_tasks" && P) container.innerHTML = P.renderEmployeeTasksView();
    else if (state.view === "emp_anomalies" && P) container.innerHTML = P.renderEmployeeAnomaliesView();
    else if (state.view === "emp_adspower" && P) container.innerHTML = P.renderEmployeeAdsPowerView();
    else if (state.view === "entities") container.innerHTML = renderEntitiesView(c);
    else if (state.view === "alipay") container.innerHTML = renderAlipayView(c);
    else if (state.view === "platforms") container.innerHTML = renderPlatformsView(c);
    else if (state.view === "store_directory") container.innerHTML = renderStoreDirectoryView(c);
    else if (state.view === "opening_center" && window.LedgerOpeningCenter) container.innerHTML = window.LedgerOpeningCenter.renderOpeningCenterView(c);
    else if (state.view === "virtual_center" && window.LedgerVirtualCenter) container.innerHTML = window.LedgerVirtualCenter.renderVirtualCenterView(c);
    else if (state.view === "saas_center" && window.LedgerSaasCenter) container.innerHTML = window.LedgerSaasCenter.renderSaasCenterView(c);
    else if (state.view === "content_hub" && window.LedgerContentHub) container.innerHTML = window.LedgerContentHub.renderContentHubView(c);
    else if (state.view === "mcn_private" && window.LedgerMcnPrivate) container.innerHTML = window.LedgerMcnPrivate.renderMcnPrivateView(c);
    else if (state.view === "network_ads") container.innerHTML = renderNetworkAdsView(c);
    else if (state.view === "devices") container.innerHTML = renderDevicesView(c);
    else if (state.view === "sims") container.innerHTML = renderSimsView(c);
    else if (state.view === "guardrails") container.innerHTML = renderGuardrailsView();
    else if (state.view === "vault") container.innerHTML = renderVaultView(c);
  }

  function plainForViewer(text) {
    if (!text) return "";
    let s = String(text);
    if (state.viewerRole !== "employee") return s;
    const reps = [
      ["T+1 账单 API", "第二天自动对账"],
      ["T+1账单API", "第二天自动对账"],
      ["账单 API", "自动对账通道"],
      ["账单API", "自动对账通道"],
      ["API", "自动对账"],
      ["T+1", "第二天"],
      ["OCR", "拍照自动认字"],
      ["AdsPower", "店铺专窗"],
      ["Authenticator", "手机动态口令软件"],
      ["Step-Up 2FA", "二次安全验证"],
      ["RFC 6238", "标准动态口令"],
      ["WebAuthn", "苹果刷脸"],
      ["Passkey", "刷脸通行证"],
      ["mch_id", "微信商户收款号"],
      ["ENCv1", "加密保护"],
      ["HTTP 206", "音视频"],
      ["slot_code", "工位槽位"],
      ["fakey", "测试密钥"],
      ["MCP", "协同校验"],
      ["SKU", "商品型号"],
      ["UI", "界面"],
    ];
    for (const [k, v] of reps) {
      s = s.split(k).join(v);
    }
    return s;
  }

  // ==================== 13. 「?」右侧滑出操作指引抽屉（置顶 16:9 封面/视频/PDF + 三段式大白话） ====================
  let pinnedTipBtn = null;

  function showQTipPopover(btnEl) {
    const key = btnEl.dataset.tip;
    const item = TIP_DICT[key];
    if (!item) return;

    if (pinnedTipBtn && pinnedTipBtn !== btnEl) {
      pinnedTipBtn.classList.remove("active");
    }
    pinnedTipBtn = btnEl;
    btnEl.classList.add("active");

    const pop = document.getElementById("qtip-popover");
    const backdrop = document.getElementById("qtip-backdrop");
    const isEmp = state.viewerRole === "employee";
    const isGm = state.viewerRole === "gm_office";
    const T = window.LedgerTutorials;
    const tl = (state.boot && state.boot.tutorial_ledger) || {};
    const allNodes = Array.isArray(tl.nodes) ? tl.nodes : [];

    let matchedNode = T && T.findNodeForQTip ? T.findNodeForQTip(key, state.view) : null;
    if (!matchedNode && !isGm && allNodes.length) {
      const fallbackId = isEmp ? "PAGE-EMP-01" : "QTIP-01";
      matchedNode = allNodes.find((n) => n.id === fallbackId) || allNodes[0];
    }

    const pdfUrl = (matchedNode && matchedNode.employee_pdf_url) || tl.employee_pdf_url || "";
    const wikiUrl = (matchedNode && matchedNode.sop_wiki_url) || tl.wiki_index_url || "";
    const videoWikiUrl = (matchedNode && matchedNode.generic_video_url) || tl.wiki_archive_folder_url || "";
    const nodeId = (matchedNode && matchedNode.id) || (isGm ? "GOV-RULE" : "QTIP-01");
    const nodeTitle = plainForViewer((matchedNode && matchedNode.node_name) || item.title);
    const durLabel = (matchedNode && matchedNode.duration_label) || "01:20";
    const timecode = (matchedNode && matchedNode.timecode) || "00:00";
    const isReviewed = matchedNode && matchedNode.human_review_status === "reviewed";
    const isUnrev = matchedNode && matchedNode.external_review_status === "unreviewed";
    const thumbUrl = (matchedNode && matchedNode.local_thumb_url) || "";
    const streamUrl = (matchedNode && matchedNode.local_stream_url) || "";
    const audioUrl = (matchedNode && matchedNode.local_audio_stream_url) || "";
    const roleMapZh = { boss: "老板", gm_office: "总经办", supervisor: "主管", employee: "开店员工" };
    const roleWho = (matchedNode && Array.isArray(matchedNode.applicable_roles) && matchedNode.applicable_roles.map((r) => roleMapZh[r] || r).join(" / ")) || (isEmp ? "开店员工" : isGm ? "总经办 / 治理审核" : "开店员工 / 主管");

    const topMediaHtml = isGm ? `
      <section class="ledger-box">
        <div class="lb-bar">
          <div class="lb-bar-l">
            <span class="lb-pin">置顶教程</span>
            <code>${esc(nodeId)}</code>
            <span class="lb-dur">总经办隔离摘要 · ${esc(timecode)} 起播</span>
          </div>
          <span class="lb-stat"><i class="sem-dot grn"></i>口径已备案</span>
        </div>
        <div class="lb-main">
          <div class="lb-thumb noimg" aria-label="治理规则总览封面">
            <span class="lb-play-btn" aria-hidden="true">📘</span>
            <span class="lb-thumb-dur">隔离视图</span>
          </div>
          <div class="lb-info">
            <p class="lb-title">${esc(item.title)}</p>
            <div class="lb-pri-acts">
              ${pdfUrl ? `<a class="btn btn-primary btn-xs lb-pdf-btn" href="${esc(pdfUrl)}" target="_blank" rel="noopener">员工操作手册 PDF ↗</a>` : ""}
              <button type="button" class="btn btn-outline btn-xs" data-open-manual-tip="${esc(key)}">打开完整说明书 ›</button>
            </div>
            <div class="lb-sub-links">
              ${tl.wiki_index_url ? `<a href="${esc(tl.wiki_index_url)}" target="_blank" rel="noopener">钉钉知识库总索引 ↗</a>` : ""}
            </div>
          </div>
        </div>
      </section>
    ` : `
      <section class="ledger-box">
        <div class="lb-bar">
          <div class="lb-bar-l">
            <span class="lb-pin">置顶教程</span>
            <code>${esc(nodeId)}</code>
            <span class="lb-dur">${esc(durLabel)} · ${esc(timecode)} 起播</span>
          </div>
          <span class="lb-stat">
            <i class="sem-dot ${isReviewed ? "grn" : "amb"}"></i>
            ${isReviewed ? "已人工复核" : "待人工复核"}
          </span>
        </div>
        ${isUnrev ? `<div class="unrev-warn">⚠ 含外部参考线索，系统已标注<b>「此内容未经过审查」</b>，请核验后使用。</div>` : ""}
        <div class="lb-main">
          <button type="button" class="lb-thumb ${thumbUrl ? "" : "noimg"}" id="qtip-thumb-play" aria-label="播放 ${esc(nodeId)} 独立短片">
            ${streamUrl ? `<video class="qtip-tutorial-player" preload="metadata" playsinline ${thumbUrl ? `poster="${esc(thumbUrl)}"` : ""} src="${esc(streamUrl)}"></video>` : (thumbUrl ? `<img src="${esc(thumbUrl)}" alt="${esc(nodeTitle)}" />` : "")}
            <span class="lb-play-btn" aria-hidden="true">▶</span>
            <span class="lb-thumb-dur">${esc(durLabel)}</span>
          </button>
          ${audioUrl ? `<audio preload="metadata" src="${esc(audioUrl)}" style="display:none;"></audio>` : ""}
          <div class="lb-info">
            <p class="lb-title">${esc(nodeTitle)}</p>
            <div class="lb-pri-acts">
              <button type="button" class="btn btn-primary btn-xs lb-play-pri-btn" id="qtip-play-pri">▶ 播放本节点独立短片（00:00 起播）</button>
              ${pdfUrl ? `<a class="btn btn-outline btn-xs lb-pdf-btn" href="${esc(pdfUrl)}" target="_blank" rel="noopener">员工操作手册 PDF ↗</a>` : ""}
            </div>
            <div class="lb-sub-links">
              ${wikiUrl ? `<a href="${esc(wikiUrl)}" target="_blank" rel="noopener">专属 Wiki 子页 ↗</a>` : ""}
              ${wikiUrl && videoWikiUrl ? `<span class="sep">·</span>` : ""}
              ${videoWikiUrl ? `<a href="${esc(videoWikiUrl)}" target="_blank" rel="noopener">Wiki 独立成片 (${esc(timecode)}) ↗</a>` : ""}
              <span class="sep">·</span>
              <button type="button" class="txt-link" data-qtip-locate-node="${esc(nodeId)}">教程台账 ›</button>
              <span class="sep">·</span>
              <button type="button" class="txt-link" data-open-manual-tip="${esc(key)}">完整说明书 ›</button>
            </div>
            <p class="lb-slot-note">槽位① 同类项通用短片已配齐 · 槽位② 待对应业务主管补录手把手实操</p>
          </div>
        </div>
      </section>
    `;

    const cleanDef = plainForViewer(item.def);
    const cleanGuard = plainForViewer(item.guard);
    const cleanLogic = (item.logic || []).map((li) => plainForViewer(li));
    const stepsList = cleanLogic.length ? cleanLogic : [cleanDef];

    pop.innerHTML = `
      <header class="hd-head">
        <div class="hd-head-main">
          <nav class="hd-breadcrumb" aria-label="教程层级">
            <button type="button" class="txt-link" data-open-manual-tip="${esc(key)}">L1 台账总览</button>
            <span class="sep">›</span>
            <button type="button" class="txt-link" data-qtip-locate-node="${esc(nodeId)}">L2 ${esc(plainForViewer(item.cat || "模块规范"))}</button>
            <span class="sep">›</span>
            <span>L3 ${esc(nodeId)}</span>
          </nav>
          <h2>${esc(plainForViewer(item.title))}</h2>
          <p class="hd-lead">${esc(cleanDef)}</p>
        </div>
        <button type="button" class="qtip-close" id="qtip-close-btn" aria-label="关闭帮助">✕</button>
      </header>

      ${topMediaHtml}

      <section class="hd-sec">
        <div class="hd-sec-head"><h4>1. 职责与边界</h4></div>
        <dl class="hd-kv">
          <dt>执行岗位</dt><dd>${esc(roleWho)}</dd>
          <dt>完成标准</dt><dd><span class="inline-stat"><i class="sem-dot grn"></i>${esc(plainForViewer((matchedNode && matchedNode.expected_output) || "核对页面全部关键信息并拿到清晰成功回执"))}</span></dd>
          <dt>停手升级</dt><dd><span class="inline-stat"><i class="sem-dot red"></i>${esc(plainForViewer((matchedNode && matchedNode.stop_and_fallback_condition) || "遇到卡壳、缺失或页面红灯报错，立刻停手点「有问题点这报备」"))}</span></dd>
        </dl>
      </section>

      <section class="hd-sec">
        <div class="hd-sec-head"><h4>2. 按顺序操作</h4></div>
        <ol class="hd-steps">
          ${stepsList.map((s, i) => `<li><span class="step-num">${i + 1}</span><span>${esc(s)}</span></li>`).join("")}
        </ol>
      </section>

      <section class="hd-sec">
        <div class="hd-sec-head"><h4>3. 防呆与异常处理</h4></div>
        <div class="hd-guard-row">
          <div class="gr-top"><b>系统硬防呆红线</b><span class="gr-owner">把关：主管 / 系统</span></div>
          <p class="gr-desc"><b>拦截规则：</b>${esc(cleanGuard)}　<b>正确做法：</b>按台账分配的主体与专窗操作，不私下混用、不强行跳步。</p>
        </div>
      </section>

      <details class="hd-fold">
        <summary>本页名词解释（大白话速查）</summary>
        <div class="hd-fold-body">
          <div class="hd-term-row"><b>${esc(plainForViewer(item.title))}</b><span>${esc(cleanDef)}</span></div>
        </div>
      </details>

      <details class="hd-fold">
        <summary>${isEmp ? "配音音轨与纸墨说明书链接" : "协作提示、可编辑源码包与公司制度"}</summary>
        <div class="hd-fold-body">
          ${!isEmp && matchedNode ? `
            ${matchedNode.skill_name ? `<p class="sm-line"><b>关联技能：</b><code>${esc(matchedNode.skill_name)}</code>（${esc(matchedNode.skill_status || "")}）</p>` : ""}
            ${matchedNode.input_prompt_hint ? `<p class="sm-line"><b>协作交办：</b>${esc(matchedNode.input_prompt_hint)}</p>` : ""}
          ` : ""}
          <div class="op-btns" style="flex-wrap:wrap;margin-top:6px;">
            ${matchedNode && matchedNode.audio_url ? `<a class="btn btn-outline btn-xs" href="${esc(matchedNode.audio_url)}" target="_blank" rel="noopener">🔊 独立配音音频 ↗</a>` : ""}
            ${matchedNode && matchedNode.render_source_url && !isEmp ? `<a class="btn btn-outline btn-xs" href="${esc(matchedNode.render_source_url)}" target="_blank" rel="noopener">📦 可编辑源码包 ↗</a>` : ""}
            ${tl.wiki_index_url ? `<a class="btn btn-outline btn-xs" href="${esc(tl.wiki_index_url)}" target="_blank" rel="noopener">📖 80节点知识库总索引 ↗</a>` : ""}
          </div>
        </div>
      </details>
    `;

    pop.classList.remove("hidden");
    if (backdrop) backdrop.classList.remove("hidden");
    pop.style.left = "";
    pop.style.top = "";
    pop.scrollTop = 0;

    const playInline = () => {
      const vid = pop.querySelector("video.qtip-tutorial-player");
      const thumbBox = document.getElementById("qtip-thumb-play");
      if (thumbBox) thumbBox.classList.add("playing");
      if (vid) {
        vid.controls = true;
        try { vid.currentTime = 0; } catch (_) {}
        vid.play().catch(() => {});
      }
      if (matchedNode && T && T.openTutorialNodeDrawer) {
        // Double-click or primary button opens full player cleanly if needed, while first click plays right inside drawer
      }
    };
    const thumbBtn = document.getElementById("qtip-thumb-play");
    const priPlayBtn = document.getElementById("qtip-play-pri");
    if (thumbBtn) thumbBtn.onclick = playInline;
    if (priPlayBtn) priPlayBtn.onclick = () => {
      if (matchedNode && T && T.openTutorialNodeDrawer) {
        hideQTipPopover();
        T.openTutorialNodeDrawer(matchedNode.id);
      } else {
        playInline();
      }
    };
    const closeBtn = document.getElementById("qtip-close-btn");
    if (closeBtn) closeBtn.onclick = hideQTipPopover;
  }

  function hideQTipPopover() {
    if (pinnedTipBtn) {
      pinnedTipBtn.classList.remove("active");
      pinnedTipBtn = null;
    }
    const pop = document.getElementById("qtip-popover");
    const backdrop = document.getElementById("qtip-backdrop");
    if (backdrop) backdrop.classList.add("hidden");
    if (pop) {
      pop.querySelectorAll("video, audio").forEach((m) => {
        try { m.pause(); } catch (_) {}
      });
      pop.classList.add("hidden");
    }
  }
  window.LedgerHelpClose = hideQTipPopover;

  function openGlossaryDrawer() {
    state.view = "manual";
    state.manualTab = "terms";
    renderSidebar();
    renderCurrentView();
  }

  // ==================== 14. 右侧穿透详情抽屉 & 全表 CRUD 表单 ====================
  let currentDrawerRerender = null;

  function openDrawer(tagText, titleText, bodyHtml, footerHtml = "", onRerender = null) {
    currentDrawerRerender = onRerender;
    document.getElementById("drawer-tag").textContent = tagText;
    document.getElementById("drawer-title").textContent = titleText;
    document.getElementById("drawer-body").innerHTML = bodyHtml;
    const f = document.getElementById("drawer-footer");
    if (footerHtml) {
      f.innerHTML = footerHtml;
      f.classList.remove("hidden");
    } else {
      f.innerHTML = "";
      f.classList.add("hidden");
    }
    document.getElementById("drawer-backdrop").classList.remove("hidden");
    document.getElementById("drawer-panel").classList.remove("hidden");
  }

  function closeDrawer() {
    currentDrawerRerender = null;
    const drawerBody = document.getElementById("drawer-body");
    if (drawerBody) {
      drawerBody.querySelectorAll("video, audio").forEach((m) => {
        try { m.pause(); } catch (_) {}
      });
    }
    document.getElementById("drawer-backdrop").classList.add("hidden");
    document.getElementById("drawer-panel").classList.add("hidden");
  }

  function renderRelatedVaultCard(targetPairs, presetNew = null) {
    const allVault = (state.boot.vault && state.boot.vault.items) || [];
    const matched = allVault.filter((v) =>
      targetPairs.some(([tbl, id]) => id && v.target_table === tbl && v.target_id === id)
    );
    const unlocked = isVaultUnlocked();

    return `
      <div class="panel-card">
        <div class="panel-head">
          <h3>🔐 关联加密账号与密码 (${matched.length}) ${qTip("vault_2fa")}</h3>
          <div class="op-btns">
            ${
              presetNew
                ? `<button type="button" class="btn btn-outline btn-xs" data-vault-create-preset='${esc(JSON.stringify(presetNew))}'>+ 补录加密密码</button>`
                : ""
            }
          </div>
        </div>
        ${
          matched.length === 0
            ? `<div class="panel-body"><span class="cell-sub">当前对象暂未录入独立密码条目，可点击右上角「+ 补录加密密码」。</span></div>`
            : `
              <div class="table-wrap">
                <table class="ledger-table">
                  <thead>
                    <tr><th>条目</th><th>登录账号</th><th>登录密 / 二级密</th><th>操作</th></tr>
                  </thead>
                  <tbody>
                    ${matched.map((v) => {
                      const sec = unlocked ? state.revealedSecrets[v.id] : null;
                      return `
                        <tr>
                          <td>
                            <strong>${esc(v.title)}</strong>
                            ${sec && sec.recovery_note ? `<span class="cell-sub" style="color:var(--blue-dark);">📝 ${esc(sec.recovery_note)}</span>` : ""}
                          </td>
                          <td class="mono">${esc(v.login_account)}</td>
                          <td class="mono">
                            ${
                              sec
                                ? `<span class="secret-pill"><code>${esc(sec.login_password || "-")}</code></span>` +
                                  (sec.secondary_password ? ` <span class="badge badge-gray">${esc(v.secondary_label)}: ${esc(sec.secondary_password)}</span>` : "") +
                                  (sec.sub_totp_code ? ` <span class="badge badge-purple">2FA: ${esc(sec.sub_totp_code)}</span>` : "")
                                : `<span class="cell-sub mono">•••••••• (加密保护)</span>`
                            }
                          </td>
                          <td>${renderVaultSecretRowActions(v)}</td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            `
        }
      </div>
    `;
  }

  const STORE_CATEGORY_PRESETS = [
    "综合餐饮卡券",
    "连锁餐饮单店代付",
    "电影票与演出票",
    "景区与乐园门票",
    "餐饮茶饮券",
    "影音会员与生活票券",
    "3C数码与配件",
    "家居百货与严选实物",
    "CAD描图与AI设计",
    "远程刷机与游戏排障",
    "AI与软件会员",
    "社媒引流",
    "买券采购",
  ];

  const STORE_ITEM_QUICK_TAGS = [
    "万达/银泰/CGV电影票",
    "点都德堂食代付",
    "绿茶餐厅买单代付",
    "星巴克/瑞幸/霸王茶姬混卖",
    "麦当劳代金券",
    "腾讯视频月卡",
    "淘票票电影票代订",
    "氮化镓65W快充头",
    "客制化机械键盘",
    "磁吸充电宝",
    "CAD建筑施工图描图",
    "AI商品主图精修",
    "安卓手机救砖刷机",
    "三角洲行动消除虚拟化报错",
  ];

  function openQuickStoreCatalogDrawer(platId) {
    const p = state.boot.platform_accounts.find((x) => x.id === platId);
    if (!p) return;
    const parentEnt = (state.boot.business_entities || []).find((e) => e.id === p.business_entity_id);
    let curMajor = p.biz_major_type || (parentEnt && parentEnt.biz_major_type) || "virtual";
    if (!["virtual", "physical", "service"].includes(curMajor)) curMajor = "virtual";
    let curCat = (p.selling_category || (parentEnt && parentEnt.biz_sub_category) || "").trim();
    let curCrawl = {
      crawl_status: p.homepage_crawl_status || "never",
      page_title: p.homepage_title || "",
      page_bio: p.homepage_bio || "",
      cover_url: p.homepage_cover_url || "",
      items: Array.isArray(p.homepage_items) ? p.homepage_items : [],
      crawled_at: p.homepage_crawled_at || "",
      crawl_note: p.homepage_crawl_note || "",
      suggested_selling_items: (Array.isArray(p.homepage_items) ? p.homepage_items : []).map((x) => x.title).filter(Boolean).slice(0, 5).join("、"),
    };
    const snaps = Array.isArray(p.recent_snapshots) ? p.recent_snapshots : [];

    const appendItemToken = (token) => {
      const ta = document.getElementById("qcat-items");
      if (!ta || !token) return;
      const cur = ta.value.trim();
      const parts = cur ? cur.split(/[、,，\n]+/).map((s) => s.trim()).filter(Boolean) : [];
      if (!parts.includes(token)) {
        parts.push(token);
        ta.value = parts.join("、");
      }
      ta.focus();
    };

    const renderCrawlPreviewHtml = () => {
      const st = curCrawl.crawl_status || "never";
      const stDot = st === "ok" ? "grn" : st === "login_required" ? "amb" : st === "failed" ? "red" : "gry";
      const stText = st === "ok"
        ? "已抓到店铺主页"
        : st === "login_required"
        ? "平台要先登录才能看全，可在下方粘贴主页文字"
        : st === "failed"
        ? "这次没抓通，可点重试或粘贴文字"
        : "还没有抓过主页，填好上面网址点「抓店铺主页」";
      const items = Array.isArray(curCrawl.items) ? curCrawl.items : [];
      return `
        <div class="crawl-preview-box">
          <div class="crawl-preview-head">
            <span class="inline-stat"><i class="sem-dot ${stDot}"></i><strong>${esc(stText)}</strong></span>
            ${curCrawl.crawled_at ? `<span class="cell-sub mono">${esc(curCrawl.crawled_at)}</span>` : ""}
          </div>
          ${curCrawl.crawl_note ? `<div class="cell-sub" style="margin-top:4px;">${esc(curCrawl.crawl_note)}</div>` : ""}
          ${(curCrawl.page_title || curCrawl.page_bio || curCrawl.cover_url) ? `
            <div class="crawl-meta-card">
              ${curCrawl.cover_url ? `<img class="crawl-cover-img" src="${esc(curCrawl.cover_url)}" alt="店铺主页封面" />` : ""}
              <div class="crawl-meta-text">
                ${curCrawl.page_title ? `<div class="crawl-meta-title">${esc(curCrawl.page_title)}</div>` : ""}
                ${curCrawl.page_bio ? `<div class="crawl-meta-bio">${esc(curCrawl.page_bio)}</div>` : ""}
              </div>
            </div>
          ` : ""}
          ${items.length > 0 ? `
            <div class="crawl-items-section">
              <div class="crawl-items-bar">
                <span>抓到的在卖商品（点一下加入上面）：</span>
                <button type="button" class="btn btn-outline btn-xs" id="btn-qcat-apply-all">✨ 一键填进「卖什么」</button>
              </div>
              <div class="crawl-item-chips">
                ${items.map((it) => `
                  <button type="button" class="crawl-item-chip" data-pick-crawled="${esc(it.title || "")}">
                    <span>+ ${esc(it.title || "")}</span>
                    ${it.price ? `<em>${esc(it.price)}</em>` : ""}
                  </button>
                `).join("")}
              </div>
            </div>
          ` : ""}
        </div>
      `;
    };

    const html = `
      <div class="qcat-section">
        <div class="qcat-label">1. 所属三大业务大类（虚拟 / 实物 / 服务）</div>
        <div class="pills-row" id="qcat-major-pills">
          ${[
            { k: "virtual", lbl: "🎟 虚拟（卡券 / 会员 / 票券）" },
            { k: "physical", lbl: "📦 实物（3C数码 / 实体发货）" },
            { k: "service", lbl: "🛠 服务（CAD设计 / AI制图 / 刷机排障）" },
          ].map((m) => `<button type="button" class="fchip ${curMajor === m.k ? "on" : ""}" data-qcat-major="${m.k}">${m.lbl}</button>`).join("")}
        </div>
        ${parentEnt ? `<div class="cell-sub" style="margin-top:6px;">归属执照 <b>${esc(parentEnt.entity_code)}</b> 主营赛道：${esc(parentEnt.biz_major_label || "")} · ${esc(parentEnt.biz_sub_category || "-")}（建议同执照店铺保持同一品类铺货）</div>` : ""}
      </div>

      <div class="qcat-section">
        <div class="qcat-label">2. 子品类（点一下就选）</div>
        <div class="pills-row" id="qcat-cat-pills">
          ${STORE_CATEGORY_PRESETS.map((cat) => `<button type="button" class="fchip ${curCat === cat ? "on" : ""}" data-qcat-cat="${esc(cat)}">${esc(cat)}</button>`).join("")}
        </div>
      </div>

      <div class="qcat-section">
        <div class="qcat-label">2. 店铺在卖什么（支持手写或点下面常用标签快填）</div>
        <textarea id="qcat-items" class="input-control qcat-textarea" rows="3" placeholder="例如：星巴克电子券、霸王茶姬券、CAD描图、安卓刷机...">${esc(p.selling_items || p.virtual_biz_usage || "")}</textarea>
        <div class="pills-row" style="margin-top:8px;">
          ${STORE_ITEM_QUICK_TAGS.map((tag) => `<button type="button" class="fchip" data-qcat-tag="${esc(tag)}">+ ${esc(tag)}</button>`).join("")}
        </div>
      </div>

      <div class="qcat-section">
        <div class="qcat-label">3. 店铺主页网址（可直接打开或一键抓主页）</div>
        <div class="qcat-url-row">
          <input id="qcat-url" type="text" class="input-control mono" value="${esc(p.store_url || "")}" placeholder="粘贴闲鱼 / 小红书 / 淘宝 / 抖店店铺网址，例如 https://..." />
          <a id="btn-qcat-open-url" class="btn btn-outline btn-sm ${p.store_url ? "" : "hidden"}" href="${esc(p.store_url || "#")}" target="_blank" rel="noopener noreferrer">打开 ↗</a>
          <button type="button" class="btn btn-primary btn-sm" id="btn-qcat-crawl">抓店铺主页</button>
        </div>
      </div>

      <div class="qcat-section">
        <div class="qcat-label">4. 主页抓取结果</div>
        <div id="qcat-crawl-preview">${renderCrawlPreviewHtml()}</div>
      </div>

      <details class="hd-fold" id="qcat-paste-fold">
        <summary>平台要登录抓不全？点这粘贴主页文字一键识别</summary>
        <div style="padding-top:10px;display:flex;flex-direction:column;gap:8px;">
          <textarea id="qcat-paste-text" class="input-control" rows="4" placeholder="打开手机或网页店铺主页，把店铺名字和商品列表全选复制粘到这里，点下面按钮自动提取..."></textarea>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-qcat-parse-paste">一键识别主页文字</button>
          </div>
        </div>
      </details>

      ${snaps.length > 0 ? `
      <details class="hd-fold" style="margin-top:10px;">
        <summary>历史主页抓取记录 (${snaps.length})</summary>
        <div style="padding-top:8px;display:flex;flex-direction:column;gap:6px;">
          ${snaps.map((sn) => `
            <div class="qcat-snap-row">
              <div class="qcat-snap-top">
                <strong>${esc(sn.page_title || "未抓到标题")}</strong>
                <span class="cell-sub mono">${esc(sn.crawled_at || "")}</span>
              </div>
              <div class="cell-sub">${esc(sn.crawl_note || "")}</div>
            </div>
          `).join("")}
        </div>
      </details>` : ""}
    `;

    const footer = `
      <button type="button" class="btn btn-outline" id="btn-qcat-detail">查看完整档案</button>
      <button type="button" class="btn btn-primary" id="btn-qcat-save">保存登记</button>
    `;

    openDrawer("记卖什么 & 抓店铺主页", `${p.display_name} · ${p.platform_label}`, html, footer, () => openQuickStoreCatalogDrawer(platId));

    const syncOpenLink = () => {
      const inp = document.getElementById("qcat-url");
      const lnk = document.getElementById("btn-qcat-open-url");
      if (!inp || !lnk) return;
      const v = inp.value.trim();
      if (v) {
        const href = /^https?:\/\//i.test(v) ? v : `https://${v}`;
        lnk.href = href;
        lnk.classList.remove("hidden");
      } else {
        lnk.classList.add("hidden");
      }
    };

    const bindPreviewButtons = () => {
      const previewEl = document.getElementById("qcat-crawl-preview");
      if (!previewEl) return;
      previewEl.innerHTML = renderCrawlPreviewHtml();
      const btnAll = document.getElementById("btn-qcat-apply-all");
      if (btnAll) {
        btnAll.onclick = () => {
          const items = (curCrawl.items || []).map((x) => x.title).filter(Boolean);
          const merged = curCrawl.suggested_selling_items || items.slice(0, 5).join("、");
          if (merged) {
            const ta = document.getElementById("qcat-items");
            if (ta) ta.value = merged;
            toast("已把抓到的在卖商品填进上面", "success");
          }
        };
      }
      previewEl.querySelectorAll("[data-pick-crawled]").forEach((btn) => {
        btn.onclick = () => appendItemToken(btn.dataset.pickCrawled);
      });
    };
    bindPreviewButtons();

    document.getElementById("qcat-url")?.addEventListener("input", syncOpenLink);
    document.querySelectorAll("[data-qcat-major]").forEach((btn) => {
      btn.onclick = () => {
        curMajor = btn.dataset.qcatMajor || "virtual";
        document.querySelectorAll("[data-qcat-major]").forEach((b) => b.classList.toggle("on", b === btn));
      };
    });
    document.querySelectorAll("[data-qcat-cat]").forEach((btn) => {
      btn.onclick = () => {
        curCat = btn.dataset.qcatCat || "";
        document.querySelectorAll("[data-qcat-cat]").forEach((b) => b.classList.toggle("on", b === btn));
      };
    });
    document.querySelectorAll("[data-qcat-tag]").forEach((btn) => {
      btn.onclick = () => appendItemToken(btn.dataset.qcatTag);
    });

    const runCrawl = async (payload, btnEl, busyLabel) => {
      const origTxt = btnEl ? btnEl.textContent : "";
      if (btnEl) { btnEl.disabled = true; btnEl.textContent = busyLabel; }
      try {
        const res = await apiCall("/api/actions/crawl-store-homepage", "POST", payload);
        curCrawl = res.data || res;
        if (curCrawl.store_url) {
          const urlEl = document.getElementById("qcat-url");
          if (urlEl && !payload.pasted_text) urlEl.value = curCrawl.store_url;
          syncOpenLink();
        }
        bindPreviewButtons();
        await reloadData();
        toast(curCrawl.crawl_note || "已完成主页识别", curCrawl.crawl_status === "ok" ? "success" : "info");
      } catch (err) {
        toast("⛔ " + err.message, "error");
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt; }
      }
    };

    const btnCrawl = document.getElementById("btn-qcat-crawl");
    if (btnCrawl) {
      btnCrawl.onclick = () => {
        const storeUrl = (document.getElementById("qcat-url")?.value || "").trim();
        runCrawl({ platform_account_id: p.id, store_url: storeUrl }, btnCrawl, "正在抓主页...");
      };
    }

    const btnParsePaste = document.getElementById("btn-qcat-parse-paste");
    if (btnParsePaste) {
      btnParsePaste.onclick = () => {
        const pasted = (document.getElementById("qcat-paste-text")?.value || "").trim();
        const storeUrl = (document.getElementById("qcat-url")?.value || "").trim();
        if (!pasted) {
          toast("请先把店铺主页文字粘到输入框里", "error");
          return;
        }
        runCrawl({ platform_account_id: p.id, store_url: storeUrl, pasted_text: pasted }, btnParsePaste, "正在识别...");
      };
    }

    const btnDetail = document.getElementById("btn-qcat-detail");
    if (btnDetail) btnDetail.onclick = () => openPlatDetailDrawer(p.id);

    const btnSave = document.getElementById("btn-qcat-save");
    if (btnSave) {
      btnSave.onclick = async () => {
        const sellingItems = (document.getElementById("qcat-items")?.value || "").trim();
        const storeUrl = (document.getElementById("qcat-url")?.value || "").trim();
        btnSave.disabled = true;
        try {
          await apiCall("/api/actions/store-quick-catalog", "POST", {
            platform_account_id: p.id,
            biz_major_type: curMajor,
            selling_category: curCat,
            selling_items: sellingItems,
            store_url: storeUrl,
          });
          toast("已保存「在卖什么」与店铺网址", "success");
          closeDrawer();
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        } finally {
          btnSave.disabled = false;
        }
      };
    }
  }

  function openPlatDetailDrawer(platId) {
    const p = state.boot.platform_accounts.find((x) => x.id === platId);
    if (!p) return;
    const chLabels = (state.boot.meta && state.boot.meta.settlement_channel_labels) || {};
    const relBills = (state.boot.alipay_bills || []).filter((b) => b.related_platform_account_id === p.id);
    const platCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("platform", p.id) : null;
    const html = `
      <div class="panel-card" style="border-color:var(--blue-border);background:#f8fbff;">
        <div class="panel-head">
          <h3>📖 本店开店流程节点与手把手教程 ${qTip("dual_track_gate")}</h3>
          ${window.LedgerPortals ? window.LedgerPortals.caseSummaryBadge(platCase) : ""}
        </div>
        <div class="panel-body" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          ${platCase ? `
            <div>
              <strong>当前状态：${esc(platCase.current_step_code || "已开卖闭环")} ${esc(platCase.current_step_title || "")}</strong>
              <span class="cell-sub">${esc(platCase.notes || "点击右侧打开 5 步极速开店清单（历史 18 步细节已折叠选看）")}</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-open-wizard="${esc(platCase.id)}">👉 打开 5 步开店清单</button>
          ` : `
            <div>
              <strong>⚡ 当前平台（${esc(p.platform_label)}）可直接按 5 步开店</strong>
              <span class="cell-sub">无需等待后台教程模板审批，可直接挂网开卖（如需参考模板可进后台补充）</span>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-start-author-plat="${esc(p.platform)}">🧭 后台补充 ${esc(p.platform_label)} 参考教程</button>
          `}
        </div>
      </div>

      <div class="panel-card" style="margin-bottom:14px;">
        <div class="panel-head">
          <h3>🏷️ 在卖什么 & 店铺主页快照</h3>
          <button type="button" class="btn btn-primary btn-xs" data-quick-catalog="${esc(p.id)}">✎ 快捷登记 / 抓主页</button>
        </div>
        <div class="panel-body">
          <div class="kv-grid">
            <div class="kv-item"><label>主营大类</label><div><span class="badge badge-gray">${esc(p.selling_category || "未选大类")}</span></div></div>
            <div class="kv-item"><label>店铺主页网址</label><div>${p.store_url ? `<a class="store-link-inline mono" href="${esc(p.store_url)}" target="_blank" rel="noopener noreferrer">${esc(p.store_url)} ↗</a>` : `<span class="cell-sub">暂无店铺网址</span>`}</div></div>
            <div class="kv-item span-2"><label>在卖商品清单</label><div>${esc(p.selling_items || p.virtual_biz_usage || "暂未登记")}</div></div>
            ${(p.homepage_title || (p.homepage_items && p.homepage_items.length)) ? `
              <div class="kv-item span-2">
                <label>最近抓取主页${p.homepage_crawled_at ? `（${esc(p.homepage_crawled_at)}）` : ""}</label>
                <div><strong>${esc(p.homepage_title || "-")}</strong>${p.homepage_bio ? `<div class="cell-sub">${esc(p.homepage_bio)}</div>` : ""}</div>
                ${(p.homepage_items && p.homepage_items.length) ? `
                  <div class="crawl-item-chips" style="margin-top:6px;">
                    ${p.homepage_items.slice(0, 6).map((it) => `<span class="crawl-item-chip static">${esc(it.title || "")}${it.price ? ` <em>${esc(it.price)}</em>` : ""}</span>`).join("")}
                  </div>
                ` : ""}
              </div>
            ` : ""}
          </div>
        </div>
      </div>

      <div class="kv-grid">
        <div class="kv-item"><label>编号 / 所属平台</label><div>${esc(p.account_code)} · <span class="badge badge-blue">${esc(p.platform_label)}</span></div></div>
        <div class="kv-item"><label>买卖角色隔离</label><div>${roleBadge(p.account_role)}</div></div>
        <div class="kv-item"><label>店铺/账号名 & 登录ID</label><div>${esc(p.display_name)} (${esc(p.platform_login_id)})</div></div>
        <div class="kv-item"><label>归属营业执照</label><div>${p.entity_code ? `${esc(p.entity_code)} · ${esc(p.entity_name)}` : "独立个人/采购号"}</div></div>
        <div class="kv-item"><label>关联企业支付宝</label><div>${p.alipay_code ? `${esc(p.alipay_code)} (${p.alipay_corporate_pay ? `因公扣主户 ${p.alipay_master_code}` : "销售结算"})` : "不直连支付宝"}</div></div>
        <div class="kv-item"><label>绑定手机号</label><div class="mono">${p.bound_phone ? maskStr(p.bound_phone, "phone") : "-"}</div></div>
        <div class="kv-item"><label>家宽代理 IP</label><div class="mono">${p.proxy_code ? `${esc(p.proxy_code)} (${esc(p.proxy_exit_ip)} · 剩${p.proxy_days_left}天)` : "纯真机流量"}</div></div>
        <div class="kv-item"><label>AdsPower窗口 / 64G宿主机 / 真机</label><div>${p.ads_profile_code ? `${esc(p.ads_profile_code)}(#${esc(p.ads_serial_no)})` : "无窗口"} ${p.ads_host_id ? `· <span class="link-chip mono" data-detail-machost="${esc(p.ads_host_id)}">🖥 ${esc(p.ads_host_code)}</span>` : ""} / ${esc(p.device_code || "-")}</div></div>
        <div class="kv-item"><label>虚拟产品业务用途</label><div>${esc(p.virtual_biz_usage || "-")}</div></div>
        <div class="kv-item"><label>社媒导流目标小店</label><div>${esc(p.lead_target_name || "无")}</div></div>
        <div class="kv-item"><label>运营频控 / 负责员工</label><div>${esc(p.daily_quota_note || "-")} · ${esc(p.operator_staff || "-")}</div></div>
        <div class="kv-item"><label>当前状态</label><div><span class="badge ${p.account_status === "active" ? "badge-green" : "badge-amber"}">${esc(p.account_status)}</span></div></div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h3>💰 账号专属财务结算与损益预留槽 ${qTip("account_finance_slot")}</h3>
          ${settlementBadge(p)}
        </div>
        <div class="panel-body">
          <div class="kv-grid">
            <div class="kv-item"><label>底层清算/扣款通道</label><div><strong>${esc(p.settlement_channel_label || p.settlement_channel)}</strong></div></div>
            <div class="kv-item"><label>商户号 / 聚合钱包槽</label><div class="mono">${esc(p.merchant_account_no || "预留待绑定")}</div></div>
            <div class="kv-item"><label>提现落账银行卡/资金池</label><div>${esc(p.settlement_bank_ref || "预留待绑定")}</div></div>
            <div class="kv-item"><label>结算账期规则</label><div>${esc(p.settlement_cycle || "-")}</div></div>
            <div class="kv-item"><label>平台技术服务费/佣金率</label><div class="mono">${p.commission_rate_bps ? `${(p.commission_rate_bps / 100).toFixed(2)}% (${p.commission_rate_bps} bps)` : "0% (无平台扣佣)"}</div></div>
            <div class="kv-item"><label>税票与进销项口径</label><div>${esc(p.tax_invoice_mode || "-")}</div></div>
            <div class="kv-item"><label>店铺保证金 & 原路退保户</label><div class="mono">${fenToYuan(p.deposit_fen)} · <span class="cell-sub" style="display:inline">${esc(p.deposit_source_ref || "-")}</span></div></div>
            <div class="kv-item"><label>平台在途/纠纷冻结余额</label><div class="mono">${fenToYuan(p.frozen_balance_fen || 0)}</div></div>
            <div class="kv-item"><label>当月销项GMV / 采购成本</label><div class="mono">${fenToYuan(p.month_gmv_fen || 0)} / ${fenToYuan(p.month_cost_fen || 0)}</div></div>
            <div class="kv-item"><label>当月退单冲回 / 预估扣佣</label><div class="mono">${fenToYuan(p.month_refund_fen || 0)} / ${fenToYuan(p.estimated_fee_fen || 0)}</div></div>
            <div class="kv-item"><label>${p.account_role === "purchase_only" ? "当月净采购支出" : "当月预估净毛利(10%提成基数)"}</label><div class="mono"><strong style="color:var(--green)">${fenToYuan(p.account_role === "purchase_only" ? (p.net_purchase_fen || 0) : (p.net_margin_fen || 0))}</strong></div></div>
            <div class="kv-item"><label>ERP/金蝶科目 & OA映射槽</label><div class="mono">${esc(p.finance_book_code || "待映射")}</div></div>
          </div>

          <details style="margin-top:12px;border-top:1px dashed var(--border);padding-top:10px;">
            <summary style="cursor:pointer;font-weight:600;color:var(--blue);">⚙️ 展开快捷维护本账号财务结算与 ERP 预留参数</summary>
            <div class="form-grid" style="margin-top:10px;">
              <div class="form-field">
                <label>清算/扣款通道</label>
                <select id="qfin-channel" class="select-control">
                  ${Object.entries(chLabels).map(([k, v]) => `<option value="${esc(k)}" ${p.settlement_channel === k ? "selected" : ""}>${esc(v)}</option>`).join("")}
                </select>
              </div>
              <div class="form-field">
                <label>商户号 / mch_id 槽位</label>
                <input id="qfin-mch" class="input-control mono" value="${esc(p.merchant_account_no || "")}" />
              </div>
              <div class="form-field">
                <label>提现落账银行卡 / 主资金池</label>
                <input id="qfin-bank" class="input-control" value="${esc(p.settlement_bank_ref || "")}" />
              </div>
              <div class="form-field">
                <label>结算账期规则</label>
                <input id="qfin-cycle" class="input-control" value="${esc(p.settlement_cycle || "")}" />
              </div>
              <div class="form-field">
                <label>佣金率万分比 (60=0.6%, 160=1.6%)</label>
                <input id="qfin-bps" type="number" class="input-control mono" value="${p.commission_rate_bps || 0}" />
              </div>
              <div class="form-field">
                <label>保证金(分) & 原路退保账户</label>
                <div class="op-btns">
                  <input id="qfin-dep" type="number" class="input-control mono" style="width:110px" value="${p.deposit_fen || 0}" />
                  <input id="qfin-depsrc" class="input-control" style="flex:1" value="${esc(p.deposit_source_ref || "")}" placeholder="原路出资/退保户" />
                </div>
              </div>
              <div class="form-field">
                <label>税票与计税口径</label>
                <input id="qfin-tax" class="input-control" value="${esc(p.tax_invoice_mode || "")}" />
              </div>
              <div class="form-field">
                <label>ERP/金蝶科目 & OA映射编码</label>
                <input id="qfin-book" class="input-control mono" value="${esc(p.finance_book_code || "")}" />
              </div>
              <div class="form-field span-2" style="text-align:right;">
                <button type="button" class="btn btn-primary btn-sm" id="btn-save-qfin">💾 保存本账号财务预留配置</button>
              </div>
            </div>
          </details>
        </div>
      </div>

      ${relBills.length > 0 ? `
      <details class="panel-card">
        <summary style="padding:11px 16px;cursor:pointer;font-weight:700;">📑 本账号关联资金/退券/保证金流水 (${relBills.length})</summary>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>日期</th><th>流向</th><th>场景</th><th>金额</th></tr></thead>
            <tbody>
              ${relBills.map((b) => `
                <tr>
                  <td class="mono">${esc(b.bill_date)}</td>
                  <td>${billDirectionBadge(b.flow_direction, b.flow_direction_label)}</td>
                  <td>${esc(b.biz_scene)}</td>
                  <td class="mono">${fenToYuan(b.amount_fen)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>` : ""}

      ${renderRelatedVaultCard([["platform_accounts", p.id]], {
        category: "platform",
        legal_person_id: p.legal_person_id,
        target_table: "platform_accounts",
        target_id: p.id,
        title: `${p.account_code} · ${p.display_name}`,
        login_account: p.platform_login_id
      })}
    `;
    const footer = `
      <button class="btn btn-danger" id="btn-plat-del">删除账号</button>
      <button class="btn btn-primary" id="btn-plat-edit">全字段编辑</button>
    `;
    openDrawer("平台账号与专属财务槽", `${p.platform_label} · ${p.display_name}`, html, footer, () => openPlatDetailDrawer(platId));
    document.getElementById("btn-plat-edit").onclick = () => openRecordFormDrawer("platform_accounts", p);
    const btnQfin = document.getElementById("btn-save-qfin");
    if (btnQfin) {
      btnQfin.onclick = async () => {
        try {
          await apiCall(`/api/records/platform_accounts/${p.id}`, "PUT", {
            settlement_channel: document.getElementById("qfin-channel").value,
            merchant_account_no: document.getElementById("qfin-mch").value,
            settlement_bank_ref: document.getElementById("qfin-bank").value,
            settlement_cycle: document.getElementById("qfin-cycle").value,
            commission_rate_bps: Number(document.getElementById("qfin-bps").value || 0),
            deposit_fen: Number(document.getElementById("qfin-dep").value || 0),
            deposit_source_ref: document.getElementById("qfin-depsrc").value,
            tax_invoice_mode: document.getElementById("qfin-tax").value,
            finance_book_code: document.getElementById("qfin-book").value,
          });
          toast("已更新该账号的财务结算预留配置", "success");
          await reloadData();
          openPlatDetailDrawer(p.id);
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
      };
    }
    document.getElementById("btn-plat-del").onclick = async () => {
      if (!window.confirm("确认删除该平台账号吗？")) return;
      try {
        await apiCall(`/api/records/platform_accounts/${p.id}`, "DELETE");
        toast("已删除平台账号", "success");
        closeDrawer();
        await reloadData();
      } catch (err) {
        toast(err.message, "error");
      }
    };
  }

  function openDeviceDetailDrawer(devId) {
    const d = state.boot.physical_devices.find((x) => x.id === devId);
    if (!d) return;
    const lvl = d.loc_net_compliance_level || "green";
    const bCls = lvl === "red" ? "badge-red" : lvl === "blue" ? "badge-blue" : lvl === "amber" ? "badge-amber" : "badge-green";
    const html = `
      <div class="kv-grid">
        <div class="kv-item"><label>固定资产编号 / 设备码</label><div class="mono"><strong>${esc(d.asset_no || "-")}</strong> · ${esc(d.device_code)}</div></div>
        <div class="kv-item"><label>品牌型号 & SN序列号</label><div><strong>${esc(d.brand_model)}</strong> <span class="cell-sub mono" style="display:inline">(${esc(d.serial_number)})</span></div></div>
        <div class="kv-item"><label>采购原值 / 采购单号</label><div class="mono">${fenToYuan(d.purchase_cost_fen || 0)} · ${esc(d.purchase_order_no || "-")} (${esc(d.purchase_date || "-")})</div></div>
        <div class="kv-item"><label>受控设备协议 & 盘点状态</label><div>✓ ${esc(d.control_agreement_no || "已签")} (${esc(d.agreement_signed_by || d.custodian_staff)}) · 盘点:${esc(d.last_inventory_date || "-")}</div></div>
        <div class="kv-item"><label>实时负载 & 机身/芯片温度</label><div class="mono">CPU <strong>${d.cpu_load_pct ?? 15}%</strong> (${esc(d.ram_summary_text || "-")}) · 🌡<strong>${d.temp_c ?? 34}℃</strong></div></div>
        <div class="kv-item"><label>卡槽1 / 卡槽2 手机号</label><div class="mono">${d.slot_1_phone ? maskStr(d.slot_1_phone, "phone") : "空"} / ${d.slot_2_phone ? maskStr(d.slot_2_phone, "phone") : "空"}</div></div>
      </div>

      ${d.device_kind !== "adspower_pc_host" ? (() => {
        const lcInv = (((state.boot.opening_center || {}).lifecycle || {}).device_inventory || []).find((x) => x.phone_device_id === d.id);
        if (!lcInv) return "";
        const badgeCls = lcInv.gap_count === 0 ? "badge-green" : (lcInv.installed_count === 0 ? "badge-red" : "badge-amber");
        const statusTxt = lcInv.gap_count === 0
          ? `🟢 ${lcInv.installed_count}/${lcInv.required_count} 款已装齐`
          : `⚠️ 已装 ${lcInv.installed_count}/${lcInv.required_count} 款 · 缺 ${lcInv.gap_count} 款`;
        return `
          <div class="lc-dev-apk-drawer-card">
            <div>
              <div style="font-weight:700;font-size:13px;">📱 开店双端软件装机统筹 <span class="badge ${badgeCls}" style="margin-left:6px;">${statusTxt}</span></div>
              <div class="cell-sub" style="margin-top:3px;">${lcInv.gap_count > 0 ? `待补装：${esc(lcInv.missing_summary_names.slice(0, 4).join("、"))}${lcInv.missing_summary_names.length > 4 ? ` 等 ${lcInv.missing_summary_names.length} 款` : ""}` : "10 大平台所需双端 APK 全部就绪"}</div>
            </div>
            <button type="button" class="btn btn-primary btn-xs" id="btn-dev-apk-inspect">点检 20 款软件 / 补装</button>
          </div>
        `;
      })() : ""}

      <div class="panel-card" style="padding:12px 14px;border-color:${lvl === "red" ? "var(--red-border)" : "var(--blue-border)"};background:${lvl === "red" ? "#fff5f6" : "#f8fbff"};">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
          <strong>📍 实时定位（在司 vs 居家）× 公司受控网合规管控 ${qTip("loc_corp_net_policy")}</strong>
          <span class="badge ${bCls}">${esc(d.loc_net_compliance_label)}</span>
        </div>
        <div style="font-size:12.5px;line-height:1.6;margin-bottom:10px;">
          <div><strong>物理定位：</strong>${esc(d.geo_location_label)} <span class="mono" style="color:var(--ink-muted);">(${esc(d.geo_coords || "")} · 距公司 ${d.distance_from_office_km || 0}km)</span></div>
          <div><strong>连接网络：</strong><span class="mono">${esc(d.connected_ssid_or_nic)}</span>（${esc(d.gateway_egress_note || "")}）</div>
          <div><strong>诊断说明：</strong>${esc(d.compliance_note || "-")} ${d.remote_locked ? `<span class="badge badge-red">🔒 已远程锁屏</span>` : ""}</div>
        </div>
        <div class="op-btns" style="flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-xs" id="btn-dev-force-wifi">📡 强制切回公司受控网</button>
          <button type="button" class="btn btn-outline btn-xs" id="btn-dev-wfh-vpn">🏠 登记居家办公并拨通VPN</button>
          <button type="button" class="btn btn-outline btn-xs" id="btn-dev-return-hq">📍 确认召回在司连网</button>
          <button type="button" class="btn btn-amber btn-xs" id="btn-dev-remote-lock">🔒 远程锁屏停派任务</button>
          <button type="button" class="btn btn-outline btn-xs" id="btn-dev-inv-ok">📋 扫码盘点确认</button>
        </div>
      </div>

      ${renderRelatedVaultCard([["physical_devices", d.id]], {
        category: "device_sim",
        legal_person_id: d.legal_person_id || "lp-ljg",
        target_table: "physical_devices",
        target_id: d.id,
        title: `${d.device_code} · ${d.brand_model}`,
        login_account: d.device_code
      })}

      <details class="panel-card" style="padding:0;">
        <summary style="padding:11px 14px;cursor:pointer;font-weight:700;color:var(--red-ink);">⚠️ 固定资产报废核减 / 转二手商品入库售卖（自动校验拔卡与解绑账号）</summary>
        <div style="padding:12px 14px;border-top:1px solid var(--border-light);display:flex;flex-direction:column;gap:8px;">
          <span class="cell-sub">防泄密硬红线：若该设备仍插有公司 SIM 卡、承载 AdsPower 窗口或绑定在用店铺账号，提交核减将被当场硬阻断！</span>
          <div class="op-btns">
            <select id="retire-target-act" class="select-control">
              <option value="transfer_to_resale_sku">淘汰转入二手商品库变卖 (asset_intake)</option>
              <option value="scrap_retire">硬件损坏报废核减</option>
            </select>
            <input id="retire-reason" class="input-control" style="flex:1;" value="设备换代淘汰申请核减" />
            <button type="button" class="btn btn-danger btn-sm" id="btn-submit-asset-retire">提交核减校验</button>
          </div>
        </div>
      </details>
    `;
    const footer = `<button class="btn btn-primary" id="btn-dev-edit">编辑设备档案</button>`;
    openDrawer("固定资产·定位网络与锁屏密码", `${d.asset_no || d.device_code} · ${d.brand_model}`, html, footer, () => openDeviceDetailDrawer(devId));
    document.getElementById("btn-dev-edit").onclick = () => openRecordFormDrawer("physical_devices", d);
    const apkBtn = document.getElementById("btn-dev-apk-inspect");
    if (apkBtn) {
      apkBtn.onclick = () => {
        if (window.LedgerOpeningLifecycle && window.LedgerOpeningLifecycle.openDeviceApkModal) {
          window.LedgerOpeningLifecycle.openDeviceApkModal(d.id);
        }
      };
    }

    const runComp = async (act) => {
      try {
        const r = await apiCall("/api/assets/compliance-action", "POST", { device_id: d.id, action: act });
        toast(r.message, "success");
        await reloadData();
        openDeviceDetailDrawer(d.id);
      } catch (e) {
        toast("⛔ " + e.message, "error");
      }
    };
    document.getElementById("btn-dev-force-wifi").onclick = () => runComp("enforce_corp_wifi");
    document.getElementById("btn-dev-wfh-vpn").onclick = () => runComp("approve_wfh_vpn");
    document.getElementById("btn-dev-return-hq").onclick = () => runComp("enforce_return_office");
    document.getElementById("btn-dev-remote-lock").onclick = () => runComp("remote_lock_device");
    document.getElementById("btn-dev-inv-ok").onclick = () => runComp("mark_inventory_checked");
    document.getElementById("btn-submit-asset-retire").onclick = async () => {
      try {
        const r = await apiCall("/api/assets/retire-request", "POST", {
          device_id: d.id,
          target_action: document.getElementById("retire-target-act").value,
          reason: document.getElementById("retire-reason").value,
        });
        toast(`✅ 已通过防泄密净身校验并完成资产核减（单号 ${r.request_no}）`, "success");
        await reloadData();
        openDeviceDetailDrawer(d.id);
      } catch (e) {
        toast("⛔ " + e.message, "error");
      }
    };
  }

  function openSimDetailDrawer(simId) {
    const s = state.boot.sim_cards.find((x) => x.id === simId);
    if (!s) return;
    const isMaster = s.card_category === "company_master";
    const isSub = !s.needs_direct_recharge;
    const feeTargetId = isSub ? s.recharge_target_sim_id : s.id;
    const fees = state.boot.sim_fee_records.filter((f) => f.sim_card_id === feeTargetId);
    const otherSims = state.boot.sim_cards.filter((x) => x.id !== s.id && x.sim_status !== "retired");
    const subList = s.sub_sims || [];

    const masterSubPanel = isMaster ? `
      <div class="panel-card">
        <div class="panel-head">
          <h3>📱 一主4副 · 名下副卡清单 (${subList.length}/4)</h3>
          <span class="badge badge-blue">只需充本主号，副卡自动扣费</span>
        </div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>副卡手机号</th><th>保管人</th><th>插槽</th><th>分摊月租</th><th>操作</th></tr></thead>
            <tbody>
              ${subList.length === 0 ? `<tr><td colspan="5">暂未绑定副卡（最多可带 4 张副卡）</td></tr>` : subList.map((sub) => `
                <tr>
                  <td class="mono"><strong>${maskStr(sub.phone_number, "phone")}</strong></td>
                  <td>${esc(sub.custodian_staff || "-")}</td>
                  <td class="mono">${esc(sub.device_slot_label || "-")}</td>
                  <td class="mono">${fenToYuan(sub.monthly_rent_fen)}/月 (主号扣)</td>
                  <td><button type="button" class="btn btn-outline btn-xs" data-jump-sim="${esc(sub.id)}">查看副卡</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="panel-body" style="border-top:1px solid var(--border-light);font-size:12px;color:var(--ink-secondary);">
          整组合计月租：主号 ${fenToYuan(s.monthly_rent_fen)} + ${subList.length} 张副卡 = <strong class="mono">${fenToYuan(s.group_monthly_rent_fen || s.monthly_rent_fen)}/月</strong>，平时只需给本主号充值。
        </div>
      </div>` : "";

    const rechargeSection = !isSub ? `
      <div class="panel-card">
        <div class="panel-head"><h3>💰 ${isMaster ? `给主号充值（充 1 次，主号 + ${subList.length} 张副卡共享话费池）` : "快捷话费充值 / 月租扣减"}</h3></div>
        <div class="panel-body">
          <div class="op-btns" style="flex-wrap:wrap;gap:8px;">
            <select id="sim-fee-type" class="select-control">
              <option value="recharge">+ 话费充值</option>
              <option value="monthly_rent">- 扣减月租</option>
            </select>
            <input id="sim-fee-amt" type="number" step="0.01" value="100" class="input-control mono" style="width:105px;" />
            <input id="sim-fee-note" type="text" class="input-control" style="flex:1;" placeholder="备注（预留后续接钉钉OA）" />
            <button class="btn btn-primary" id="btn-submit-sim-fee">${isMaster ? "确认充主号" : "确认记账"}</button>
          </div>
        </div>
      </div>` : `
      <div class="panel-card" style="border-color:var(--blue);background:rgba(59,130,246,0.06);">
        <div class="panel-head">
          <h3>💡 副卡无需单独充值 · 走主号话费池</h3>
          <span class="badge ${s.master_is_low_balance ? "badge-amber" : "badge-green"}">主号池 ${fenToYuan(s.effective_balance_fen)}</span>
        </div>
        <div class="panel-body">
          <p style="margin:0 0 10px;line-height:1.6;">
            本号码属于「一主 4 副」副卡，每月 <strong>${fenToYuan(s.monthly_rent_fen)}</strong> 月租自动从主号
            <strong class="mono">${maskStr(s.recharge_target_phone, "phone")}</strong> 扣除，不用给副卡单独充值。
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="btn-jump-master-sim">👉 去给主号 ${maskStr(s.recharge_target_phone, "phone")} 充值</button>
        </div>
      </div>`;

    const html = `
      <div class="kv-grid">
        <div class="kv-item"><label>手机号码 / 运营商</label><div class="mono">${maskStr(s.phone_number, "phone")} (${esc(s.carrier)})</div></div>
        <div class="kv-item"><label>性质与主副关系</label><div>${simCategoryBadge(s.card_category)} ${isMaster ? `（带 ${subList.length}/4 张副卡）` : s.master_phone_number ? `→ 走主号 ${maskStr(s.master_phone_number, "phone")}` : ""}</div></div>
        <div class="kv-item"><label>实名人 / 外部渠道</label><div>${esc(s.real_name_holder)} ${s.external_vendor ? `(${esc(s.external_vendor)})` : ""}</div></div>
        <div class="kv-item"><label>所插实体设备</label><div class="mono">${esc(s.device_slot_label)} · ${esc(s.custodian_staff)}</div></div>
        <div class="kv-item"><label>套餐月租 & 出账日</label><div class="mono">${isMaster && subList.length ? `${fenToYuan(s.monthly_rent_fen)}（含副卡合计 ${fenToYuan(s.group_monthly_rent_fen)}）/月` : `${fenToYuan(s.monthly_rent_fen)}/月`} · 每月${s.billing_day}日</div></div>
        <div class="kv-item"><label>有效话费余额</label><div class="mono" style="color:${(s.is_low_balance || s.master_is_low_balance) ? "var(--red)" : "var(--green)"}">${isSub ? `共享主号池 ${fenToYuan(s.effective_balance_fen)}` : fenToYuan(s.balance_fen)}</div></div>
        <div class="kv-item"><label>外部合约起止期</label><div class="mono">${s.is_external ? `${esc(s.contract_start_date)} ~ ${esc(s.contract_end_date)} (剩 ${s.contract_days_left} 天)` : isSub ? "长期自有 · 随主号扣费" : "长期自有实名卡"}</div></div>
        <div class="kv-item"><label>ICCID</label><div class="mono">${esc(s.iccid || "-")}</div></div>
      </div>

      ${renderRelatedVaultCard([["sim_cards", s.id]], {
        category: "device_sim",
        legal_person_id: s.legal_person_id || "lp-ljg",
        target_table: "sim_cards",
        target_id: s.id,
        title: `SIM服务密码 · ${s.phone_number}`,
        login_account: s.phone_number
      })}

      ${masterSubPanel}
      ${rechargeSection}

      <div class="panel-card">
        <div class="panel-head"><h3>🔗 该号码关联的全部对象 (${s.bound_count})</h3></div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>平台 / 机构</th><th>绑定对象</th><th>角色</th><th>优先级</th></tr></thead>
            <tbody>
              ${s.bound_objects.length === 0 ? `<tr><td colspan="4">暂无绑定对象</td></tr>` : s.bound_objects.map((b) => `
                <tr>
                  <td><strong>${esc(b.platform_or_org)}</strong></td>
                  <td>${esc(b.target_name_snapshot)}</td>
                  <td>${esc(b.binding_role)}</td>
                  <td><span class="badge ${b.rebind_priority === "critical" ? "badge-red" : "badge-amber"}">${esc(b.rebind_priority)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        ${s.bound_count > 0 ? `
        <div class="panel-body" style="border-top:1px solid var(--border-light);background:var(--amber-bg);">
          <strong style="color:var(--amber-ink);display:block;margin-bottom:6px;">🔄 外部卡到期一键批量换绑迁移：</strong>
          <div class="op-btns">
            <select id="sim-rebind-target" class="select-control" style="flex:1;">
              <option value="">选择接替的新手机卡...</option>
              ${otherSims.map((os) => `<option value="${esc(os.id)}">${esc(os.phone_number)} (${esc(os.carrier)} · ${esc(os.real_name_holder)} · 已绑${os.bound_count}项)</option>`).join("")}
            </select>
            <button class="btn btn-amber" id="btn-exec-rebind">一键迁移并退网原卡</button>
          </div>
        </div>` : ""}
      </div>

      <details class="panel-card">
        <summary style="padding:11px 16px;cursor:pointer;font-weight:700;">📜 展开查看${isSub ? `所属主号（${maskStr(s.recharge_target_phone, "phone")}）话费池` : "该卡历史话费"}流水 (${fees.length})</summary>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>日期</th><th>类型</th><th>金额</th><th>结余</th><th>备注</th></tr></thead>
            <tbody>
              ${fees.length === 0 ? `<tr><td colspan="5">暂无流水</td></tr>` : fees.map((f) => `
                <tr>
                  <td class="mono">${esc(f.occurred_date)}</td>
                  <td>${f.change_type === "recharge" ? "充值" : "扣月租"}</td>
                  <td class="mono">${f.amount_fen >= 0 ? "+" : ""}${fenToYuan(f.amount_fen)}</td>
                  <td class="mono">${fenToYuan(f.balance_after_fen)}</td>
                  <td>${esc(f.notes)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>
    `;

    openDrawer("手机卡与话费穿透", `手机号 ${s.phone_number}（绑 ${s.bound_count} 个对象）`, html, "", () => openSimDetailDrawer(simId));

    const btnJumpMaster = document.getElementById("btn-jump-master-sim");
    if (btnJumpMaster && s.recharge_target_sim_id) {
      btnJumpMaster.onclick = () => openSimDetailDrawer(s.recharge_target_sim_id);
    }
    document.querySelectorAll("[data-jump-sim]").forEach((btn) => {
      btn.onclick = () => openSimDetailDrawer(btn.getAttribute("data-jump-sim"));
    });

    const btnFee = document.getElementById("btn-submit-sim-fee");
    if (btnFee) {
      btnFee.onclick = async () => {
        try {
          await apiCall("/api/actions/sim-fee", "POST", {
            sim_card_id: s.id,
            change_type: document.getElementById("sim-fee-type").value,
            amount_yuan: Number(document.getElementById("sim-fee-amt").value || 0),
            notes: document.getElementById("sim-fee-note").value,
          });
          toast("主号话费池台账已更新", "success");
          await reloadData();
          openSimDetailDrawer(s.id);
        } catch (e) {
          toast(e.message, "error");
        }
      };
    }

    const btnRebind = document.getElementById("btn-exec-rebind");
    if (btnRebind) {
      btnRebind.onclick = async () => {
        const newId = document.getElementById("sim-rebind-target").value;
        if (!newId) {
          toast("请先选择接替的新手机卡", "error");
          return;
        }
        try {
          await apiCall("/api/actions/sim-rebind", "POST", { old_sim_id: s.id, new_sim_id: newId });
          toast("已完成全平台绑定与卡槽迁移！", "success");
          await reloadData();
          openSimDetailDrawer(newId);
        } catch (e) {
          toast(e.message, "error");
        }
      };
    }
  }

  function openProxyDetailDrawer(proxyId) {
    const px = state.boot.proxy_ips.find((x) => x.id === proxyId);
    if (!px) return;
    const renewals = state.boot.proxy_renewals.filter((r) => r.proxy_ip_id === px.id);
    const html = `
      <div class="kv-grid">
        <div class="kv-item"><label>编号 / 供应商</label><div>${esc(px.proxy_code)} · ${esc(px.provider)}</div></div>
        <div class="kv-item"><label>地区运营商</label><div>${esc(px.isp_region)}</div></div>
        <div class="kv-item"><label>SOCKS5 地址</label><div class="mono">${esc(px.protocol)}://${esc(px.host)}:${px.port}</div></div>
        <div class="kv-item"><label>代理账号</label><div class="mono">${esc(px.proxy_user)}（SOCKS5密钥见下方保险箱）</div></div>
        <div class="kv-item"><label>出口家宽 IP</label><div class="mono">${esc(px.exit_ip)}</div></div>
        <div class="kv-item"><label>到期状态 & 月费</label><div>${proxyCountdownBadge(px.days_left, px.expires_at)} (${esc(px.expires_at)}) · ${fenToYuan(px.monthly_cost_fen)}/月</div></div>
      </div>

      ${renderRelatedVaultCard([["proxy_ips", px.id]], {
        category: "network_ads",
        legal_person_id: "lp-ljg",
        target_table: "proxy_ips",
        target_id: px.id,
        title: `${px.proxy_code} · 家宽节点 (${px.exit_ip})`,
        login_account: `${px.proxy_user}@${px.host}:${px.port}`
      })}

      <div class="panel-card">
        <div class="panel-head"><h3>⚡ 家宽代理快捷续期</h3></div>
        <div class="panel-body">
          <div class="op-btns">
            <select id="px-renew-months" class="select-control">
              <option value="1">续费 1 个月 (+30天 · ¥10.00)</option>
              <option value="3">续费 3 个月 (+90天 · ¥30.00)</option>
              <option value="6">续费 6 个月 (+180天 · ¥60.00)</option>
            </select>
            <button class="btn btn-success" id="btn-submit-px-renew">确认续期</button>
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>🧩 该专窗内挂靠的不同平台账号 (${px.reused_accounts.length})</h3></div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>业务平台</th><th>店铺 / 账号</th><th>角色</th></tr></thead>
            <tbody>
              ${px.reused_accounts.length === 0 ? `<tr><td colspan="3">空闲未挂载</td></tr>` : px.reused_accounts.map((a) => `
                <tr>
                  <td><span class="badge badge-blue">${esc(a.platform_label)}</span></td>
                  <td><strong>${esc(a.display_name)}</strong></td>
                  <td>${roleBadge(a.account_role)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>🪟 1:1 独占绑定 AdsPower 窗口 (${px.bound_windows.length}/1) & 续费记录 (${renewals.length})</h3></div>
        <div class="panel-body">
          <div>${px.bound_windows.map((w) => `<span class="badge badge-gray mono" style="margin-right:6px;">${esc(w.profile_code)} (#${esc(w.ads_serial_no)}) ${esc(w.window_name)}</span>`).join("") || "无窗口"}</div>
        </div>
      </div>
    `;
    openDrawer("家宽代理IP详情", `${px.proxy_code} · ${px.exit_ip}`, html, "", () => openProxyDetailDrawer(proxyId));
    document.getElementById("btn-submit-px-renew").onclick = async () => {
      try {
        const m = Number(document.getElementById("px-renew-months").value || 1);
        const r = await apiCall("/api/actions/proxy-renew", "POST", { proxy_ip_id: px.id, months: m });
        toast(`续期成功，新到期日：${r.new_expires_at}`, "success");
        await reloadData();
        openProxyDetailDrawer(px.id);
      } catch (e) {
        toast(e.message, "error");
      }
    };
  }

  function openEntityDetailDrawer(entId) {
    const e = state.boot.business_entities.find((x) => x.id === entId);
    if (!e) return;
    const alis = state.boot.alipay_accounts.filter((a) => a.business_entity_id === e.id);
    const pas = state.boot.platform_accounts.filter((p) => p.business_entity_id === e.id);
    const tax = e.tax_registration;
    const ar = e.latest_annual_report;

    const html = `
      <div class="kv-grid">
        <div class="kv-item"><label>主体编号 / 委托客户</label><div>${esc(e.entity_code)} · ${esc(e.legal_person_name)}</div></div>
        <div class="kv-item"><label>统一社会信用代码</label><div class="mono">${esc(e.uscc)}</div></div>
        <div class="kv-item"><label>注册地址</label><div>${esc(e.registered_address)}</div></div>
        <div class="kv-item"><label>税务与年报</label><div>${tax ? `季开 ${tax.quota_usage_pct}%` : "未登记"} · ${ar && ar.report_status === "publicized" ? `${ar.report_year}已公示` : "待年报"}</div></div>
      </div>

      ${renderRelatedVaultCard(
        [
          ["tax_registrations", tax ? tax.id : ""],
          ["annual_reports", ar ? ar.id : ""],
          ["business_entities", e.id]
        ],
        {
          category: "gov_tax",
          legal_person_id: e.legal_person_id,
          target_table: "business_entities",
          target_id: e.id,
          title: `${e.entity_code} · 政务服务密码`,
          login_account: e.uscc
        }
      )}

      <div class="panel-card">
        <div class="panel-head"><h3>💳 本主体企业支付宝 (${alis.length})</h3></div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>编号</th><th>名称</th><th>属性</th><th>因公支付关系</th><th>余额</th></tr></thead>
            <tbody>
              ${alis.map((a) => `
                <tr>
                  <td class="mono">${esc(a.account_code)}</td>
                  <td>${esc(a.account_name)}</td>
                  <td>${roleBadge(a.trade_direction)}</td>
                  <td>${a.is_entity_master_fund ? "★ 本主体唯一主池" : a.corporate_pay_enabled ? `⚡ 扣 ${esc(a.master_account_code)}` : "独立收款"}</td>
                  <td class="mono">${fenToYuan(a.balance_fen)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <details class="panel-card" open>
        <summary style="padding:11px 16px;cursor:pointer;font-weight:700;">🛍 本主体挂载的店铺与业务号 (${pas.length})</summary>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>平台</th><th>名称</th><th>角色</th><th>支付宝</th><th>家宽代理</th></tr></thead>
            <tbody>
              ${pas.map((p) => `
                <tr>
                  <td>${esc(p.platform_label)}</td>
                  <td><strong>${esc(p.display_name)}</strong></td>
                  <td>${roleBadge(p.account_role)}</td>
                  <td class="mono">${esc(p.alipay_code || "-")}</td>
                  <td class="mono">${esc(p.proxy_code || "-")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </details>
    `;
    openDrawer("营业执照主体全景穿透", `${e.entity_code} · ${e.entity_name}`, html, "", () => openEntityDetailDrawer(entId));
  }

  function openAlipayDetailDrawer(aliId) {
    const a = state.boot.alipay_accounts.find((x) => x.id === aliId);
    if (!a) return;
    const bills = state.boot.alipay_bills.filter((b) => b.alipay_account_id === a.id || b.deducted_master_alipay_id === a.id);
    const aliCase = window.LedgerPortals ? window.LedgerPortals.getCaseForTarget("alipay", a.id) : null;
    const html = `
      ${aliCase ? `
      <div class="panel-card" style="border-color:var(--purple-border);background:var(--purple-bg);">
        <div class="panel-head">
          <h3>💳 本企业支付宝 5 步极速开户清单 ${qTip("dual_track_gate")}</h3>
          ${window.LedgerPortals ? window.LedgerPortals.caseSummaryBadge(aliCase) : ""}
        </div>
        <div class="panel-body" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div>
            <strong>当前节点：${esc(aliCase.current_step_code || "已闭环")} ${esc(aliCase.current_step_title || "")}</strong>
            <span class="cell-sub">开企业支付宝并绑卡即可推进开店，不阻塞下游上架（历史 15 步细项可在清单底部选看）</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-open-wizard="${esc(aliCase.id)}">👉 打开 5 步开户清单</button>
        </div>
      </div>` : ""}

      <div class="kv-grid">
        <div class="kv-item"><label>编号 / 槽位</label><div>${esc(a.account_code)} (${esc(a.entity_fund_slot)})</div></div>
        <div class="kv-item"><label>账户性质 & 业务适用</label><div><span class="badge badge-gray">${esc(a.account_ownership_label || "企业支付宝")}</span> ${a.entity_biz_major_type === "physical" ? "· 实物商品拆采购/销售" : ""}</div></div>
        <div class="kv-item"><label>所属营业执照 & 归集方式</label><div>${esc(a.entity_code)} · ${esc(a.pooling_mode_label || "资金管家归集")}</div></div>
        <div class="kv-item"><label>客户个人采购配额</label><div>${esc(a.legal_person_name)} (${a.legal_person_age || "-"}岁) · 已用 ${a.legal_person_personal_used || 0}/${a.legal_person_personal_quota || 2} 个</div></div>
        <div class="kv-item"><label>登录邮箱 / UID</label><div class="mono">${esc(a.login_email)} / ${maskStr(a.alipay_uid, "bank")}</div></div>
        <div class="kv-item"><label>买卖角色</label><div>${roleBadge(a.trade_direction)}</div></div>
        <div class="kv-item"><label>因公支付链路</label><div>${a.is_entity_master_fund ? `唯一主户（下挂 ${a.corporate_pay_sub_accounts.length} 个采购子号）` : a.corporate_pay_enabled ? `因公支付扣 ${esc(a.master_account_code)}` : "独立收款结算"}</div></div>
        <div class="kv-item"><label>提现卡 & 可用余额</label><div class="mono">${esc(a.settlement_bank || "无绑卡")} · ${fenToYuan(a.balance_fen)}</div></div>
        <div class="kv-item"><label>单笔限额 / 冻结备付金</label><div class="mono">${fenToYuan(a.single_tx_limit_fen || 0)} / ${fenToYuan(a.frozen_reserve_fen || 0)}</div></div>
        <div class="kv-item"><label>接口证书 / 财务科目槽</label><div class="mono">${esc(a.cert_sign_mode || "-")} · ${esc(a.finance_book_code || "待映射")}</div></div>
      </div>

      ${renderRelatedVaultCard([["alipay_accounts", a.id]], {
        category: "alipay",
        legal_person_id: a.legal_person_id,
        target_table: "alipay_accounts",
        target_id: a.id,
        title: `${a.account_code} · ${a.account_name}`,
        login_account: a.login_email
      })}

      <div class="panel-card">
        <div class="panel-head"><h3>📑 关联流水 (${bills.length})</h3></div>
        <div class="table-wrap">
          <table class="ledger-table">
            <thead><tr><th>日期</th><th>场景</th><th>发起号 → 扣款主户</th><th>金额</th></tr></thead>
            <tbody>
              ${bills.length === 0 ? `<tr><td colspan="4">暂无流水</td></tr>` : bills.map((b) => `
                <tr>
                  <td class="mono">${esc(b.bill_date)}</td>
                  <td>${esc(b.biz_scene)}</td>
                  <td class="mono">${esc(b.alipay_code)} ${b.master_alipay_name ? `→ ${esc(b.master_alipay_name)}` : ""}</td>
                  <td class="mono">${fenToYuan(b.amount_fen)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    openDrawer("企业支付宝详情", `${a.account_code} · ${a.account_name}`, html, "", () => openAlipayDetailDrawer(aliId));
  }

  function getFormFields(table) {
    const b = state.boot;
    const lpOpts = b.legal_persons.map((x) => ({ v: x.id, l: `${x.name}` }));
    const entOpts = b.business_entities.map((x) => ({ v: x.id, l: `${x.entity_code} · ${x.entity_name}` }));
    const simOpts = [{ v: "", l: "-- 不绑定 --" }, ...b.sim_cards.map((x) => ({ v: x.id, l: `${x.phone_number} (${x.carrier}·${x.real_name_holder})` }))];
    const aliOpts = [{ v: "", l: "-- 无 --" }, ...b.alipay_accounts.map((x) => ({ v: x.id, l: `${x.account_code} [${x.trade_direction}] ${x.account_name} (${x.entity_code})` }))];
    const masterAliOpts = [{ v: "", l: "-- 非因公代扣子号无需选 --" }, ...b.alipay_accounts.filter((x) => x.is_entity_master_fund === 1).map((x) => ({ v: x.id, l: `${x.account_code} (${x.entity_code} 主户) ${x.account_name}` }))];
    const pxOpts = [{ v: "", l: "-- 无 --" }, ...b.proxy_ips.map((x) => ({ v: x.id, l: `${x.proxy_code} (${x.exit_ip} · 已绑${x.reused_platform_count}平台)` }))];
    const adsOpts = [{ v: "", l: "-- 纯真机App不绑Ads窗 --" }, ...b.adspower_profiles.map((x) => ({ v: x.id, l: `${x.profile_code} (#${x.ads_serial_no} · 绑${x.proxy_code})` }))];
    const devOpts = [{ v: "", l: "-- 无 --" }, ...b.physical_devices.map((x) => ({ v: x.id, l: `${x.device_code} · ${x.brand_model}` }))];
    const hostDevOpts = b.physical_devices.filter((x) => x.device_kind === "adspower_pc_host").map((x) => {
      const mh = ((b.cluster_health && b.cluster_health.mac_hosts) || []).find((m) => m.device_id === x.id);
      const slotTxt = mh ? ` [槽位 ${mh.occupied_slots}/${mh.max_account_quota}]` : "";
      return { v: x.id, l: `${x.device_code}${slotTxt} · ${x.brand_model}` };
    });
    const shopTargetOpts = [{ v: "", l: "-- 无导流目标 --" }, ...b.platform_accounts.filter((x) => x.account_role === "sales_only").map((x) => ({ v: x.id, l: `${x.platform_label} · ${x.display_name}` }))];
    const platOpts = Object.entries(b.meta.platform_labels).map(([v, l]) => ({ v, l }));

    const schemas = {
      legal_persons: [
        { k: "name", label: "委托客户/法人姓名", req: true },
        { k: "id_card_no", label: "身份证号码", req: true },
        { k: "personal_alipay_quota", label: "个人采购支付宝配额(<60限2 / ≥60限3)", type: "number", def: 2 },
        { k: "primary_phone", label: "本人主联系手机", req: true },
        { k: "residence_city", label: "常驻城市", def: "浙江杭州" },
        { k: "face_verify_sla", label: "刷脸响应SLA", def: "15分钟内响应" },
        { k: "agency_contract_no", label: "托管运营合同号", def: "AGR-CUSTODY-2026-NEW" },
        { k: "contract_expires_at", label: "托管合同到期日", type: "date", def: "2028-12-31" },
        { k: "notes", label: "备注", span: 2 },
      ],
      business_entities: [
        { k: "legal_person_id", label: "所属委托客户", opts: lpOpts },
        { k: "entity_code", label: "主体编码", def: "ENT-NEW-05", req: true },
        { k: "entity_name", label: "营业执照全称", span: 2, req: true },
        { k: "uscc", label: "统一社会信用代码", req: true },
        { k: "entity_type", label: "主体性质", opts: [{ v: "individual_business", l: "个体工商户(用资金管家归集)" }, { v: "company", l: "有限责任公司(支持API转账)" }, { v: "sole_proprietorship", l: "个人独资企业" }] },
        { k: "fund_pooling_mode", label: "同执照资金归集方式", opts: [{ v: "fund_manager_pool", l: "资金管家·账户集同执照归集(个体户)" }, { v: "api_transfer", l: "支付宝开放平台转账API(仅有限公司)" }] },
        { k: "registration_authority", label: "登记机关", def: "杭州市市场监督管理局", req: true },
        { k: "established_date", label: "成立日期", type: "date", def: "2026-11-14" },
        { k: "registered_address", label: "注册地址", span: 2, req: true },
        { k: "target_store_slots", label: "规划店铺数", type: "number", def: 4 },
        { k: "license_status", label: "状态", opts: [{ v: "active", l: "正常存续" }, { v: "abnormal", l: "异常风险" }] },
        { k: "notes", label: "备注", span: 2 },
      ],
      tax_registrations: [
        { k: "business_entity_id", label: "对应营业执照", opts: entOpts },
        { k: "tax_bureau_name", label: "主管税务局", def: "国家税务总局杭州市税务局", req: true },
        { k: "taxpayer_type", label: "纳税人类型", opts: [{ v: "小规模纳税人", l: "小规模纳税人" }, { v: "一般纳税人", l: "一般纳税人" }] },
        { k: "collection_mode", label: "征收方式", opts: [{ v: "查账征收", l: "查账征收" }, { v: "核定征收", l: "核定征收" }] },
        { k: "filing_cycle", label: "申报周期", opts: [{ v: "按季申报", l: "按季申报" }, { v: "按月申报", l: "按月申报" }] },
        { k: "tax_officer_name", label: "办税员/代账", def: "桐新代账" },
        { k: "bound_sim_id", label: "绑定办税手机", opts: simOpts },
        { k: "current_period", label: "当前税期", def: "2026-Q4" },
        { k: "quarter_sales_fen", label: "本季销售额(分)", type: "number", def: 0 },
        { k: "quarter_exempt_limit_fen", label: "法定按季阈值(分)", type: "number", def: 30000000 },
        { k: "filing_status", label: "申报状态", opts: [{ v: "filed", l: "已申报完税" }, { v: "pending", l: "待申报" }] },
        { k: "next_due_date", label: "下次截止日", type: "date", def: "2027-01-15" },
        { k: "notes", label: "备注", span: 2 },
      ],
      annual_reports: [
        { k: "business_entity_id", label: "对应营业执照", opts: entOpts },
        { k: "report_year", label: "年报年度", type: "number", def: 2026 },
        { k: "aic_bureau_name", label: "管辖市场监管局", def: "杭州市市场监督管理局", req: true },
        { k: "window_period", label: "填报窗口期", def: "2027-01-01 ~ 2027-06-30" },
        { k: "liaison_name", label: "工商联络员", def: "林建国" },
        { k: "liaison_sim_id", label: "联络员手机", opts: simOpts },
        { k: "report_status", label: "公示状态", opts: [{ v: "publicized", l: "已填报公示" }, { v: "pending", l: "待填报" }] },
        { k: "submitted_date", label: "提交日期", type: "date" },
        { k: "notes", label: "备注", span: 2 },
      ],
      alipay_accounts: [
        { k: "legal_person_id", label: "所属委托客户", opts: lpOpts },
        { k: "business_entity_id", label: "归属营业执照", opts: entOpts },
        { k: "account_code", label: "台账编号", def: "ALI-NEW-01", req: true },
        { k: "account_name", label: "企业支付宝名称", req: true },
        { k: "login_email", label: "登录邮箱", def: "new_ali@qingchuan-ops.cn", req: true },
        { k: "alipay_uid", label: "支付宝 UID", def: "2088702611009999" },
        { k: "entity_fund_slot", label: "主体槽位", def: "扩展子号" },
        { k: "account_ownership", label: "账户归属性质", opts: [{ v: "enterprise", l: "🏢 企业支付宝" }, { v: "personal_procurement", l: "👤 个人采购支付宝(实物因公付)" }] },
        { k: "pooling_mode", label: "同执照资金归集模式", opts: [{ v: "", l: "-- 自动按营业执照匹配 --" }, { v: "fund_manager_pool", l: "个体户 · 资金管家同执照归集" }, { v: "api_transfer", l: "有限公司 · 转账API归集" }] },
        { k: "trade_direction", label: "买卖定位", opts: [{ v: "sales_only", l: "🟢 纯销售收款号" }, { v: "purchase_only", l: "🟠 纯采购专用号" }, { v: "master_fund", l: "🟣 3选1主资金池" }] },
        { k: "is_entity_master_fund", label: "设为主体唯一主号(3选1)", opts: [{ v: 0, l: "0 - 否" }, { v: 1, l: "1 - 是" }] },
        { k: "corporate_pay_enabled", label: "开启因公支付扣主户", opts: [{ v: 0, l: "0 - 否" }, { v: 1, l: "1 - 开启" }] },
        { k: "master_alipay_id", label: "因公被扣款主号(须同执照)", opts: masterAliOpts },
        { k: "daily_limit_fen", label: "日限额(分)", type: "number", def: 1500000 },
        { k: "single_tx_limit_fen", label: "单笔限额(分，默认10万)", type: "number", def: 10000000 },
        { k: "bound_sim_id", label: "绑定手机", opts: simOpts },
        { k: "balance_fen", label: "余额(分)", type: "number", def: 0 },
        { k: "frozen_reserve_fen", label: "风险备付冻结金(分)", type: "number", def: 0 },
        { k: "cert_sign_mode", label: "开放平台证书状态", def: "公钥证书三件套已备" },
        { k: "finance_book_code", label: "ERP/金蝶财务科目编码", def: "1012.ALI-NEW" },
        { k: "notes", label: "备注", span: 2 },
      ],
      alipay_bills: [
        { k: "bill_date", label: "账单日期", type: "date", def: "2026-11-14" },
        { k: "business_entity_id", label: "所属营业执照", opts: entOpts },
        { k: "alipay_account_id", label: "发起支付宝", opts: aliOpts.slice(1) },
        { k: "deducted_master_alipay_id", label: "因公实扣/冲回主户", opts: masterAliOpts },
        { k: "related_platform_account_id", label: "关联具体店铺/买券号", opts: [{ v: "", l: "-- 不指定单店 --" }, ...b.platform_accounts.map((x) => ({ v: x.id, l: `${x.account_code} · ${x.display_name}` }))] },
        { k: "flow_direction", label: "资金流向", opts: Object.entries(b.meta.flow_direction_labels || {}).map(([v, l]) => ({ v, l })) },
        { k: "biz_scene", label: "业务场景", def: "大众点评买卡券因公支付", req: true },
        { k: "counterparty", label: "交易对手", req: true },
        { k: "platform_order_ref", label: "平台单号", def: "" },
        { k: "amount_fen", label: "金额(分)", type: "number", def: 10000 },
        { k: "fee_fen", label: "平台扣佣手续费(分)", type: "number", def: 0 },
        { k: "oa_finance_voucher_no", label: "OA/ERP财务凭证号槽", def: "待关联OA/ERP" },
      ],
      platform_accounts: [
        { k: "legal_person_id", label: "所属委托客户", opts: lpOpts },
        { k: "business_entity_id", label: "归属营业执照", opts: [{ v: "", l: "-- 非执照号 --" }, ...entOpts] },
        { k: "platform", label: "业务平台", opts: platOpts },
        { k: "account_role", label: "买卖定位", opts: [{ v: "sales_only", l: "🟢 销售店铺" }, { v: "purchase_only", l: "🟠 采购买卡券号" }, { v: "marketing_only", l: "🟣 社媒引流号" }] },
        { k: "account_code", label: "编号", def: "PA-NEW-01", req: true },
        { k: "display_name", label: "名称/昵称", req: true },
        { k: "platform_login_id", label: "平台登录ID", req: true },
        { k: "selling_category", label: "主营大类", def: "餐饮茶饮券" },
        { k: "selling_items", label: "店铺在卖什么", def: "", span: 2 },
        { k: "store_url", label: "店铺主页网址 (https://...)", def: "", span: 2 },
        { k: "virtual_biz_usage", label: "业务用途", def: "虚拟卡券业务" },
        { k: "settlement_channel", label: "清算/扣款通道", opts: [{ v: "", l: "-- 按平台角色自动匹配 --" }, ...Object.entries(b.meta.settlement_channel_labels || {}).map(([v, l]) => ({ v, l }))] },
        { k: "merchant_account_no", label: "商户号 / mch_id 预留槽", def: "" },
        { k: "settlement_bank_ref", label: "提现落账银行卡/资金池", def: "" },
        { k: "settlement_cycle", label: "结算账期规则", def: "确认收货实时" },
        { k: "commission_rate_bps", label: "平台佣金万分比(60=0.6%)", type: "number", def: 60 },
        { k: "deposit_fen", label: "店铺保证金(分)", type: "number", def: 0 },
        { k: "deposit_source_ref", label: "保证金原路缴退账户", def: "" },
        { k: "frozen_balance_fen", label: "在途/纠纷冻结款(分)", type: "number", def: 0 },
        { k: "month_gmv_fen", label: "当月销项GMV(分)", type: "number", def: 0 },
        { k: "month_cost_fen", label: "当月采购成本(分)", type: "number", def: 0 },
        { k: "month_refund_fen", label: "当月退单冲回(分)", type: "number", def: 0 },
        { k: "tax_invoice_mode", label: "税票与计税口径", def: "个体普票按季30万阈值合规监测" },
        { k: "finance_book_code", label: "ERP/金蝶科目 & OA映射槽", def: "ERP-SHOP-NEW" },
        { k: "alipay_account_id", label: "收付款支付宝", opts: aliOpts },
        { k: "bound_sim_id", label: "绑定手机卡", opts: simOpts },
        { k: "adspower_profile_id", label: "AdsPower窗口", opts: adsOpts },
        { k: "proxy_ip_id", label: "家宽代理IP", opts: pxOpts },
        { k: "physical_device_id", label: "实体设备", opts: devOpts },
        { k: "lead_target_account_id", label: "导流目标小店", opts: shopTargetOpts },
        { k: "operator_staff", label: "负责人", def: "陈晓雯" },
        { k: "notes", label: "备注", span: 2 },
      ],
      proxy_ips: [
        { k: "proxy_code", label: "家宽编号", def: "IP-HZ-17", req: true },
        { k: "provider", label: "供应商", def: "蛟龙家宽代理" },
        { k: "isp_region", label: "运营商与地区", def: "浙江杭州·电信家宽" },
        { k: "protocol", label: "协议", opts: [{ v: "SOCKS5", l: "SOCKS5" }, { v: "HTTP", l: "HTTP" }] },
        { k: "host", label: "连接主机 Host", def: "hz17.jl-resi.net", req: true },
        { k: "port", label: "端口 Port", type: "number", def: 21017 },
        { k: "proxy_user", label: "代理账号", def: "anch_hz17" },
        { k: "proxy_pass", label: "代理密码", def: "Jk9#mP2x17" },
        { k: "exit_ip", label: "实测出口家宽IP", def: "115.236.55.101", req: true },
        { k: "monthly_cost_fen", label: "月费(分，¥10=1000)", type: "number", def: 1000 },
        { k: "purchased_at", label: "开通日期", type: "date", def: "2026-11-14" },
        { k: "expires_at", label: "到期日期", type: "date", def: "2026-12-14", req: true },
      ],
      adspower_profiles: [
        { k: "profile_code", label: "窗口编号", def: "ADS-020", req: true },
        { k: "ads_serial_no", label: "Ads序号", def: "120", req: true },
        { k: "ads_user_id", label: "Ads user_id", def: "k9x2m20", req: true },
        { k: "window_name", label: "窗口名称", req: true },
        { k: "host_device_id", label: "运行宿主机", opts: hostDevOpts },
        { k: "proxy_ip_id", label: "绑定家宽代理IP", opts: pxOpts.slice(1) },
        { k: "role_isolation", label: "隔离属性", opts: [{ v: "sales_only", l: "销售窗" }, { v: "purchase_only", l: "采购窗" }, { v: "marketing_only", l: "社媒窗" }] },
      ],
      physical_devices: [
        { k: "legal_person_id", label: "托管客户(公用留空)", opts: [{ v: "", l: "-- 运营公司公共集群 --" }, ...lpOpts] },
        { k: "device_code", label: "设备编号", def: "DEV-PH-16", req: true },
        { k: "device_kind", label: "设备类型", opts: [{ v: "work_phone", l: "销售工作手机" }, { v: "procurement_phone", l: "采购买卡券专机" }, { v: "adspower_pc_host", l: "AdsPower电脑宿主机" }] },
        { k: "brand_model", label: "品牌型号", def: "小米 12 Pro (12G/256G · 业务员机)", req: true },
        { k: "serial_number", label: "序列号 SN", req: true },
        { k: "role_isolation", label: "隔离职能", opts: [{ v: "sales_only", l: "纯销售终端" }, { v: "purchase_only", l: "纯采购终端" }, { v: "host_cluster", l: "桌面集群宿主" }] },
        { k: "sim_slot_1_id", label: "卡槽1手机号", opts: simOpts },
        { k: "sim_slot_2_id", label: "卡槽2手机号", opts: simOpts },
        { k: "workstation_loc", label: "存放工位", def: "销售一组-05" },
        { k: "custodian_staff", label: "保管人", def: "陈晓雯" },
      ],
      sim_cards: [
        { k: "legal_person_id", label: "所属委托客户", opts: lpOpts },
        { k: "phone_number", label: "11位手机号", req: true },
        { k: "carrier", label: "运营商", opts: [{ v: "中国移动", l: "中国移动" }, { v: "中国联通", l: "中国联通" }, { v: "中国电信", l: "中国电信" }] },
        { k: "card_category", label: "号卡性质（一主4副）", opts: [{ v: "company_master", l: "客户实名新开主卡（统付话费）" }, { v: "company_sub", l: "客户实名新开副卡（随主号扣费）" }, { v: "external_contract", l: "第三方授权合约卡（独立计费）" }] },
        { k: "master_sim_id", label: "所属主卡（新开副卡必选）", opts: [{ v: "", l: "-- 仅副卡必选所属主卡 --" }, ...b.sim_cards.filter((x) => x.card_category === "company_master" && x.sim_status !== "retired").map((x) => ({ v: x.id, l: `${x.phone_number} (${x.carrier}·${x.real_name_holder}·已带${x.sub_count || 0}/4副)` }))] },
        { k: "real_name_holder", label: "实名人姓名", def: "林建国", req: true },
        { k: "billing_mode", label: "计费方式", opts: [{ v: "independent", l: "独立主号/外部余额（需要充值）" }, { v: "shared_master", l: "随主号扣费（副卡免单独充值）" }] },
        { k: "monthly_rent_fen", label: "月租(分)", type: "number", def: 1000 },
        { k: "balance_fen", label: "当前余额(分 · 副卡填0)", type: "number", def: 5000 },
        { k: "contract_end_date", label: "外部卡合约到期日", type: "date" },
      ],
      carrier_quotas: [
        { k: "legal_person_id", label: "关联委托客户", opts: lpOpts },
        { k: "holder_name", label: "实名人姓名", req: true },
        { k: "holder_id_card", label: "身份证号", req: true },
        { k: "carrier", label: "运营商", opts: [{ v: "中国移动", l: "中国移动" }, { v: "中国联通", l: "中国联通" }, { v: "中国电信", l: "中国电信" }] },
        { k: "statutory_limit", label: "法定上限(默认5)", type: "number", def: 5 },
        { k: "existing_personal_cards", label: "原有个人卡数", type: "number", def: 1 },
      ],
    };
    return schemas[table] || [];
  }

  const TABLE_TITLES = {
    legal_persons: "签约委托客户",
    business_entities: "营业执照主体",
    tax_registrations: "税务局登记",
    annual_reports: "工商年报",
    alipay_accounts: "企业支付宝",
    alipay_bills: "支付宝账单流水",
    platform_accounts: "平台商业账号",
    proxy_ips: "家宽代理IP",
    adspower_profiles: "AdsPower窗口",
    physical_devices: "实体设备",
    sim_cards: "手机卡档案",
    carrier_quotas: "运营商占坑配额",
  };

  function openRecordFormDrawer(table, existingRecord = null) {
    const fields = getFormFields(table);
    const isEdit = Boolean(existingRecord);
    const bodyHtml = `
      <div id="form-err" class="form-error-box hidden"></div>
      <form id="record-form" class="form-grid">
        ${fields.map((f) => {
          const curVal = isEdit ? (existingRecord[f.k] ?? "") : (f.def ?? "");
          if (f.opts) {
            return `
              <div class="form-field ${f.span === 2 ? "span-2" : ""}">
                <label>${esc(f.label)}</label>
                <select name="${esc(f.k)}" class="select-control">
                  ${f.opts.map((o) => `<option value="${esc(o.v)}" ${String(curVal) === String(o.v) ? "selected" : ""}>${esc(o.l)}</option>`).join("")}
                </select>
              </div>
            `;
          }
          return `
            <div class="form-field ${f.span === 2 ? "span-2" : ""}">
              <label>${esc(f.label)}${f.req ? " *" : ""}</label>
              <input name="${esc(f.k)}" type="${f.type || "text"}" value="${esc(curVal)}" class="input-control" ${f.req ? "required" : ""} />
            </div>
          `;
        }).join("")}
      </form>
    `;
    const footerHtml = `
      <button class="btn btn-outline" id="btn-cancel-form">取消</button>
      <button class="btn btn-primary" id="btn-save-form">${isEdit ? "保存修改" : "确认录入"}</button>
    `;
    openDrawer(isEdit ? "编辑台账" : "新增录入", `${isEdit ? "编辑" : "新增"} · ${TABLE_TITLES[table] || table}`, bodyHtml, footerHtml);

    if (table === "sim_cards") {
      const catSel = document.querySelector('#record-form select[name="card_category"]');
      const modeSel = document.querySelector('#record-form select[name="billing_mode"]');
      const masterSel = document.querySelector('#record-form select[name="master_sim_id"]');
      const balInput = document.querySelector('#record-form input[name="balance_fen"]');
      const syncSimMode = () => {
        if (!catSel || !modeSel) return;
        if (catSel.value === "company_sub") {
          modeSel.value = "shared_master";
          if (!isEdit && balInput) balInput.value = "0";
        } else {
          modeSel.value = "independent";
          if (masterSel) masterSel.value = "";
        }
      };
      if (catSel) {
        catSel.addEventListener("change", syncSimMode);
        if (!isEdit) syncSimMode();
      }
    }

    document.getElementById("btn-cancel-form").onclick = closeDrawer;
    document.getElementById("btn-save-form").onclick = async () => {
      const formEl = document.getElementById("record-form");
      const errBox = document.getElementById("form-err");
      errBox.classList.add("hidden");
      const fd = new FormData(formEl);
      const payload = {};
      for (const [k, v] of fd.entries()) payload[k] = v;
      try {
        if (isEdit) {
          await apiCall(`/api/records/${table}/${existingRecord.id}`, "PUT", payload);
          toast("保存成功", "success");
        } else {
          await apiCall(`/api/records/${table}`, "POST", payload);
          toast("录入成功", "success");
        }
        closeDrawer();
        await reloadData();
      } catch (e) {
        errBox.textContent = "⛔ " + e.message;
        errBox.classList.remove("hidden");
      }
    };
  }

  // ==================== 15. 5大违规阻断实测演练 ====================
  async function runGuardrailDrill(kind) {
    const ts = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    let label = "";
    let fn = null;

    if (kind === "cross_entity_tax") {
      label = "跨营业执照因公支付串户";
      fn = () => apiCall("/api/records/alipay_accounts", "POST", {
        legal_person_id: "lp-ljg",
        business_entity_id: "ent-ljg-02",
        account_code: "ALI-ILLEGAL-TAX",
        account_name: "测试跨主体采购号",
        login_email: "illegal_tax@qingchuan-ops.cn",
        trade_direction: "purchase_only",
        is_entity_master_fund: 0,
        corporate_pay_enabled: 1,
        master_alipay_id: "ali-01",
      });
    } else if (kind === "buy_sell_mix") {
      label = "销售支付宝绑给买卡券号";
      fn = () => apiCall("/api/records/platform_accounts", "POST", {
        legal_person_id: "lp-ljg",
        business_entity_id: "ent-ljg-01",
        platform: "dianping",
        account_code: "DP-ILLEGAL-MIX",
        display_name: "违规混用测试号",
        platform_login_id: "dp_bad_01",
        account_role: "purchase_only",
        alipay_account_id: "ali-02",
        proxy_ip_id: "px-16",
      });
    } else if (kind === "same_platform_proxy") {
      label = "两家闲鱼店共用同一家宽IP";
      fn = () => apiCall("/api/records/platform_accounts", "POST", {
        legal_person_id: "lp-ljg",
        business_entity_id: "ent-ljg-01",
        platform: "xianyu",
        account_code: "XY-ILLEGAL-IP",
        display_name: "撞IP测试闲鱼店",
        platform_login_id: "tb_bad_ip",
        account_role: "sales_only",
        alipay_account_id: "ali-02",
        proxy_ip_id: "px-01",
      });
    } else if (kind === "delete_active_proxy") {
      label = "直接删除使用中的家宽代理";
      fn = () => apiCall("/api/records/proxy_ips/px-12", "DELETE");
    } else if (kind === "carrier_quota_exceed") {
      label = "超出一主4副实名卡上限";
      fn = () => apiCall("/api/records/sim_cards", "POST", {
        legal_person_id: "lp-ljg",
        phone_number: "13857126299",
        carrier: "中国移动",
        card_category: "company_sub",
        real_name_holder: "林建国",
        billing_mode: "shared_master",
        master_sim_id: "sim-01",
      });
    }

    try {
      await fn();
      state.drillLogs.unshift(`[${ts}] ❌ 异常：${label} 未被拦截`);
    } catch (e) {
      state.drillLogs.unshift(`[${ts}] ✅ 成功拦截【${label}】 → ${e.message}`);
      toast("演练拦截生效：" + e.message, "success");
    }
    renderCurrentView();
  }

  // ==================== 15B. 密码保险箱：iPhone扫码 / Authenticator 解锁弹窗与单条解密 ====================
  let pendingAfterUnlock = null;

  function b64uToUint8(b64u) {
    const pad = "=".repeat((4 - (b64u.length % 4)) % 4);
    const b64 = (b64u + pad).replace(/-/g, "+").replace(/_/g, "/");
    const raw = window.atob(b64);
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
    return arr;
  }

  function bufToB64u(buf) {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return window.btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function closeVaultModal() {
    document.getElementById("vault-modal-backdrop").classList.add("hidden");
    document.getElementById("vault-modal").classList.add("hidden");
  }

  async function lockVaultManual() {
    try {
      if (state.vaultToken) {
        await apiCall("/api/vault/lock", "POST", { token: state.vaultToken });
      }
    } catch (_) {
      // ignore network error on lock
    }
    state.vaultToken = null;
    state.vaultTimerSec = 0;
    state.vaultAuthMethod = "";
    state.revealedSecrets = {};
    renderVaultTopbarBtn();
    renderSidebar();
    renderCurrentView();
    if (currentDrawerRerender && !document.getElementById("drawer-panel").classList.contains("hidden")) {
      currentDrawerRerender();
    }
    toast("🔒 密码保险箱已立即上锁，内存令牌与页面明文已清空", "info");
  }

  async function revealVaultSecret(credId) {
    if (!isVaultUnlocked()) {
      openVaultUnlockModal(async () => {
        await revealVaultSecret(credId);
      });
      return null;
    }
    try {
      const res = await apiCall("/api/vault/reveal", "POST", { id: credId });
      state.revealedSecrets[credId] = res.secret;
      renderCurrentView();
      if (currentDrawerRerender && !document.getElementById("drawer-panel").classList.contains("hidden")) {
        currentDrawerRerender();
      }
      return res.secret;
    } catch (e) {
      toast("⛔ " + e.message, "error");
      if (e.vaultLocked) {
        openVaultUnlockModal(async () => {
          await revealVaultSecret(credId);
        });
      }
      return null;
    }
  }

  async function copyVaultSecretField(credId, fieldName) {
    let sec = state.revealedSecrets[credId];
    if (!sec) {
      sec = await revealVaultSecret(credId);
    }
    if (!sec) return;
    const val = sec[fieldName] || "";
    if (!val) {
      toast("该条目未配置此项密码", "info");
      return;
    }
    await copyTextSafe(val, fieldName === "login_password" ? "登录密码" : "二级/支付密码");
  }

  async function openVaultUnlockModal(afterUnlockFn = null, forceMode = null) {
    pendingAfterUnlock = afterUnlockFn;
    if (forceMode === "passkey") state.vaultAuthTab = "passkey";
    else if (forceMode === "totp" || forceMode === "setup") state.vaultAuthTab = "totp";

    const modal = document.getElementById("vault-modal");
    const backdrop = document.getElementById("vault-modal-backdrop");
    const bodyEl = document.getElementById("vault-modal-body");
    backdrop.classList.remove("hidden");
    modal.classList.remove("hidden");

    const vMeta = (state.boot && state.boot.vault) || {};
    let setupQr = null;
    let setupErr = "";
    if (state.vaultAuthTab === "totp") {
      try {
        const r = await apiCall("/api/vault/setup-qr");
        setupQr = r.data;
      } catch (e) {
        setupErr = e.message;
      }
    }

    const isIpHost = /^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname);
    const webauthnAvailable = Boolean(window.PublicKeyCredential && navigator.credentials) && !isIpHost;
    const localhostUrl = window.location.href.replace(window.location.hostname, "localhost");

    const gAuthImg = window.LedgerGallery ? window.LedgerGallery.assetUrl("/assets/brands/google_authenticator.webp") : "/assets/brands/google_authenticator.webp";
    bodyEl.innerHTML = `
      <div class="subtabs" style="align-self:flex-start;">
        <button type="button" class="subtab-btn ${state.vaultAuthTab === "totp" ? "active" : ""}" id="vtab-totp"><img src="${esc(gAuthImg)}" alt="Google" class="gauth-icon-xs" style="vertical-align:-3px;margin-right:4px;" />Google Authenticator 动态码</button>
        <button type="button" class="subtab-btn ${state.vaultAuthTab === "passkey" ? "active" : ""}" id="vtab-passkey">🪪 iPhone 扫码刷 Face ID / 指纹 Passkey</button>
      </div>

      <div id="vault-modal-err" class="form-error-box hidden"></div>

      ${
        state.vaultAuthTab === "totp"
          ? `
            <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="font-size:13px;font-weight:700;color:var(--ink-primary);display:flex;align-items:center;gap:6px;"><img src="${esc(gAuthImg)}" alt="Google Authenticator" class="gauth-icon-xs" /><span>输入 Google Authenticator 上的 6 位动态口令</span></div>
              <div class="op-btns" style="gap:10px;">
                <input id="vault-otp-input" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000" class="otp-input mono" />
                <button type="button" class="btn btn-primary" id="btn-vault-verify-otp" style="height:44px;padding:0 18px;font-size:13.5px;">🔓 验证解锁 (15分钟)</button>
              </div>
              ${
                setupQr && setupQr.is_demo_mode
                  ? `
                    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center;padding-top:4px;">
                      <button type="button" class="btn btn-outline btn-xs" id="btn-fill-demo-otp" data-demo-code="${esc(setupQr.demo_current_code)}">
                        ⚡ 填入当前30秒演示码 (${esc(setupQr.demo_current_code)} · 剩${setupQr.demo_seconds_left}s)
                      </button>
                      <label style="font-size:11.5px;color:var(--ink-secondary);display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                        <input type="checkbox" id="chk-lock-prod-bind" />
                        我已用本人 iPhone 扫码保存，解锁后关闭演示辅助
                      </label>
                    </div>
                  `
                  : `<span class="cell-sub">✓ 当前已处于生产绑定保护态，请查看您已绑定的 iPhone 获取实时 6 位数字</span>`
              }
            </div>

            <details class="panel-card" ${(forceMode === "setup" || (setupQr && setupQr.is_demo_mode)) ? "open" : ""}>
              <summary style="padding:11px 15px;cursor:pointer;font-weight:700;display:flex;justify-content:space-between;align-items:center;">
                <span>📷 首次绑定 / 换绑：用 iPhone 相机或 Authenticator 扫描二维码</span>
                <span class="badge badge-blue">RFC 6238 标准</span>
              </summary>
              <div class="panel-body">
                ${
                  setupQr
                    ? `
                      <div class="qr-setup-card">
                        <div class="qr-svg-box" title="使用 iPhone 原生相机或 Google/Microsoft Authenticator 扫码">${setupQr.qr_svg}</div>
                        <div style="display:flex;flex-direction:column;gap:7px;font-size:12.5px;color:var(--ink-secondary);">
                          <div><strong>方法 A（苹果原生推荐）：</strong>直接打开 <b>iPhone 相机</b> 对准左侧二维码 → 点击屏幕上方弹出的黄色胶囊<b>「在“密码”中添加验证码」</b>，自动同步至 iCloud 钥匙串并支持 Face ID 保护。</div>
                          <div><strong>方法 B（通用验证器）：</strong>打开 <b>Google / Microsoft Authenticator</b> 点「+ 扫描二维码」即可添加。</div>
                          <div style="margin-top:2px;">
                            手动密钥：<span class="secret-pill"><code class="mono">${esc(setupQr.secret_b32)}</code></span>
                            <button type="button" class="btn btn-ghost btn-xs" data-copy-raw="${esc(setupQr.secret_b32)}">复制密钥</button>
                            <button type="button" class="btn btn-outline btn-xs" id="btn-rotate-totp">🔄 换新二维码</button>
                          </div>
                        </div>
                      </div>
                    `
                    : `<div class="form-error-box">${esc(setupErr || "生产锁定态下需先验证解锁后才可查看或更换绑定二维码")}</div>`
                }
              </div>
            </details>
          `
          : `
            <div style="background:var(--bg-subtle);border:1px solid var(--border-light);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:12px;">
              <div style="font-size:13px;font-weight:700;color:var(--ink-primary);">Apple 原生跨设备扫码刷 Face ID / Mac 指纹通行密钥 (WebAuthn Passkey)</div>
              <p style="margin:0;font-size:12.5px;color:var(--ink-secondary);line-height:1.6;">
                点击下方按钮后，系统将弹出通行密钥窗口：可选择 <b>「iPhone、iPad 或 Android 设备」</b> 生成苹果加密蓝牙/扫码二维码，拿 iPhone 相机一扫并刷 <b>Face ID</b> 即可无密码秒开；若在 Mac 本机操作也可直接按 <b>Touch ID 指纹</b>。
              </p>
              ${
                isIpHost
                  ? `
                    <div class="form-error-box" style="background:var(--amber-bg);border-color:var(--amber-border);color:var(--amber-ink);">
                      💡 浏览器安全标准规定：WebAuthn Passkey 仅在 <code>localhost</code> 或正式 <code>https://</code> 域名下启用（当前地址栏为纯 IP <code>${esc(window.location.hostname)}</code>）。
                      <div style="margin-top:8px;">
                        <a class="btn btn-primary btn-sm" href="${esc(localhostUrl)}">🌐 一键切换至 localhost:5370 启用 iPhone Passkey 扫码</a>
                      </div>
                    </div>
                  `
                  : !webauthnAvailable
                  ? `<div class="form-error-box">当前浏览器环境未开启 WebAuthn，请使用上方第一个标签页「iPhone 密码App / Authenticator 动态码」扫码解锁。</div>`
                  : `
                    <div class="op-btns" style="gap:10px;padding-top:4px;">
                      ${
                        vMeta.webauthn_bound
                          ? `<button type="button" class="btn btn-primary" id="btn-passkey-auth">🔓 唤起 iPhone 扫码刷脸 / 指纹立即解锁</button>`
                          : ""
                      }
                      <button type="button" class="btn ${vMeta.webauthn_bound ? "btn-outline" : "btn-primary"}" id="btn-passkey-reg">
                        🪪 ${vMeta.webauthn_bound ? "重新绑定新 iPhone / 指纹" : "首次注册绑定 iPhone 扫码 / Mac 指纹"}
                      </button>
                    </div>
                    ${vMeta.webauthn_bound ? `<span class="cell-sub">✓ 已绑定凭证：${esc(vMeta.webauthn_label || "老板 Passkey")}</span>` : ""}
                  `
              }
            </div>
          `
      }
    `;

    document.getElementById("vtab-totp").onclick = () => openVaultUnlockModal(pendingAfterUnlock, "totp");
    document.getElementById("vtab-passkey").onclick = () => openVaultUnlockModal(pendingAfterUnlock, "passkey");

    const showModalErr = (msg) => {
      const box = document.getElementById("vault-modal-err");
      if (box) {
        box.textContent = "⛔ " + msg;
        box.classList.remove("hidden");
      }
    };

    const finishUnlock = async (res) => {
      state.vaultToken = res.token;
      state.vaultTimerSec = res.expires_in || 900;
      state.vaultAuthMethod = res.auth_method || "";
      closeVaultModal();
      toast(`🔓 验证通过！密码保险箱已解锁 ${Math.round(state.vaultTimerSec / 60)} 分钟`, "success");
      await reloadData();
      if (typeof pendingAfterUnlock === "function") {
        const cb = pendingAfterUnlock;
        pendingAfterUnlock = null;
        await cb();
      } else if (currentDrawerRerender && !document.getElementById("drawer-panel").classList.contains("hidden")) {
        currentDrawerRerender();
      }
    };

    const otpInput = document.getElementById("vault-otp-input");
    if (otpInput) {
      otpInput.focus();
      const submitOtp = async () => {
        const code = otpInput.value.trim();
        const lockProd = Boolean(document.getElementById("chk-lock-prod-bind") && document.getElementById("chk-lock-prod-bind").checked);
        try {
          const res = await apiCall("/api/vault/unlock-totp", "POST", { code, lock_production_bind: lockProd });
          await finishUnlock(res);
        } catch (e) {
          showModalErr(e.message);
        }
      };
      document.getElementById("btn-vault-verify-otp").onclick = submitOtp;
      otpInput.onkeydown = (ev) => {
        if (ev.key === "Enter") submitOtp();
      };

      const fillBtn = document.getElementById("btn-fill-demo-otp");
      if (fillBtn) {
        fillBtn.onclick = () => {
          otpInput.value = fillBtn.dataset.demoCode || "";
          otpInput.focus();
        };
      }
    }

    const rotateBtn = document.getElementById("btn-rotate-totp");
    if (rotateBtn) {
      rotateBtn.onclick = async () => {
        if (!window.confirm("重新生成将使旧二维码密钥失效，需用 iPhone 重新扫描新二维码。是否继续？")) return;
        try {
          await apiCall("/api/vault/rotate-totp", "POST", {});
          toast("已生成全新 160-bit TOTP 密钥二维码", "success");
          await reloadData();
          await openVaultUnlockModal(pendingAfterUnlock, "setup");
        } catch (e) {
          showModalErr(e.message);
        }
      };
    }

    const regBtn = document.getElementById("btn-passkey-reg");
    if (regBtn) {
      regBtn.onclick = async () => {
        try {
          const chRes = await apiCall("/api/vault/webauthn/challenge", "POST", { purpose: "register" });
          const ch = chRes.data;
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge: b64uToUint8(ch.challenge),
              rp: { name: "AnchorLedger 老板全量台账", id: window.location.hostname },
              user: {
                id: new TextEncoder().encode("boss_primary_vault"),
                name: "boss@anchor-ledger.local",
                displayName: "老板主控密码保险箱"
              },
              pubKeyCredParams: [
                { type: "public-key", alg: -7 },
                { type: "public-key", alg: -257 }
              ],
              authenticatorSelection: {
                userVerification: "preferred",
                residentKey: "preferred"
              },
              timeout: 90000
            }
          });
          const verRes = await apiCall("/api/vault/webauthn/verify", "POST", {
            purpose: "register",
            challenge_id: ch.challenge_id,
            cred_id: bufToB64u(cred.rawId),
            client_data_json: bufToB64u(cred.response.clientDataJSON),
            label: "老板 iPhone FaceID / Mac 通行密钥"
          });
          await finishUnlock(verRes);
        } catch (e) {
          showModalErr(e.message || "已取消扫码或通行密钥注册未完成");
        }
      };
    }

    const authBtn = document.getElementById("btn-passkey-auth");
    if (authBtn) {
      authBtn.onclick = async () => {
        try {
          const chRes = await apiCall("/api/vault/webauthn/challenge", "POST", { purpose: "authenticate" });
          const ch = chRes.data;
          const assertion = await navigator.credentials.get({
            publicKey: {
              challenge: b64uToUint8(ch.challenge),
              rpId: window.location.hostname,
              allowCredentials: ch.cred_id ? [{ type: "public-key", id: b64uToUint8(ch.cred_id) }] : [],
              userVerification: "preferred",
              timeout: 90000
            }
          });
          const verRes = await apiCall("/api/vault/webauthn/verify", "POST", {
            purpose: "authenticate",
            challenge_id: ch.challenge_id,
            cred_id: bufToB64u(assertion.rawId),
            client_data_json: bufToB64u(assertion.response.clientDataJSON)
          });
          await finishUnlock(verRes);
        } catch (e) {
          showModalErr(e.message || "已取消扫码或通行密钥验证未完成");
        }
      };
    }
  }

  async function openVaultFormDrawer(existingItem = null, preset = null) {
    if (!isVaultUnlocked()) {
      openVaultUnlockModal(() => openVaultFormDrawer(existingItem, preset));
      return;
    }

    let decrypted = null;
    if (existingItem) {
      decrypted = state.revealedSecrets[existingItem.id] || (await revealVaultSecret(existingItem.id));
    }
    const init = existingItem || preset || {};
    const lpOpts = (state.boot.legal_persons || []).map((x) => ({ v: x.id, l: x.name }));

    const bodyHtml = `
      <div id="vault-form-err" class="form-error-box hidden"></div>
      <form id="vault-record-form" class="form-grid">
        <div class="form-field">
          <label>密码分类 *</label>
          <select name="category" class="select-control">
            ${VAULT_CAT_META.map((m) => `<option value="${esc(m.key)}" ${(init.category || "platform") === m.key ? "selected" : ""}>${esc(m.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>委托客户视角</label>
          <select name="legal_person_id" class="select-control">
            <option value="">-- 公共底层基础设施 --</option>
            ${lpOpts.map((o) => `<option value="${esc(o.v)}" ${(init.legal_person_id || "lp-ljg") === o.v ? "selected" : ""}>${esc(o.l)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field span-2">
          <label>业务条目标题 *</label>
          <input name="title" class="input-control" value="${esc(init.title || "")}" placeholder="如：ENT-LJG-01 · 电子税务局 / XHS-S-01 · 小红书小店" required />
        </div>
        <div class="form-field">
          <label>登录账号 / 税号 / 手机号 *</label>
          <input name="login_account" class="input-control mono" value="${esc(init.login_account || "")}" required />
        </div>
        <div class="form-field">
          <label>登录密码（落库自动加密为 ENCv1 密文）*</label>
          <input name="login_password" class="input-control mono" value="${esc(decrypted ? decrypted.login_password : "")}" placeholder="输入明文，后端立即独立随机盐加密" />
        </div>
        <div class="form-field">
          <label>二级密码名称</label>
          <input name="secondary_label" class="input-control" value="${esc(init.secondary_label || "支付/交易密码")}" />
        </div>
        <div class="form-field">
          <label>二级密码 / 6位支付盾密 / PIN</label>
          <input name="secondary_password" class="input-control mono" value="${esc(decrypted ? decrypted.secondary_password : "")}" placeholder="选填，独立加密存储" />
        </div>
        <div class="form-field span-2">
          <label>子账号自带 2FA TOTP Base32 种子（选填，填入后可直接在台账代算6位动态码）</label>
          <input name="account_totp_secret" class="input-control mono" value="${esc(decrypted ? decrypted.account_totp_secret : "")}" placeholder="如 JBSWY3DPEHPK3PXP（选填）" />
        </div>
        <div class="form-field span-2">
          <label>加密安全备注（子邮箱密码 / 找回问题 / 盾口令说明）</label>
          <input name="recovery_note" class="input-control" value="${esc(decrypted ? decrypted.recovery_note : "")}" placeholder="此备注同样全密文加密存储" />
        </div>
        <input type="hidden" name="target_table" value="${esc(init.target_table || "")}" />
        <input type="hidden" name="target_id" value="${esc(init.target_id || "")}" />
      </form>
    `;

    const footerHtml = `
      ${existingItem ? `<button type="button" class="btn btn-danger" id="btn-del-vault-item">删除此条密码</button>` : ""}
      <button type="button" class="btn btn-outline" id="btn-cancel-vault-form">取消</button>
      <button type="button" class="btn btn-primary" id="btn-save-vault-form">${existingItem ? "加密保存修改" : "确认加密入库"}</button>
    `;

    openDrawer(existingItem ? "编辑加密密钥" : "新增加密密钥", `${existingItem ? "编辑" : "新增"} · 密码保险箱条目`, bodyHtml, footerHtml);

    document.getElementById("btn-cancel-vault-form").onclick = closeDrawer;
    document.getElementById("btn-save-vault-form").onclick = async () => {
      const fd = new FormData(document.getElementById("vault-record-form"));
      const payload = {};
      for (const [k, v] of fd.entries()) payload[k] = v;
      if (existingItem) payload.id = existingItem.id;
      try {
        const res = await apiCall("/api/vault/save", "POST", payload);
        delete state.revealedSecrets[res.id];
        toast("已使用 ENCv1 认证加密写入密码库", "success");
        closeDrawer();
        await reloadData();
      } catch (e) {
        const errEl = document.getElementById("vault-form-err");
        errEl.textContent = "⛔ " + e.message;
        errEl.classList.remove("hidden");
      }
    };

    const delBtn = document.getElementById("btn-del-vault-item");
    if (delBtn && existingItem) {
      delBtn.onclick = async () => {
        if (!window.confirm("确认永久删除该条加密密码吗？")) return;
        try {
          await apiCall("/api/vault/delete", "POST", { id: existingItem.id });
          delete state.revealedSecrets[existingItem.id];
          toast("已删除该密码条目", "success");
          closeDrawer();
          await reloadData();
        } catch (e) {
          toast("⛔ " + e.message, "error");
        }
      };
    }
  }

  // 每秒刷新解锁倒计时，超时自动清空内存明文并上锁
  setInterval(() => {
    if (state.vaultToken && state.vaultTimerSec > 0) {
      state.vaultTimerSec -= 1;
      if (state.vaultTimerSec <= 0) {
        state.vaultToken = null;
        state.vaultTimerSec = 0;
        state.vaultAuthMethod = "";
        state.revealedSecrets = {};
        renderVaultTopbarBtn();
        renderSidebar();
        renderCurrentView();
        toast("🔒 密码库 15 分钟临时解锁已到期，已自动重新上锁", "info");
      } else {
        renderVaultTopbarBtn();
      }
    }
  }, 1000);

  function closeAllKebabMenus() {
    document.querySelectorAll(".row-kebab-menu").forEach((m) => m.classList.add("hidden"));
  }

  // ==================== 16. 全局事件绑定 ====================
  function bindEvents() {
    document.getElementById("lp-filter").addEventListener("change", (e) => {
      state.lpFilter = e.target.value;
      renderSidebar();
      renderCurrentView();
    });

    document.getElementById("global-search").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderSidebar();
      renderCurrentView();
    });

    document.getElementById("btn-vault-status").addEventListener("click", () => {
      if (isVaultUnlocked()) {
        lockVaultManual();
      } else {
        openVaultUnlockModal();
      }
    });

    document.getElementById("vault-modal-close").addEventListener("click", closeVaultModal);
    document.getElementById("vault-modal-backdrop").addEventListener("click", closeVaultModal);

    document.getElementById("btn-open-glossary").addEventListener("click", openGlossaryDrawer);

    const themeBtn = document.getElementById("btn-toggle-theme");
    if (themeBtn) {
      themeBtn.addEventListener("click", (e) => {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        const next = isDark ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        e.currentTarget.textContent = next === "dark" ? "☀️" : "🌙";
      });
    }

    const densityBtn = document.getElementById("btn-toggle-density");
    if (densityBtn) {
      densityBtn.addEventListener("click", (e) => {
        const isCompact = document.body.classList.toggle("density-compact");
        e.currentTarget.textContent = isCompact ? "📐 切换舒适留白视图" : "📐 切换紧凑表格视图";
      });
    }

    document.getElementById("btn-toggle-mask").addEventListener("click", (e) => {
      state.masked = !state.masked;
      e.currentTarget.textContent = state.masked ? "🙈 切换为明文显示" : "👁 切换为脱敏显示";
      renderCurrentView();
    });

    document.getElementById("btn-quick-create").addEventListener("click", (e) => {
      e.stopPropagation();
      closeAllKebabMenus();
      document.getElementById("quick-create-menu").classList.toggle("hidden");
      const tm = document.getElementById("tools-menu");
      if (tm) tm.classList.add("hidden");
    });

    const toolsBtn = document.getElementById("btn-tools-menu");
    if (toolsBtn) {
      toolsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeAllKebabMenus();
        const tm = document.getElementById("tools-menu");
        if (tm) tm.classList.toggle("hidden");
        document.getElementById("quick-create-menu").classList.add("hidden");
      });
    }

    document.getElementById("quick-create-menu").addEventListener("click", (e) => {
      const vBtn = e.target.closest("[data-create-vault]");
      if (vBtn) {
        openVaultFormDrawer(null, null);
        return;
      }
      const btn = e.target.closest("[data-create]");
      if (btn) openRecordFormDrawer(btn.dataset.create, null);
    });

    document.getElementById("btn-reset-demo").addEventListener("click", async () => {
      if (!window.confirm("确定重置回初始基准台账数据吗？")) return;
      await apiCall("/api/actions/reset-baseline", "POST", {});
      state.vaultToken = null;
      state.vaultTimerSec = 0;
      state.revealedSecrets = {};
      toast("已恢复初始基准数据", "success");
      await reloadData();
    });

    document.getElementById("drawer-close").addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllKebabMenus();
        hideQTipPopover();
        closeVaultModal();
        closeDrawer();
      }
    });

    const qtipBd = document.getElementById("qtip-backdrop");
    if (qtipBd) qtipBd.addEventListener("click", hideQTipPopover);
    window.addEventListener("scroll", closeAllKebabMenus, true);

    document.addEventListener("click", (e) => {
      document.getElementById("quick-create-menu").classList.add("hidden");
      const tm = document.getElementById("tools-menu");
      if (tm) tm.classList.add("hidden");
      if (!e.target.closest(".row-kebab-wrap")) {
        closeAllKebabMenus();
      }
      if (!e.target.closest("[data-tip]") && !e.target.closest("#qtip-popover")) {
        hideQTipPopover();
      }
    });

    document.body.addEventListener("click", async (e) => {
      // 1. 优先拦截小问号点击（点击滑出右侧 Help 抽屉，不再悬停乱闪）
      const tipBtn = e.target.closest("[data-tip]");
      if (tipBtn) {
        e.stopPropagation();
        closeAllKebabMenus();
        if (pinnedTipBtn === tipBtn) hideQTipPopover();
        else showQTipPopover(tipBtn);
        return;
      }

      // 1A. 行末 ⋯ 溢出菜单定位打开，及点击菜单项后自动收起菜单（不阻止后续代理执行）
      const kebabBtn = e.target.closest("[data-row-kebab]");
      if (kebabBtn) {
        e.stopPropagation();
        const wrap = kebabBtn.closest(".row-kebab-wrap");
        const menu = wrap && wrap.querySelector(".row-kebab-menu");
        if (!menu) return;
        const wasHidden = menu.classList.contains("hidden");
        closeAllKebabMenus();
        if (wasHidden) {
          menu.classList.remove("hidden");
          const rect = kebabBtn.getBoundingClientRect();
          const menuW = Math.max(menu.offsetWidth || 180, 176);
          const menuH = Math.min(menu.offsetHeight || 220, 320);
          let left = rect.right - menuW;
          if (left < 12) left = 12;
          if (left + menuW > window.innerWidth - 12) left = window.innerWidth - menuW - 12;
          let top = rect.bottom + 4;
          if (top + menuH > window.innerHeight - 16) {
            top = Math.max(12, rect.top - menuH - 4);
          }
          menu.style.left = `${left}px`;
          menu.style.top = `${top}px`;
        }
        return;
      }
      if (e.target.closest(".row-kebab-menu")) {
        closeAllKebabMenus();
      }

      if (e.target.closest("#qtip-popover")) return;

      // 1B. 密码保险箱按钮动作
      const copyRawBtn = e.target.closest("[data-copy-raw]");
      if (copyRawBtn) {
        e.stopPropagation();
        await copyTextSafe(copyRawBtn.dataset.copyRaw, "账号/密钥");
        return;
      }

      const openVaultBtn = e.target.closest("[data-open-vault-modal]");
      if (openVaultBtn) {
        e.stopPropagation();
        const mode = openVaultBtn.dataset.openVaultModal;
        openVaultUnlockModal(null, mode === "1" ? null : mode);
        return;
      }

      const lockPageBtn = e.target.closest("#btn-vault-lock-page");
      if (lockPageBtn) {
        e.stopPropagation();
        await lockVaultManual();
        return;
      }

      const revealBtn = e.target.closest("[data-vault-reveal]");
      if (revealBtn) {
        e.stopPropagation();
        await revealVaultSecret(revealBtn.dataset.vaultReveal);
        return;
      }

      const hideBtn = e.target.closest("[data-vault-hide]");
      if (hideBtn) {
        e.stopPropagation();
        delete state.revealedSecrets[hideBtn.dataset.vaultHide];
        renderCurrentView();
        if (currentDrawerRerender && !document.getElementById("drawer-panel").classList.contains("hidden")) {
          currentDrawerRerender();
        }
        return;
      }

      const vCopyBtn = e.target.closest("[data-vault-copy]");
      if (vCopyBtn) {
        e.stopPropagation();
        await copyVaultSecretField(vCopyBtn.dataset.vaultCopy, vCopyBtn.dataset.copyField);
        return;
      }

      const vEditBtn = e.target.closest("[data-vault-edit]");
      if (vEditBtn) {
        e.stopPropagation();
        const item = ((state.boot.vault && state.boot.vault.items) || []).find((x) => x.id === vEditBtn.dataset.vaultEdit);
        if (item) openVaultFormDrawer(item, null);
        return;
      }

      const vCreateBtn = e.target.closest("[data-vault-create]");
      if (vCreateBtn) {
        e.stopPropagation();
        openVaultFormDrawer(null, null);
        return;
      }

      const vCreatePreset = e.target.closest("[data-vault-create-preset]");
      if (vCreatePreset) {
        e.stopPropagation();
        try {
          const preset = JSON.parse(vCreatePreset.dataset.vaultCreatePreset);
          openVaultFormDrawer(null, preset);
        } catch (_) {
          openVaultFormDrawer(null, null);
        }
        return;
      }

      const jumpVaultCat = e.target.closest("[data-jump-vault-cat]");
      if (jumpVaultCat) {
        e.stopPropagation();
        const cat = jumpVaultCat.dataset.jumpVaultCat;
        state.openFolds.add(`vault:${cat}`);
        state.view = "vault";
        renderSidebar();
        renderCurrentView();
        return;
      }

      // 2. 思维导图节点展开/折叠（原地刷新并锁定点击节点视角，禁止整页重绘导致横向回到起点）
      const mmToggle = e.target.closest("[data-mm-toggle]");
      if (mmToggle) {
        e.stopPropagation();
        const id = mmToggle.dataset.mmToggle;
        const isExpanding = !state.mmExpanded.has(id);
        if (isExpanding) state.mmExpanded.add(id);
        else state.mmExpanded.delete(id);
        refreshMindMapInPlace({ anchorId: id, isExpanding });
        return;
      }

      const mmPreset = e.target.closest("[data-mm-preset]");
      if (mmPreset) {
        const p = mmPreset.dataset.mmPreset;
        const tree = buildMindMapData(getFilteredCollections());
        if (p === "trunk") {
          state.mmExpanded = new Set(["root"]);
        } else if (p === "level2") {
          state.mmExpanded = new Set(collectAllMmIds(tree, 2));
        } else if (p === "all") {
          state.mmExpanded = new Set(collectAllMmIds(tree, 6));
        } else if (p === "warn") {
          state.mmExpanded = collectWarnMmIds(tree);
        }
        refreshMindMapInPlace({ resetScrollLeft: p === "trunk" });
        return;
      }

      const homeModeBtn = e.target.closest("[data-home-mode]");
      if (homeModeBtn) {
        state.homeMode = homeModeBtn.dataset.homeMode;
        refreshMindMapInPlace({ resetScrollLeft: false });
        return;
      }

      // 3. 详情穿透与动作按钮（放在 fold-toggle 之前，避免折叠头内按钮触发收起）
      const openCreate = e.target.closest("[data-open-create]");
      if (openCreate) { e.stopPropagation(); openRecordFormDrawer(openCreate.dataset.openCreate, null); return; }

      const editBtn = e.target.closest("[data-edit-table]");
      if (editBtn) {
        e.stopPropagation();
        const tbl = editBtn.dataset.editTable;
        const rec = (state.boot[tbl] || []).find((r) => r.id === editBtn.dataset.editId);
        if (rec) openRecordFormDrawer(tbl, rec);
        return;
      }

      const delBtn = e.target.closest("[data-del-table]");
      if (delBtn) {
        e.stopPropagation();
        if (!window.confirm("确认删除该条记录吗？（若触发防关联保护将被自动拦截）")) return;
        try {
          await apiCall(`/api/records/${delBtn.dataset.delTable}/${delBtn.dataset.delId}`, "DELETE");
          toast("已删除", "success");
          await reloadData();
        } catch (err) {
          toast("⛔ " + err.message, "error");
        }
        return;
      }

      const quickCat = e.target.closest("[data-quick-catalog]");
      if (quickCat) { e.stopPropagation(); openQuickStoreCatalogDrawer(quickCat.dataset.quickCatalog); return; }

      const detailPlat = e.target.closest("[data-detail-plat]");
      if (detailPlat) { openPlatDetailDrawer(detailPlat.dataset.detailPlat); return; }

      const detailDev = e.target.closest("[data-detail-device]");
      if (detailDev) { openDeviceDetailDrawer(detailDev.dataset.detailDevice); return; }

      const detailSim = e.target.closest("[data-detail-sim]");
      if (detailSim) { openSimDetailDrawer(detailSim.dataset.detailSim); return; }

      const detailPx = e.target.closest("[data-detail-proxy]");
      if (detailPx) { openProxyDetailDrawer(detailPx.dataset.detailProxy); return; }

      const renewPx = e.target.closest("[data-renew-proxy]");
      if (renewPx) {
        try {
          const r = await apiCall("/api/actions/proxy-renew", "POST", { proxy_ip_id: renewPx.dataset.renewProxy, months: 1 });
          toast(`已续期 1 个月，新到期日：${r.new_expires_at}`, "success");
          await reloadData();
        } catch (err) {
          toast(err.message, "error");
        }
        return;
      }

      const detailEnt = e.target.closest("[data-detail-entity]");
      if (detailEnt) { openEntityDetailDrawer(detailEnt.dataset.detailEntity); return; }

      const detailAli = e.target.closest("[data-detail-alipay]");
      if (detailAli) { openAlipayDetailDrawer(detailAli.dataset.detailAlipay); return; }

      // 4. 折叠面板开关 & 批量展开/收起
      const batchFold = e.target.closest("[data-batch-fold]");
      if (batchFold) {
        const ids = batchFold.dataset.batchFold.split(",").filter(Boolean);
        const open = batchFold.dataset.batchDir === "open";
        for (const id of ids) {
          if (open) state.openFolds.add(id);
          else state.openFolds.delete(id);
        }
        renderCurrentView();
        return;
      }

      const foldHead = e.target.closest("[data-fold-toggle]");
      if (foldHead) {
        const id = foldHead.dataset.foldToggle;
        if (state.openFolds.has(id)) state.openFolds.delete(id);
        else state.openFolds.add(id);
        renderCurrentView();
        return;
      }

      // 5. 导航与筛选切换
      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) { state.view = navBtn.dataset.nav; renderSidebar(); renderCurrentView(); return; }

      const jumpCard = e.target.closest("[data-jump-view]");
      if (jumpCard) { state.view = jumpCard.dataset.jumpView; renderSidebar(); renderCurrentView(); return; }

      const aliSub = e.target.closest("[data-ali-sub]");
      if (aliSub) { state.alipaySubTab = aliSub.dataset.aliSub; renderCurrentView(); return; }

      const aliRole = e.target.closest("[data-ali-role]");
      if (aliRole) { state.alipayRole = aliRole.dataset.aliRole; renderCurrentView(); return; }

      const aliEnt = e.target.closest("[data-ali-ent]");
      if (aliEnt) { state.alipayEnt = aliEnt.dataset.aliEnt; renderCurrentView(); return; }

      const platGrp = e.target.closest("[data-plat-grp]");
      if (platGrp) {
        state.platGroupBy = platGrp.dataset.platGrp;
        if (platGrp.dataset.platRole) state.platRole = platGrp.dataset.platRole;
        const pDim = getViewDim("platforms");
        pDim.groupBy = state.platGroupBy === "entity" ? "by_entity" : "flat";
        pDim.page = 1;
        renderCurrentView();
        return;
      }

      const platR = e.target.closest("[data-plat-role]");
      if (platR) { state.platRole = platR.dataset.platRole; getViewDim("platforms").page = 1; renderCurrentView(); return; }

      const platCat = e.target.closest("[data-plat-cat]");
      if (platCat) { state.platCat = platCat.dataset.platCat; getViewDim("platforms").page = 1; renderCurrentView(); return; }

      const netSub = e.target.closest("[data-net-sub]");
      if (netSub) { state.netSubTab = netSub.dataset.netSub; renderCurrentView(); return; }

      const devTab = e.target.closest("[data-dev-tab]");
      if (devTab) { state.devTab = devTab.dataset.devTab; renderCurrentView(); return; }

      const simTab = e.target.closest("[data-sim-tab]");
      if (simTab) { state.simTab = simTab.dataset.simTab; renderCurrentView(); return; }

      const entTab = e.target.closest("[data-ent-tab]");
      if (entTab) { state.entTab = entTab.dataset.entTab; renderCurrentView(); return; }

      const vaultTab = e.target.closest("[data-vault-tab]");
      if (vaultTab) { state.vaultTab = vaultTab.dataset.vaultTab; renderCurrentView(); return; }

      const drillBtn = e.target.closest("[data-drill]");
      if (drillBtn) { runGuardrailDrill(drillBtn.dataset.drill); return; }

      // 6. 统一多维透视、筛选、重置与分页控制
      const dimModeBtn = e.target.closest("[data-dim-viewmode]");
      if (dimModeBtn) {
        const d = getViewDim(dimModeBtn.dataset.dimKey);
        d.viewMode = dimModeBtn.dataset.dimViewmode === "table" ? "table" : "gallery";
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dimGrpBtn = e.target.closest("[data-dim-group]");
      if (dimGrpBtn) {
        const d = getViewDim(dimGrpBtn.dataset.dimKey);
        d.groupBy = dimGrpBtn.dataset.dimGroup;
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dimChipBtn = e.target.closest("[data-dim-chip-val]");
      if (dimChipBtn) {
        const d = getViewDim(dimChipBtn.dataset.dimKey);
        const field = dimChipBtn.dataset.dimChipField || "status";
        d[field] = dimChipBtn.dataset.dimChipVal;
        if (dimChipBtn.dataset.dimKey === "store_directory" && field === "status") {
          d.extra = "ALL";
        }
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dirMajorBtn = e.target.closest("[data-dir-major]");
      if (dirMajorBtn) {
        const d = getViewDim("store_directory", { groupBy: "by_category", pageSize: 12 });
        d.status = dirMajorBtn.dataset.dirMajor || "ALL";
        d.extra = "ALL";
        d.store = "ALL";
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dirSubBtn = e.target.closest("[data-dir-subcat]");
      if (dirSubBtn) {
        const d = getViewDim("store_directory", { groupBy: "by_category", pageSize: 12 });
        const cat = dirSubBtn.dataset.dirSubcat || "ALL";
        if (d.extra === cat) {
          d.extra = "ALL";
          d.store = "ALL";
        } else {
          d.extra = cat;
          d.status = dirSubBtn.dataset.dirSubmajor || "ALL";
          d.store = "ALL";
        }
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dirBrandBtn = e.target.closest("[data-dir-brand]");
      if (dirBrandBtn) {
        const d = getViewDim("store_directory", { groupBy: "by_category", pageSize: 12 });
        const bid = dirBrandBtn.dataset.dirBrand || "ALL";
        d.store = d.store === bid ? "ALL" : bid;
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dirEntBtn = e.target.closest("[data-dir-entity]");
      if (dirEntBtn) {
        const d = getViewDim("store_directory", { groupBy: "by_category" });
        const eid = dirEntBtn.dataset.dirEntity || "ALL";
        d.entity = d.entity === eid ? "ALL" : eid;
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dirPickBtn = e.target.closest("[data-dir-pick-item]");
      if (dirPickBtn) {
        const d = getViewDim("store_directory", { groupBy: "by_category" });
        const tok = dirPickBtn.dataset.dirPickItem || "";
        d.q = d.q === tok ? "" : tok;
        d.page = 1;
        renderCurrentView();
        return;
      }

      const dimResetBtn = e.target.closest("[data-dim-reset]");
      if (dimResetBtn) {
        resetViewDim(dimResetBtn.dataset.dimReset);
        renderCurrentView();
        return;
      }

      const dimPageBtn = e.target.closest("[data-dim-page]");
      if (dimPageBtn && !dimPageBtn.disabled) {
        const d = getViewDim(dimPageBtn.dataset.dimKey);
        d.page = Math.max(1, Number(dimPageBtn.dataset.dimPage || 1));
        renderCurrentView();
        return;
      }

      const dimGrpAllBtn = e.target.closest("[data-dim-grp-all]");
      if (dimGrpAllBtn) {
        const vk = dimGrpAllBtn.dataset.dimKey;
        const shouldOpen = dimGrpAllBtn.dataset.dimGrpAll === "open";
        document.querySelectorAll(`.dim-group-card[data-dim-grp-card="${vk}"]`).forEach((det) => {
          det.open = shouldOpen;
        });
        return;
      }
    });

    document.body.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-dim-select]");
      if (sel) {
        const d = getViewDim(sel.dataset.dimKey);
        d[sel.dataset.dimSelect] = sel.value;
        d.page = 1;
        renderCurrentView();
        return;
      }
      const pSel = e.target.closest("[data-dim-pagesize]");
      if (pSel) {
        const d = getViewDim(pSel.dataset.dimPagesize);
        d.pageSize = Number(pSel.value || 15);
        d.page = 1;
        renderCurrentView();
      }
    });

    document.body.addEventListener("toggle", (e) => {
      const fold = e.target && e.target.matches && e.target.matches("[data-dir-fold]") ? e.target : null;
      if (fold && fold.dataset.dirFold in dirFoldState) {
        dirFoldState[fold.dataset.dirFold] = fold.open;
      }
    }, true);

    document.body.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-dim-search]");
      if (!inp) return;
      const vk = inp.dataset.dimSearch;
      const pos = inp.selectionStart ?? inp.value.length;
      const d = getViewDim(vk);
      d.q = inp.value;
      d.page = 1;
      renderCurrentView();
      const restored = [...document.querySelectorAll("[data-dim-search]")].find((el) => el.dataset.dimSearch === vk);
      if (restored) {
        restored.focus();
        try { restored.setSelectionRange(pos, pos); } catch (_) {}
      }
    });
  }

  window.LedgerBridge = {
    state,
    esc,
    qTip,
    fenToYuan,
    fenToShortYuan,
    maskStr,
    matchLP,
    matchSearch,
    renderFoldCard,
    renderRowActions,
    renderTriageBar,
    roleBadge,
    majorBadgeHtml,
    settlementBadge,
    proxyCountdownBadge,
    simCategoryBadge,
    renderVaultSecretRowActions,
    toast,
    apiCall,
    copyTextSafe,
    reloadData,
    renderCurrentView,
    renderSidebar,
    openDrawer,
    closeDrawer,
    isVaultUnlocked,
    openVaultUnlockModal,
    plainForViewer,
    getTipDict: () => TIP_DICT,
    getViewDim,
    resetViewDim,
    buildLedgerLinkIndex,
    dimMatchSearch,
    renderLedgerDimBar,
    renderGroupedOrPagedRows,
  };

  bindEvents();
  if (window.LedgerPortals) {
    window.LedgerPortals.bindPortalEvents();
    window.LedgerPortals.updateTopbarPortalUI();
  }
  if (window.LedgerGovernance) {
    window.LedgerGovernance.bindGovernanceEvents();
  }
  if (window.LedgerHealth) {
    window.LedgerHealth.bindHealthEvents();
  }
  if (window.LedgerTutorials) {
    window.LedgerTutorials.bindTutorialLedgerEvents();
  }
  if (window.LedgerOpeningLifecycle) {
    window.LedgerOpeningLifecycle.bindOpeningLifecycleEvents();
  }
  if (window.LedgerOpeningCenter) {
    window.LedgerOpeningCenter.bindOpeningCenterEvents();
  }
  if (window.LedgerVirtualCenter) {
    window.LedgerVirtualCenter.bindVirtualCenterEvents();
  }
  if (window.LedgerSaasCenter) {
    window.LedgerSaasCenter.bindSaasCenterEvents();
  }
  if (window.LedgerContentHub) {
    window.LedgerContentHub.bindContentHubEvents();
  }
  if (window.LedgerMcnPrivate) {
    window.LedgerMcnPrivate.bindMcnPrivateEvents();
  }
  reloadData();
})();
