#!/usr/bin/env node
/** 对注入的 Loon 兼容层做 API 单元测试 */
const fs = require("fs");
const vm = require("vm");
const path = require("path");
const ROOT = process.argv[2] || path.join(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "Loon脚本", "yt-auto-header.js"), "utf8");
const start = src.indexOf(";var __loonShim=");
const end = src.indexOf("})();", start) + 5;
const shim = src.slice(start, end);

let store = {};
let lastNote = null;
let lastDone = "UNSET";
let lastHttp = null;
const respBodyU8 = new Uint8Array([1, 2, 3, 4, 5]);
const ctx = {
  console,
  Promise,
  Uint8Array, ArrayBuffer,
  $persistentStore: {
    read: (k) => store[k],
    write: (v, k) => { store[k] = v; return true; },
    remove: () => { store = {}; },
  },
  $notification: { post: (a, b, c, d) => { lastNote = [a, b, c, d]; } },
  $httpClient: {
    get: (p, cb) => { lastHttp = ["GET", p]; cb(null, { status: 204, headers: { "x-a": "1" } }, "BODY"); },
    post: (p, cb) => { lastHttp = ["POST", p]; cb(null, { status: 200, headers: {} }, '{"ok":1}'); },
  },
  $done: (o) => { lastDone = o; },
  $request: { url: "https://u.example.com/a?b=1", method: "GET", headers: { "X-Test": "1" }, body: "raw" },
  $response: { status: 403, headers: {}, body: respBodyU8 },
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(shim, ctx);

(async () => {
  const assert = (c, m) => { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  :", m); };

  // $prefs
  assert(ctx.$prefs.valueForKey("nope") === null, "$prefs 读取不存在的 key 返回 null");
  ctx.$prefs.setValueForKey("v1", "k1");
  assert(ctx.$prefs.valueForKey("k1") === "v1", "$prefs 写入/读取");
  ctx.$prefs.removeValueForKey("k1");
  assert(ctx.$prefs.valueForKey("k1") === null, "$prefs 删除");

  // $notify
  ctx.$notify("T", "S", "B", { "media-url": "https://img/x.png", "open-url": "https://open" });
  assert(lastNote && lastNote[0] === "T" && lastNote[3] && lastNote[3].mediaUrl === "https://img/x.png" && lastNote[3].openUrl === "https://open", "$notify 参数映射(media-url/open-url)");
  ctx.$notify("T2", "S2", "B2");
  assert(lastNote[0] === "T2" && lastNote[3] === undefined, "$notify 普通三参");

  // $task.fetch GET
  let r = await ctx.$task.fetch({ url: "https://x/1", method: "GET", headers: { A: "1" } });
  assert(r.statusCode === 204 && r.body === "BODY" && r.headers["x-a"] === "1", "$task.fetch GET → statusCode/body/headers");
  assert(lastHttp[1].headers.A === "1", "$task.fetch 透传 headers");

  // $task.fetch POST + opts.policy
  r = await ctx.$task.fetch({ url: "https://x/2", method: "POST", body: "abc", opts: { policy: "direct", "auto-cookie": false } });
  assert(r.statusCode === 200 && r.body === '{"ok":1}', "$task.fetch POST");
  assert(lastHttp[1].node === "DIRECT", "opts.policy=direct → node=DIRECT");
  assert(lastHttp[1]["auto-cookie"] === false, "opts.auto-cookie=false 透传");

  // bodyBytes + statusCode alias
  assert(ctx.$response.statusCode === 403, "$response.statusCode 别名");
  assert(ctx.$response.bodyBytes instanceof ArrayBuffer && ctx.$response.bodyBytes.byteLength === 5, "$response.bodyBytes 暴露 ArrayBuffer");
  assert(ctx.$request.sessionIndex === ctx.$response.sessionIndex && /^\d+$/.test(ctx.$request.sessionIndex), "$request/$response.sessionIndex 一致且为数字");

  // __qxDone: bodyBytes 输出
  ctx.__qxDone({ bodyBytes: ctx.$response.bodyBytes });
  assert(lastDone.body instanceof Uint8Array && lastDone.body.length === 5 && !("bodyBytes" in lastDone), "__qxDone 把 bodyBytes 转为 body(Uint8Array)");

  // __qxDone: QX echo status 字符串 → Loon response 对象
  ctx.__qxDone({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json" }, body: "{}" });
  assert(lastDone.response && lastDone.response.status === 200 && lastDone.response.body === "{}", "__qxDone 把 HTTP/1.1 200 OK 包装为 response 对象");

  // __qxDone: Loon 原生数值 status 原样保留
  ctx.__qxDone({ status: 200, headers: {}, body: "x" });
  assert(lastDone.status === 200 && !lastDone.response, "__qxDone 保留 Loon 原生返回");

  // __qxDone: 空参数在 HTTP 上下文 → {}
  ctx.__qxDone();
  assert(lastDone && typeof lastDone === "object", "__qxDone() 在 HTTP 上下文转为 {}");
  console.log("shim unit test finished");
})();