# 老板全量台账 V3.4 桌面 Demo

源自桌面版现行基线（`2026-11-29`，完整演进见 [`CHANGELOG.md`](./CHANGELOG.md)）。包括受托主体与 66+ 店铺 Gallery（三大类 12+ 子品类）、密码与 Google Authenticator 专窗、开店极速闭环与 3D 浮岛新手向导、工作台治理审核、DDR3 工作站与手机定位遥测、派单容量，以及老板、总经办、主管、员工四种演示入口。

> **2026-11-30 口径更新 & 历史视频说明**：
> - **一主4副只充主号**：`company_sub` 副卡必绑同运营商/同实名主卡（单主号最多 4 副），月租自动随主号扣费，只需给主号充值（`053` 迁移 + Case 23）。
> - **家宽铁律**：`1 条家宽返代 IP = 只绑定 1 个 AdsPower 浏览器窗口（1:1 独占）`，同一窗口内可跨平台（淘宝/小红书/闲鱼/微信小店）各开 1 家店，严禁 2 个窗口共用 1 条宽带。
> - **去审批闭环**：完整保留 ERP 全模块并取消前置阻塞审批门禁，单品 3～5 步当天闭环。
> - **历史视频标注**：旧版 `59:44` 全量主讲视频（`ndMj49yWjX09BkqbsgMeOXplJ3pmz5aA` / `QBnd5ExVEvDlXZQrcakagK7lJyeZqMmz`）已标为 **「老版（仅作业务参考）」**。

## 本机启动

需要 Python 3.10 或更高版本和一个支持现代 JavaScript 的浏览器。Python 标准库和随包前端文件即可运行，无需安装 npm 或 pip 依赖。

```bash
bash ./启动全量台账.sh
```

浏览器打开 [http://127.0.0.1:5370](http://127.0.0.1:5370)。端口被占用时可用 `LEDGER_PORT=15370 bash ./启动全量台账.sh`，然后访问对应端口。用 `Ctrl+C` 停止服务。macOS 也可用 `启动全量台账.command`。

首次启动在本目录 `.demo-runtime/` 生成 SQLite 库和本机随机密钥。界面「恢复标准样本」会重建演示库。演示密码和 TOTP 秘钥在运行时生成。

## 验证

```bash
python3 tests/verify_ledger_all.py
# 兼容入口（调用 verify_ledger_all 22 套全量套件）
python3 tests/verify_demo.py
```

验证会在临时目录启动独立实例，覆盖 23 套端到端回归：受托四主体、企支资金归集与个人年龄限额、`1 家宽 = 1 浏览器窗口` 红线（Case 5c）、号卡一主五号/一主4副只充主号与换绑（Case 23）、AES-256-GCM 密码保险箱与 TOTP、开店双轨与 80 节点教程台账、四端十视角、DDR3 工作站/小米 12 Pro/华为 Mate 40 健康定位与带卡禁报废、店铺快捷登记与 66+ 谱系、重启后密钥持久化。

## 目录

- `web/` 包括 HTML、CSS、JavaScript 源码与 Gallery/品牌实图素材（`assets/gallery/`、`assets/brands/`），由本地 HTTP 服务直接提供。
- `ledger_server.py` 提供业务 API。`db_init_and_seed.py` 定义 SQLite 表、约束、触发器和初始化，各 `*_seed.py` 模块构造完整脱敏演示数据。
- `数据库与迁移/` 存放 PostgreSQL `041`–`053` 增量 SQL，作为研发参考。其前置生产基础表需由对应系统提供，本机 Demo 使用独立 SQLite 模型。

本交付将演示服务固定在 `127.0.0.1`，保留 AdsPower 接口与离线反馈，禁用联机调用。WebAuthn 保留演示流程，正式 SSO、实际 Face ID 跨设备链路、PostgreSQL、OA、钉钉、ERP、真实设备和 AdsPower 接入需在对应环境单独验证。
