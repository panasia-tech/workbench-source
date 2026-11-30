# 更新说明（CHANGELOG）

## 2026-11-30｜五工作台全量同步、更新说明补齐与 10 分钟新版视频上线

本次更新由 5 个工作台同步合入（合并分支：`sync/warehouse-20261129`、`sync/purchase-20261129`、`sync/ledger-20261129`、`sync/sales-20261129`、`sync/support-20261129`）：

### 一、全仓共性升级
1. **完整 ERP 多模块 + 去审批极速闭环**：完整保留各工作台 ERP 全部业务菜单，取消新人 3 关硬锁、强制路测锁、33 步双轨互锁、主管逐单前置审批与材料审核台阻塞，单业务实操流压至 3～5 步；保留采购防风控频率围栏、行情上限、家宽 1:1 返代红线、客服防误关单与保修卡等真业务护栏。
2. **纯电脑宽屏桌面端与大白话 UI**：全线锁定 `min-width: 1200px`（`1440px` 设计基准），取消手机/PDA 小屏适配；统一采用一线大白话、极简留白、折叠收纳与 `?` 抽屉置顶媒体区；全面清理旧版含萌宠/小动物元素资料。
3. **老版视频标注与 10 分钟新版视频**：历史 ~56–75 分钟长视频与旧版节点视频统一标注为 **「老版（仅作业务参考）」**；新版统一制作 9～11 分钟主讲视频并上传钉钉[外部人员培训总页](https://alidocs.dingtalk.com/i/nodes/bva6QBXJwa5myYekU7ROAn4dWn4qY5Pr)。

### 二、各工作台变更明细
- **老板全量台账（V3.4）**：见 [demo/老板台账/CHANGELOG.md](./demo/老板台账/CHANGELOG.md)
  - 落实「1 条家宽返代 IP = 1 个 AdsPower 窗口（不同平台各 1 店）」铁律、66+ 店铺实拍 Gallery、企业 API vs 个体户资金管家与按年龄采购号限额、3D 浮岛 S 形彩虹赛道新手教程与 22/22 端到端回归通过；修正旧组织链接为 `panasia-tech/erp-ledger`。
  - 新版 10 分钟主讲视频（`10:18`）：钉钉节点 `G53mjyd80pDo1GmEczzzwaBM86zbX04v`。
- **销售工作台（V6.2，含内嵌外部客服）**：见 [demo/销售工作台/CHANGELOG.md](./demo/销售工作台/CHANGELOG.md)
  - 升级完整 29 入口 ERP 侧栏、实物 6 维与虚拟 5 维选品 Gallery、100 大类 × 1,000 子类来源台账、`IslandStepper3D.vue` 3D 浮岛彩虹步骤条、`NewbieGuideModal.vue`、AI 上架描述与内嵌 `src/cs/` 完整客服模块；清理旧版萌宠 PDF（`vNG4YZ7JnPBj0zyKToqMNz7qW2LD0oRE`）引用。
  - 销售新版 10 分钟主讲视频（`09:30`）：钉钉节点 `pGBa2Lm8aGpqdKP2hRRj6n4dVgN7R35y`。
- **外部客服工作台（已合入销售 `#/cs-workbench`）**：见 [manuals/外部客服工作台-同步与变更说明.md](./manuals/外部客服工作台-同步与变更说明.md)
  - 完成独立版与销售内嵌版 `src/cs/` 差异合流（深浅色变量、版本标注、`HelpDrawer` 大白话），取消新人 3 关硬锁并保留外包脱敏沙盒与富阳法院保修激活卡、退款 3 步引导、WMS 一件一拍；同步更新归档仓 `panasia-tech/erp-support-workbench`。
  - 外部客服新版 10 分钟主讲视频（`09:42`）：钉钉节点 `P0MALyR8kl5DyXpYsMMDKpnmW3bzYmDO`。
- **采购工作台（V7.4）**：见 [demo/采购工作台/CHANGELOG.md](./demo/采购工作台/CHANGELOG.md)
  - 全栈融入闲鱼外卖 v4.1.11 与防风控「只慢不快」频率围栏、12 项完整 ERP 侧栏、去审批 3～5 步采购闭环、`ProcurementNewbieHub.vue` 新手教程与 3D 浮岛赛道，清除 `newbie` 默认 3 关硬锁旧口径（49+16 项 E2E 全通过）。
  - 采购新版 10 分钟主讲视频（`09:55`）：钉钉节点 `MyQA2dXW7eplaKOETdd39oXXJzlwrZgb`。
- **仓管工作台（V2.3）**：见 [demo/仓管工作台/CHANGELOG.md](./demo/仓管工作台/CHANGELOG.md)
  - 升级 100 款跨品类爱回收步入式验货、48px 极窄单行抬头栏与一屏免拖动布局，移除 `NEWBIE_PRACTICE_GATE_LOCKED` 拦截与作废 PDA/新人硬锁表述，保留上门回收/自提销售与三道快递时效红线。
  - 仓管新版 10 分钟主讲视频（`09:21`）：钉钉节点 `pYLaezmVNezqx3m7TNN5l7xaWrMqPxX6`。
