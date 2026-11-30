# 泛亚五个工作台公开源码与交接总仓

> **2026-11-30 最新同步**：本仓已全量合入 **2026-11-26～11-30** 最新极速闭环（完整保留 ERP 多模块侧栏、去除前置审批与新人 3 关/33 步阻塞硬锁）、纯电脑宽屏桌面端（`1440px` 基线）、各台 `CHANGELOG.md` 更新说明与最新实施手册。原外部客服工作台 V3 已完整并入 `demo/销售工作台`（路由 `#/cs-workbench` 与外包脱敏沙盒 `?as=outsource_lu#/cs-workbench`），仓库收口为 4 个可运行 Demo 目录 + 5 份说明文档。

- **外部成员培训总入口（H5 + 新版 10 分钟主讲视频 + 老版仅作业务参考）**：[四个工作台｜完整 H5 与主讲视频](https://alidocs.dingtalk.com/i/nodes/bva6QBXJwa5myYekU7ROAn4dWn4qY5Pr)
- **全仓更新说明**：[CHANGELOG.md](./CHANGELOG.md)
- **历史工作台源码**：[history/](./history) 来自原主仓库首次迁移快照，见[历史源码说明](./history/README.md)

## 各工作台最新 Demo、更新说明与实施手册

| 工作台 | 最新 Demo 源码 | 更新说明 | 实施与变更手册 | 历史参考入口 |
|---|---|---|---|---|
| 采购工作台（V7.4） | [demo/采购工作台](./demo/采购工作台) | [CHANGELOG](./demo/采购工作台/CHANGELOG.md) | [采购实施手册](./manuals/采购工作台-智能体实施手册.md) | [原采购模块](./history/miniprogram/pages/purchase) |
| 仓管工作台（V2.3） | [demo/仓管工作台](./demo/仓管工作台) | [CHANGELOG](./demo/仓管工作台/CHANGELOG.md) | [仓管实施手册](./manuals/仓管工作台-智能体实施手册.md) | [原仓库模块](./history/miniprogram/pages/warehouse) |
| 销售工作台（含外部客服 V6.2） | [demo/销售工作台](./demo/销售工作台) | [CHANGELOG](./demo/销售工作台/CHANGELOG.md) | [销售实施手册](./manuals/销售工作台-智能体实施手册.md) · [外部客服同步说明](./manuals/外部客服工作台-同步与变更说明.md) | [原销售模块](./history/miniprogram/pages/sales-workbench) · [旧会话](./history/miniprogram/pages/gc-chat) · [旧退货](./history/miniprogram/pages/returns) |
| 老板全量台账（V3.4） | [demo/老板台账](./demo/老板台账) | [CHANGELOG](./demo/老板台账/CHANGELOG.md) | [台账实施手册](./manuals/老板台账-智能体实施手册.md) | [原台账模块](./history/admin-web/src/ledger) |

## 视频与口径约定

- **新版主讲视频（约 10 分钟，2026-11-29/30）**：统一采用「清爽手绘业务逻辑 + 2026-11-29 最新桌面 GUI 实录 + 千问官方预设音色（Serena）」，已于钉钉[外部人员培训总页](https://alidocs.dingtalk.com/i/nodes/bva6QBXJwa5myYekU7ROAn4dWn4qY5Pr)挂载（采购 `09:55`、仓管 `09:21`、销售 `09:30`、外部客服 `09:42`、老板台账 `10:18` 全部 5 支均已上线）。
- **老版主讲视频（~56–75 分钟，2026-11-19）**：统一标注为 **「老版（仅作业务参考）」**，开发联调与界面实现一律以最新源码与新版 10 分钟主讲为准。
- **已清理废止旧口径**：全仓已清零手机/PDA 小屏适配、新人 3 关硬锁、33 步双轨硬闸、主管逐单前置审批及含萌宠元素的旧 PDF/素材。
