# 程序员交接技术规范：全量密码保险箱与 iPhone 扫码 / Authenticator 二次验证方案

> **适用项目**：`account-ops-console`（Node.js + Fastify + TypeScript + PostgreSQL + Redis）  
> **本地可交互参考原型**：同目录下的 `vault_security.py`、`qr_svg.py`、`ledger_server.py`（`/api/vault/*`）及 `web/app.js`（端口 `5370` 已完整跑通演示）  
> **配套 PostgreSQL 建表迁移脚本**：`数据库与迁移/042_vault_totp_webauthn_postgres.sql`

---

## 一、业务目标与纳管密码范围

老板主数据台账除了管理「1签约委托客户 → 受托营业执照 → 独立税务 → 工商年报 → 企业支付宝（同主体3选1+因公支付） → 13类全平台店铺/买卡券号 → ¥10/月家宽代理IP → AdsPower窗口 → 实体真机与手机卡话费」外，需将**全量核心密码**集中加密托管进台账，且**必须经过老板本人 iPhone 扫码或动态验证器（Authenticator）二次认证后方可按需单条解密查看**：

| 分类枚举 (`category`) | 托管密码内容明细 | 二级密钥 / 附加托管项 |
| :--- | :--- | :--- |
| `gov_tax` | 4 套电子税务局企业登录密码、4 套国家企业信用信息公示系统（工商年报）登录口令 | 个税扣缴端申报密码、工商联络员备案口令 |
| `alipay` | 14+ 个企业支付宝登录密码（含主资金池、因公采购子号、销售收款号） | **6 位支付/盾密码**、对应企业子邮箱独立密码 |
| `platform` | 13 类平台（闲鱼/淘宝/京东/微信小店/小红书及小店/抖店/大众点评/抖音/抖省省）登录密码 | 店铺提现二级密码、买券支付口令、**子账号自带 2FA TOTP 种子（系统代算 6 位码）** |
| `network_ads` | AdsPower 团队超级管理员总控密码、家宽代理供应商充值后台密码、全部 SOCKS5 节点密码 | AdsPower 安全锁口令、供应商提卡 API Key、超管 2FA 种子 |
| `device_sim` | 14 部工作/采购手机锁屏密码、2 台宿主机开机密码、全部手机卡运营商掌厅服务密码 | Apple ID / 小米云账号密码、手机卡 **6 位服务密码 & SIM PIN 码** |

---

## 二、为什么推荐同时落地「双轨验证」（iPhone 原生扫码 Passkey + Authenticator 动态码）

老板提出的核心交互诉求是：**“做 Authenticator 或者 iPhone 扫码验证的那种逻辑”**。在现代苹果生态与金融级 Web 安全标准中，这两者正好构成**最佳主备双轨组合**，开发成本低且零短信费用：

### 方案 A（强烈推荐主用）：W3C WebAuthn Passkey —— **真正的「电脑弹码 → iPhone 相机扫码 → 刷 Face ID 秒开」**
- **交互体验**：老板在电脑浏览器点【🔓 解锁密码库】→ 浏览器调用 `navigator.credentials.get()` 原生弹出系统通行密钥面板 → 选择「iPhone 或 iPad」展示苹果官方动态加密二维码（基于 FIDO2 `hybrid` CTAP2 协议）→ 老板拿 **iPhone 原生相机一扫，手机自动弹出 Face ID 刷脸确认** → 电脑端瞬间完成非对称签名验证并解锁！若老板直接在自己的 MacBook 上操作，甚至可以直接按一下 **Touch ID 指纹** 1 秒解锁。
- **技术本质**：椭圆曲线公私钥（`ES256` / P-256）挑战-响应签名。服务端只存公钥，防钓鱼域名绑定（RP ID 强校验），安全性高于任何数字口令。
- **Node.js 成熟库**：`@simplewebauthn/server` + `@simplewebauthn/browser`（零自研密码学风险，200 行代码内即可接通）。
- **前置要求**：线上环境必须启用 `HTTPS` 并配置固定域名（本地开发测试须通过 `http://localhost:端口` 访问，不能用裸 IP `127.0.0.1`）。

### 方案 B（必备双保险 / 离线兜底）：RFC 6238 TOTP —— **Authenticator / iPhone 自带「密码」App 6 位动态码**
- **交互体验**：首次设置时展示 `otpauth://totp/AnchorLedger:Boss?secret=...&issuer=AnchorLedger` 二维码：
  1. 老板可直接用 **iPhone 原生相机扫码**，点击顶部黄色胶囊「在“密码”中添加验证码」，自动存入 iOS 系统自带「密码」App（iCloud 端到端加密同步）；
  2. 或使用 **Google Authenticator / Microsoft Authenticator** 扫码绑定；
  3. 即使办公室断外网、电脑蓝牙受限或跨任意终端登录，只需输入手机上每 30 秒刷新的 **6 位数字动态码** 即可解锁。
- **防重放与防爆破红线**：
  - 验证窗口设为 `window = 1`（允许前后 ±30 秒时钟漂移）；
  - **防重放（Anti-Replay）**：记录 `last_used_time_step = floor(unix_time / 30)`，同一个 30 秒周期内已验证通过的 6 位码严禁二次使用；
  - **防暴力破解（Rate Limit）**：连续 5 次输入错误，强制锁定该账号密码库 15 分钟并触发钉钉告警。

---

## 三、全链路安全架构与「零明文泄露」四条铁律

```
┌──────────────────┐    1. GET /api/bootstrap (无密码明文/无密文)    ┌──────────────────────────┐
│  桌面端浏览器前端 │ ◄────────────────────────────────────────────── │  Fastify API 服务层      │
│  (仅内存态保存    │    2. 扫码 Passkey 签名 或 6位 TOTP 动态码       │  - WebAuthn 公钥验签      │
│   X-Vault-Token  │ ──────────────────────────────────────────────► │  - RFC 6238 TOTP 校验    │
│   15分钟自动清空) │ ◄────────────────────────────────────────────── │  - 签发 Redis 15min 令牌 │
│                  │    3. POST /api/vault/reveal { id } + Token     │                          │
│  点哪条解密哪条   │ ──────────────────────────────────────────────► │  - 校验 Step-Up 令牌     │
└──────────────────┘                                                 │  - 写防篡改审计日志       │
                                                                     │  - KEK 解密 DEK 解密载荷  │
                                                                     └────────────┬─────────────┘
                                                                                  │
                                                       ┌──────────────────────────┴──────────────────────────┐
                                                       ▼                                                     ▼
                                          ┌─────────────────────────┐                           ┌─────────────────────────┐
                                          │ KMS / 环境变量独立主密钥 │                           │ PostgreSQL 数据库        │
                                          │ VAULT_MASTER_KEK (32B)  │                           │ 仅存 AES-256-GCM 密文    │
                                          │ (绝不写入数据库或Git仓库) │                           │ + 只追加不可删改审计日志 │
                                          └─────────────────────────┘                           └─────────────────────────┘
```

### 程序员实现时必须遵守的 4 条安全铁律：
1. **列表接口绝不下发任何密码（哪怕已解锁）**：
   - `/api/bootstrap` 或任何列表查询接口只允许返回 `id, title, category, login_account, has_secondary_pwd, has_sub_totp, password_rotated_at`。
   - **严禁**出现「解锁后一次性把 100 多条明文密码全量返回给前端过滤」的写法！必须只在点击单条【显密】或【复制】时请求 `POST /api/vault/reveal` 单条解密。
2. **信封加密（Envelope Encryption）静态落盘**：
   - 每新增或修改一条密码，用 `crypto.randomBytes(32)` 生成该记录专属的数据密钥 `DEK`，用 `DEK`（`AES-256-GCM` + 12 字节随机 IV + 绑定记录 `id|category` 作为 `AAD` 防移花接木篡改）加密密码载荷；再用环境变量/KMS 中的主密钥 `KEK` 加密 `DEK` 存入 `vault_credentials`。
   - 好处：即便未来轮换主密钥 `KEK`，只需重加密 32 字节的 `encrypted_dek`，无需重加密全表业务数据；即便数据库被整库拖走，没有内存态 `KEK` 也无法破解任何一条密码。
3. **Step-Up 短期会话令牌存内存/Redis，绝不写前端 `localStorage`**：
   - 解锁成功后签发高熵随机令牌 `vault_token`（`Redis key: vault:stepup:<token>`, `TTL = 900s` 即 15 分钟，绑定当前登录管理员 `user_id` 与请求 IP）。
   - 前端仅保存在 JS 闭包变量（`state.vaultToken`）中，页面刷新、倒计时归零或点击顶栏【🔒 立即上锁】(`POST /api/vault/lock`) 时立即从 Redis `DEL` 并清空前端已显密缓存。
4. **不可篡改审计留痕**：
   - 每一次 `UNLOCK_OK`、`UNLOCK_FAILED`、`REVEAL_SECRET`、`UPDATE_SECRET`、`DELETE_SECRET` 均在同一个数据库事务内写入 `vault_audit_logs`（已通过触发器封死 `UPDATE` 和 `DELETE`）。

---

## 四、Node.js / TypeScript 核心参考实现代码（可直接复用于 `account-ops-console`）

### 1. 依赖安装
```bash
pnpm add @simplewebauthn/server otpauth qrcode
pnpm add @simplewebauthn/browser # 前端包
```

### 2. AES-256-GCM 信封加密工具 (`src/security/vaultCrypto.ts`)
```typescript
import crypto from 'node:crypto';

const MASTER_KEK = Buffer.from(process.env.VAULT_MASTER_KEK_HEX!, 'hex'); // 必须为 64 位 hex (32 bytes)
if (MASTER_KEK.length !== 32) {
  throw new Error('FATAL: VAULT_MASTER_KEK_HEX must be exactly 32 bytes (64 hex chars)');
}

export interface SecretPayload {
  loginPassword: string;
  secondaryPassword?: string;
  subAccountTotpSecret?: string;
  recoveryNote?: string;
}

export function encryptCredentialEnvelope(recordId: string, category: string, payload: SecretPayload) {
  const dek = crypto.randomBytes(32);
  const aad = Buffer.from(`${recordId}|${category}`, 'utf8');

  // 1. 用行级 DEK 加密业务密码 JSON
  const payloadIv = crypto.randomBytes(12);
  const dataCipher = crypto.createCipheriv('aes-256-gcm', dek, payloadIv);
  dataCipher.setAAD(aad);
  const ciphertextPayload = Buffer.concat([
    dataCipher.update(JSON.stringify(payload), 'utf8'),
    dataCipher.final(),
  ]);
  const payloadAuthTag = dataCipher.getAuthTag();

  // 2. 用主密钥 KEK 加密 DEK
  const dekIv = crypto.randomBytes(12);
  const kekCipher = crypto.createCipheriv('aes-256-gcm', MASTER_KEK, dekIv);
  kekCipher.setAAD(aad);
  const encryptedDek = Buffer.concat([kekCipher.update(dek), kekCipher.final()]);
  const dekAuthTag = kekCipher.getAuthTag();
  dek.fill(0); // 立即擦除内存中的明文 DEK

  return { encryptedDek, dekIv, dekAuthTag, ciphertextPayload, payloadIv, payloadAuthTag, kekVersion: 1 };
}

export function decryptCredentialEnvelope(
  recordId: string,
  category: string,
  row: {
    encrypted_dek: Buffer;
    dek_iv: Buffer;
    dek_auth_tag: Buffer;
    ciphertext_payload: Buffer;
    payload_iv: Buffer;
    payload_auth_tag: Buffer;
  },
): SecretPayload {
  const aad = Buffer.from(`${recordId}|${category}`, 'utf8');

  const kekDecipher = crypto.createDecipheriv('aes-256-gcm', MASTER_KEK, row.dek_iv);
  kekDecipher.setAAD(aad);
  kekDecipher.setAuthTag(row.dek_auth_tag);
  const dek = Buffer.concat([kekDecipher.update(row.encrypted_dek), kekDecipher.final()]);

  try {
    const dataDecipher = crypto.createDecipheriv('aes-256-gcm', dek, row.payload_iv);
    dataDecipher.setAAD(aad);
    dataDecipher.setAuthTag(row.payload_auth_tag);
    const plainBuf = Buffer.concat([dataDecipher.update(row.ciphertext_payload), dataDecipher.final()]);
    return JSON.parse(plainBuf.toString('utf8')) as SecretPayload;
  } finally {
    dek.fill(0);
  }
}
```

### 3. iPhone 扫码 Passkey 接口流程 (`@simplewebauthn/server`)
- **注册绑定** (`POST /api/vault/webauthn/generate-registration-options` → `verify-registration`)：
  - `rpName`: `'锚点中控·老板全量台账'`
  - `rpID`: 正式域名（如 `'ledger.your-company.cn'`，本地开发为 `'localhost'`）
  - `authenticatorSelection`: `{ userVerification: 'required', residentKey: 'preferred' }`（**不要**写死 `authenticatorAttachment: 'platform'`，这样浏览器会自动提供「使用 iPhone / iPad 相机扫码」跨设备选项！）
- **扫码刷脸解锁** (`POST /api/vault/webauthn/generate-authentication-options` → `verify-authentication`)：
  - 调用 `verifyAuthenticationResponse({ response, expectedChallenge, expectedOrigin, expectedRPID, credential })`；
  - 验签通过后更新 `sign_count = verification.authenticationInfo.newCounter`，并在 Redis 写入 15 分钟 `X-Vault-Token`。

---

## 五、上线前验收清单（Checklist）

- [ ] `VAULT_MASTER_KEK_HEX` 通过服务器环境变量或阿里云/腾讯云 KMS 注入，严禁提交进代码仓库，且老板离线冷备一份主密钥与应急恢复码。
- [ ] 数据库直查 `SELECT * FROM vault_credentials` 确认无任何可读明文密码；直查 `DELETE FROM vault_audit_logs` 确认被触发器拦截报错。
- [ ] 用老板本人的 iPhone 实测两套动作：
  1. 用 iPhone 相机扫 TOTP 二维码存入系统「密码」App，输入 6 位动态码成功解锁；同一 6 位码二次提交被防重放拒绝；
  2. 在 HTTPS 域名下点 Passkey 解锁，用 iPhone 相机扫屏幕二维码并刷 Face ID，1~2 秒内自动完成解锁并倒计时 15 分钟。
- [ ] 点击顶栏【🔒 立即上锁】后，再用旧 `X-Vault-Token` 调用 `/api/vault/reveal` 立即返回 `401 Unauthorized`。
