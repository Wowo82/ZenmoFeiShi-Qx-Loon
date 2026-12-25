#!/usr/bin/env node
/**
 * 用 Node 模拟 Loon 的运行环境，对转换后的脚本做冒烟测试：
 *  - 每个脚本按其所属插件的规则类型（http-request / http-response / cron）各跑一次
 *  - 检查是否出现 $prefs / $task / $notify / $environment / bodyBytes / statusCode 等 QX API 未定义报错
 *  - 检查 __qxDone 输出是否仍残留 QX 专用字段
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const util = require("util");

const ROOT = process.argv[2] || path.join(__dirname, "..");
const PLUGIN_DIR = path.join(ROOT, "Loon插件");
const SCRIPT_DIR = path.join(ROOT, "Loon脚本");

// ---- 收集每个脚本需要测试的场景 ----
const scenarios = {}; // script -> Set(types)
function addScenario(script, type) {
  if (script.startsWith("http")) return; // 外部远程脚本，不测
  if (!scenarios[script]) scenarios[script] = new Set();
  scenarios[script].add(type);
}
for (const pf of fs.readdirSync(PLUGIN_DIR)) {
  if (!pf.endsWith(".plugin")) continue;
  const txt = fs.readFileSync(path.join(PLUGIN_DIR, pf), "utf8");
  for (const line of txt.split("\n")) {
    if (line.startsWith("http-request ")) {
      const m = /script-path=([^,]+)/.exec(line);
      if (m) addScenario(m[1].trim(), "request");
    } else if (line.startsWith("http-response ")) {
      const m = /script-path=([^,]+)/.exec(line);
      if (m) addScenario(m[1].trim(), "response");
    } else if (line.startsWith("cron ")) {
      const m = /script-path=([^,]+)/.exec(line);
      if (m) addScenario(m[1].trim(), "cron");
    }
  }
}
// 未被插件引用的脚本也至少跑一次 cron
for (const f of fs.readdirSync(SCRIPT_DIR)) {
  if (f.endsWith(".js") && !scenarios[f]) scenarios[f] = new Set(["cron"]);
}

const BINARY_HINTS = {
  "txsports-ad-clean.js": 1,
  "bili_view_ad.js": 1,
  "Txvideoad.js": 1,
  "yt-auto-response.js": 1,
  "yt-auto-request.js": 1,
};

function makeContext(scriptName, type) {
  const state = { dones: [], notes: [], logs: [], errors: [], store: {}, httpCalls: [] };
  const store = state.store;
  const headers = {
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
    "Content-Type": "application/json",
    Cookie: "test=1",
  };
  const bodyObj = new Uint8Array(Buffer.from(JSON.stringify({ code: 0, data: {}, result: {}, success: true })));
  const ctx = {
    console: {
      log: (...a) => state.logs.push(a.map((x) => String(x)).join(" ")),
      error: (...a) => state.logs.push("ERR " + a.map((x) => String(x)).join(" ")),
      warn: (...a) => state.logs.push("WARN " + a.map((x) => String(x)).join(" ")),
      info: (...a) => state.logs.push(a.map((x) => String(x)).join(" ")),
    },
    setTimeout: (fn) => { try { fn(); } catch (e) { state.errors.push("setTimeout: " + e); } return 0; },
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    TextEncoder,
    TextDecoder: globalThis.TextDecoder,
    URL,
    URLSearchParams,
    atob: (s) => Buffer.from(s, "base64").toString("binary"),
    btoa: (s) => Buffer.from(s, "binary").toString("base64"),
    crypto: undefined,
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;

  ctx.$loon = "Loon 3.5.1 (Build 983)";
  ctx.$persistentStore = {
    read: (k) => (k in store ? store[k] : undefined),
    write: (v, k) => { if (v === undefined || v === null) delete store[k]; else store[k] = String(v); return true; },
    remove: () => { for (const k of Object.keys(store)) delete store[k]; },
  };
  ctx.$notification = { post: (t, s, b, o) => state.notes.push({ t, s, b, o }) };
  ctx.$httpClient = {
    get: (p, cb) => { state.httpCalls.push(["GET", p.url]); cb(null, { status: 200, headers: { "content-type": "application/json" } }, JSON.stringify({ code: 0, data: {}, result: {}, success: true })); },
    post: (p, cb) => { state.httpCalls.push(["POST", p.url]); cb(null, { status: 200, headers: { "content-type": "application/json" } }, JSON.stringify({ code: 0, data: {}, result: {}, success: true })); },
    put: (p, cb) => ctx.$httpClient.post(p, cb),
    delete: (p, cb) => ctx.$httpClient.post(p, cb),
    head: (p, cb) => ctx.$httpClient.get(p, cb),
    options: (p, cb) => ctx.$httpClient.get(p, cb),
    patch: (p, cb) => ctx.$httpClient.post(p, cb),
  };
  ctx.$done = (obj) => { state.dones.push(obj); };
  ctx.$environment = undefined;
  ctx.$config = {};
  ctx.$argument = undefined;

  if (type === "request") {
    ctx.$request = {
      url: "https://example.com/api/test?x=1",
      method: "POST",
      headers: { ...headers },
      body: BINARY_HINTS[scriptName] ? bodyObj : JSON.stringify({ code: 0, data: {}, token: "abc" }),
    };
    ctx.$response = undefined;
  } else if (type === "response") {
    ctx.$request = {
      url: "https://example.com/api/test?x=1",
      method: "GET",
      headers: { ...headers },
      body: "",
    };
    ctx.$response = {
      status: 200,
      headers: { ...headers },
      body: BINARY_HINTS[scriptName] ? bodyObj : JSON.stringify({ code: 0, data: {}, result: {}, success: true, items: [] }),
    };
  }
  return { ctx, state };
}

function runScenario(scriptName, type) {
  const file = path.join(SCRIPT_DIR, scriptName);
  if (!fs.existsSync(file)) return { skipped: true };
  const code = fs.readFileSync(file, "utf8");
  const { ctx, state } = makeContext(scriptName, type);
  const context = vm.createContext(ctx);
  let uncaught = null;
  try {
    vm.runInContext(code, context, { filename: scriptName, timeout: 3000 });
  } catch (e) {
    uncaught = { name: e && e.name, message: e && e.message };
  }
  return { state, uncaught };
}

const SUSPICIOUS = [
  /"\$prefs"|\$prefs is not defined/,
  /\$task is not defined|\$task\.fetch is not defined/,
  /\$notify is not defined/,
  /\$environment is not defined/,
  /bodyBytes/,
  /statusCode/,
  /\$done is not defined/,
  /__qxDone is not defined/,
  /Cannot read propert(y|ies) of undefined \(reading 'read'\)/,
];

(async () => {
let total = 0, bad = 0;
const summary = [];
for (const script of Object.keys(scenarios).sort()) {
  for (const type of scenarios[script]) {
    total++;
    const r = runScenario(script, type);
    await new Promise((res) => setTimeout(res, 60));
    if (r.skipped) { summary.push(`SKIP ${script} (missing)`); continue; }
    const errs = [];
    if (r.uncaught) errs.push(`uncaught ${r.uncaught.name}: ${r.uncaught.message}`);
    for (const e of r.state.errors) {
      if (SUSPICIOUS.some((re) => re.test(String(e)))) errs.push("async: " + e);
    }
    if (r.uncaught && SUSPICIOUS.some((re) => re.test(String(r.uncaught.message || "")))) {
      // already recorded
    }
    // 检查 $done 输出
    for (const d of r.state.dones) {
      if (d && typeof d === "object" && "bodyBytes" in d) errs.push("__qxDone 输出仍含 bodyBytes");
      if (d && typeof d === "object" && typeof d.status === "string") errs.push("__qxDone 输出仍为 QX status 字符串");
    }
    // 检查 __qxDone 是否被调用（脚本运行完成时）
    if (!r.state.dones.length) errs.push("未调用 $done（可能提前异常退出）");
    const flag = errs.length ? "FAIL" : "OK  ";
    if (errs.length) bad++;
    summary.push(`${flag} ${script.padEnd(26)} [${type}] done=${r.state.dones.length} notes=${r.state.notes.length} http=${r.state.httpCalls.length}${errs.length ? " :: " + errs.join(" | ") : ""}`);
  }
}
console.log(summary.join("\n"));
console.log(`\nTOTAL=${total} BAD=${bad}`);
process.exit(bad ? 1 : 0);
})();