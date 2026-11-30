#!/usr/bin/env node
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = "/Users/user/Documents/ChatGPT/行政管理/outputs/老板全量台账-桌面版-20261114";
const OUT_DIR = path.join(ROOT, "web", "assets", "opening_portals");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const TARGETS = [
  {
    key: "wechat_shop",
    url1: "https://store.weixin.qq.com/",
    url2: "https://store.weixin.qq.com/chengzhang",
    scroll2: 0,
  },
  {
    key: "taobao",
    url1: "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
    url2: "https://ishop.taobao.com/openshop/tb_open_shop_landing.htm",
    scroll2: 760,
  },
  {
    key: "tmall",
    url1: "https://zhaoshang.tmall.com/",
    url2: "https://zhaoshang.tmall.com/",
    scroll2: 680,
  },
  {
    key: "jd",
    url1: "https://zhaoshang.jd.com/",
    url2: "https://zhaoshang.jd.com/",
    click2Text: "开店流程",
    scroll2: 0,
  },
  {
    key: "pinduoduo",
    url1: "https://ims.pinduoduo.com/",
    url2: "https://mms.pinduoduo.com/",
    scroll2: 0,
  },
  {
    key: "douyin",
    url1: "https://fxg.jinritemai.com/",
    url2: "https://fxg.jinritemai.com/",
    closeModal2: true,
    scroll2: 520,
  },
  {
    key: "kuaishou",
    url1: "https://www.kwaixiaodian.com/",
    url2: "https://s.kwaixiaodian.com/",
    scroll2: 0,
  },
  {
    key: "xiaohongshu",
    url1: "https://zhaoshang.xiaohongshu.com/",
    url2: "https://ark.xiaohongshu.com/",
    scroll2: 0,
  },
  {
    key: "zhuanzhuan",
    url1: "https://www.zhuanzhuan.com/",
    url2: "https://www.zhuanzhuan.com/",
    scroll2: 720,
  },
  {
    key: "xianyu",
    url1: "https://www.goofish.com/",
    closeModal1: true,
    url2: "https://www.goofish.com/",
    scroll2: 0,
  },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "oc-cdp-"));
const port = 9333 + Math.floor(Math.random() * 200);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--window-size=1280,720",
  "--hide-scrollbars",
  "--lang=zh-CN",
  "--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "about:blank",
], { stdio: "ignore" });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_) {}
    await sleep(250);
  }
  throw new Error("Chrome CDP did not start in time");
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", reject);
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 25000);
    });
  }
  close() {
    this.ws.close();
  }
}

async function inspectPageButtons(cdp) {
  const res = await cdp.send("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const title = document.title || "";
      const textLen = (document.body && document.body.innerText || "").trim().length;
      const url = location.href;
      const vw = window.innerWidth, vh = window.innerHeight;
      const btns = [];
      document.querySelectorAll("a, button, [role='button'], div[class*='btn'], span[class*='btn']").forEach((el) => {
        const r = el.getBoundingClientRect();
        const t = (el.innerText || "").trim().replace(/\\s+/g, " ");
        if (!t || t.length > 26 || r.width < 36 || r.height < 18) return;
        if (r.top < 0 || r.bottom > vh || r.left < 0 || r.right > vw) return;
        if (/开店|入驻|登录|注册|申请|招商|卖闲置|认证|开启|马上|指引|流程/.test(t)) {
          btns.push({
            text: t,
            xPct: Math.round(((r.left + r.width / 2) / vw) * 1000) / 10,
            yPct: Math.round(((r.top + r.height / 2) / vh) * 1000) / 10,
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
        }
      });
      return { title, url, textLen, btns: btns.slice(0, 10), scrollH: document.documentElement.scrollHeight };
    })()`,
  });
  return res.result.value;
}

async function captureToWebp(cdp, outName) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  const tmpPng = path.join(userDataDir, `${outName}.png`);
  const outWebp = path.join(OUT_DIR, `${outName}.webp`);
  fs.writeFileSync(tmpPng, Buffer.from(data, "base64"));
  execFileSync("/opt/homebrew/bin/cwebp", ["-q", "84", "-quiet", tmpPng, "-o", outWebp]);
  const stat = fs.statSync(outWebp);
  return { outWebp, sizeKB: Math.round(stat.size / 1024) };
}

try {
  const wsUrl = await waitForWsUrl();
  const cdp = new CDPClient(wsUrl);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const filterKeys = process.argv.slice(2).filter(Boolean);
  const list = filterKeys.length ? TARGETS.filter((t) => filterKeys.includes(t.key)) : TARGETS;

  const summary = [];
  for (const item of list) {
    try {
      await cdp.send("Page.navigate", { url: item.url1 });
      await sleep(4500);
      await cdp.send("Runtime.evaluate", { expression: "window.scrollTo(0, 0)" });
      await sleep(500);
      if (item.closeModal1) {
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            document.querySelectorAll("[class*='close'], [aria-label='close'], [aria-label='关闭']").forEach(el => {
              const r = el.getBoundingClientRect();
              if (r.width > 8 && r.width < 60 && r.top > 50 && r.top < 350) el.click();
            });
          })()`,
        });
        await sleep(600);
      }
      const info1 = await inspectPageButtons(cdp);
      const shot1 = await captureToWebp(cdp, `${item.key}_1`);

      if (item.url2 !== item.url1 || item.closeModal1) {
        await cdp.send("Page.navigate", { url: item.url2 });
        await sleep(4200);
      }
      if (item.closeModal2) {
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            document.querySelectorAll("[class*='close'], .auxo-modal-close, [aria-label='Close']").forEach(el => {
              const r = el.getBoundingClientRect();
              if (r.width > 8 && r.width < 60) el.click();
            });
          })()`,
        });
        await sleep(600);
      }
      if (item.click2Text) {
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            const el = [...document.querySelectorAll("a, button, span, div")].find(x => (x.innerText || "").trim() === ${JSON.stringify(item.click2Text)});
            if (el) el.click();
          })()`,
        });
        await sleep(1500);
      }
      if (item.scroll2 > 0) {
        const yTarget = item.scroll2;
        await cdp.send("Runtime.evaluate", { expression: `window.scrollTo(0, ${yTarget})` });
        await sleep(800);
      }
      const info2 = await inspectPageButtons(cdp);
      const shot2 = await captureToWebp(cdp, `${item.key}_2`);

      summary.push({
        key: item.key,
        shot1: { ...shot1, title: info1.title, textLen: info1.textLen, url: info1.url, btns: info1.btns },
        shot2: { ...shot2, title: info2.title, textLen: info2.textLen, url: info2.url, btns: info2.btns },
      });
      console.log(`[OK] ${item.key}: _1=${shot1.sizeKB}KB (${info1.title.slice(0, 28)}), _2=${shot2.sizeKB}KB (${info2.title.slice(0, 28)})`);
    } catch (err) {
      console.error(`[ERR] ${item.key}:`, err.message);
    }
  }
  console.log("CAPTURE_REPORT:", JSON.stringify(summary, null, 2));
  cdp.close();
} finally {
  chrome.kill("SIGKILL");
  fs.rmSync(userDataDir, { recursive: true, force: true });
}
