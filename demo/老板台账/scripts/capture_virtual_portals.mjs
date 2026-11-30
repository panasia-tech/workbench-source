#!/usr/bin/env node
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = "/Users/user/Documents/ChatGPT/行政管理/outputs/老板全量台账-桌面版-20261114";
const OUT_DIR = path.join(ROOT, "web", "assets", "virtual_portals");
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const TARGETS = [
  { key: "agiso", url: "https://www.agiso.com/", waitMs: 4500 },
  { key: "agiso_open", url: "https://open.agiso.com/", waitMs: 4500 },
  { key: "kami91", url: "https://mai.91kami.com/", waitMs: 4500 },
  { key: "faka_16688", url: "https://www.jingfaka.cn/", waitMs: 4500 },
  { key: "dujiaoka", url: "https://github.com/assimon/dujiaoka", waitMs: 4500 },
  { key: "acg_faka", url: "https://github.com/lizhipay/acg-faka", waitMs: 4500 },
  { key: "afdian", url: "https://afdian.com/", waitMs: 4500 },
  { key: "mianbaoduo", url: "https://mbd.pub/", waitMs: 4500 },
  { key: "whop", url: "https://whop.com/", waitMs: 4500 },
  { key: "lemonsqueezy", url: "https://www.lemonsqueezy.com/", waitMs: 4500 },
  { key: "gumroad", url: "https://gumroad.com/", waitMs: 4500 },
  { key: "sellapp", url: "https://sell.app/", waitMs: 4500 },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "vc-cdp-"));
const port = 9433 + Math.floor(Math.random() * 200);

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

async function inspectPage(cdp) {
  const res = await cdp.send("Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const title = document.title || "";
      const bodyText = (document.body && document.body.innerText || "").trim();
      const textLen = bodyText.length;
      const url = location.href;
      const gated = /just a moment|verify you are human|attention required|access denied|403 forbidden|captcha|robot/i.test(title + " " + bodyText.slice(0, 400));
      return { title, url, textLen, gated };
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
      await cdp.send("Page.navigate", { url: item.url });
      await sleep(item.waitMs || 4500);
      await cdp.send("Runtime.evaluate", { expression: "window.scrollTo(0, 0)" });
      await sleep(400);
      const info = await inspectPage(cdp);
      if (info.gated || info.textLen < 40) {
        const outWebp = path.join(OUT_DIR, `${item.key}.webp`);
        if (fs.existsSync(outWebp)) fs.unlinkSync(outWebp);
        summary.push({ key: item.key, status: "REMOVED_GATED_OR_BLANK", info });
        continue;
      }
      const shot = await captureToWebp(cdp, item.key);
      summary.push({ key: item.key, status: "CAPTURED", info, sizeKB: shot.sizeKB });
    } catch (err) {
      summary.push({ key: item.key, status: "ERROR", error: String(err) });
    }
  }

  console.log(JSON.stringify(summary, null, 2));
  cdp.close();
} finally {
  try {
    chrome.kill("SIGKILL");
  } catch (_) {}
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch (_) {}
}
