/* =====================================================================
 * [Qx → Loon 转换版] 原文件：Pinduoduo.js（https://github.com/ZenmoFeiShi/Qx）
 * 已注入 Loon 兼容层，用于在 Loon 中模拟 Quantumult X 的脚本 API：
 *   $prefs / $task.fetch / $notify / $environment
 *   $response.bodyBytes / $response.statusCode / $request.sessionIndex
 *   __qxDone（把 QX 风格的 $done 结果转换为 Loon 写法）
 * 转换日期：2026-12-25
 * ===================================================================== */
;var __loonShim=(function () {
  var G = typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this);
  var hasLoon = (typeof $httpClient !== "undefined" && typeof $persistentStore !== "undefined" && typeof $notification !== "undefined");
  function qxStr(v) { return v === undefined || v === null ? "" : String(v); }
  if (hasLoon) {
    if (typeof G.$environment === "undefined") {
      try { G.$environment = { app: "Loon", version: "", language: "zh-CN", android: false, variables: {} }; } catch (e) {}
    }
    if (typeof G.$prefs === "undefined") {
      G.$prefs = {
        valueForKey: function (key) {
          try { var v = $persistentStore.read(qxStr(key)); return (v === undefined || v === null) ? null : String(v); } catch (e) { return null; }
        },
        setValueForKey: function (value, key) {
          try {
            if (value === undefined || value === null) return !!$persistentStore.write(undefined, qxStr(key));
            return !!$persistentStore.write(String(value), qxStr(key));
          } catch (e) { return false; }
        },
        removeValueForKey: function (key) { try { $persistentStore.write(undefined, qxStr(key)); return true; } catch (e) { return false; } },
        removeAllValues: function () { try { if ($persistentStore.remove) $persistentStore.remove(); return true; } catch (e) { return false; } }
      };
    }
    if (typeof G.$notify === "undefined") {
      G.$notify = function (title, subtitle, body, opts) {
        var attach;
        if (opts) {
          if (typeof opts === "string") attach = opts;
          else if (typeof opts === "object") {
            var openUrl = opts["open-url"] || opts.openUrl || opts.url;
            var mediaUrl = opts["media-url"] || opts.mediaUrl;
            if (openUrl || mediaUrl) { attach = {}; if (openUrl) attach.openUrl = openUrl; if (mediaUrl) attach.mediaUrl = mediaUrl; }
          }
        }
        try {
          if (attach !== undefined) $notification.post(qxStr(title), qxStr(subtitle), qxStr(body), attach);
          else $notification.post(qxStr(title), qxStr(subtitle), qxStr(body));
        } catch (e) {}
      };
    }
    if (typeof G.$task === "undefined") {
      G.$task = {
        fetch: function (options) {
          if (typeof options === "string") options = { url: options };
          options = options || {};
          return new Promise(function (resolve, reject) {
            var method = qxStr(options.method || "GET").toUpperCase();
            var params = {
              url: options.url,
              headers: options.headers || {},
              timeout: (typeof options.timeout === "number" && options.timeout > 0) ? options.timeout : 20000
            };
            if (options.body !== undefined && options.body !== null) params.body = options.body;
            var extra = options.opts && typeof options.opts === "object" ? options.opts : {};
            if (extra.policy) params.node = (String(extra.policy).toLowerCase() === "direct") ? "DIRECT" : String(extra.policy);
            if (extra["auto-cookie"] === false) params["auto-cookie"] = false;
            if (extra.redirection === false) params["auto-redirect"] = false;
            if (extra["auto-redirect"] === false) params["auto-redirect"] = false;
            var client = $httpClient;
            var fn = client[method.toLowerCase()] || client.get;
            if (!fn) { reject({ error: "httpClient unavailable" }); return; }
            fn.call(client, params, function (err, resp, data) {
              if (err) { reject({ error: qxStr(err && err.error ? err.error : err) }); return; }
              var status = resp ? Number(resp.status !== undefined ? resp.status : (resp.statusCode !== undefined ? resp.statusCode : 0)) : 0;
              resolve({ statusCode: status, status: status, headers: (resp && resp.headers) || {}, body: data, policy: params.node });
            });
          });
        },
        done: function (obj) { try { $done(obj); } catch (e) {} }
      };
    }
    function attachBodyBytes(obj) {
      if (!obj || typeof obj !== "object") return;
      var body = obj.body;
      if (!body || typeof body !== "object") return;
      var u8 = null;
      try {
        if (typeof Uint8Array !== "undefined" && body instanceof Uint8Array) u8 = body;
        else if (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) u8 = new Uint8Array(body);
        else if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(body)) u8 = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
      } catch (e) {}
      if (!u8) return;
      var ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
      try { Object.defineProperty(obj, "bodyBytes", { value: ab, configurable: true, enumerable: false, writable: true }); }
      catch (e) { try { obj.bodyBytes = ab; } catch (e2) {} }
    }
    function hashText(s) {
      var h = 5381;
      for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
      return String(h);
    }
    // Loon 在 cron 场景不提供 $request / $response，这里补成 undefined，
    // 避免脚本里 `if ($request)` 这类写法报 ReferenceError（QX 中二者始终存在）
    try {
      if (typeof $request === "undefined") G.$request = undefined;
      if (typeof $response === "undefined") G.$response = undefined;
    } catch (e) {}
    try {
      var reqUrl = (typeof $request !== "undefined" && $request && $request.url) ? String($request.url) : "";
      if (typeof $response !== "undefined" && $response) {
        if (typeof $response.statusCode === "undefined" && typeof $response.status !== "undefined") {
          try { $response.statusCode = $response.status; } catch (e) {}
        }
        attachBodyBytes($response);
        if (reqUrl && typeof $response.sessionIndex === "undefined") { try { $response.sessionIndex = hashText(reqUrl); } catch (e) {} }
      }
      if (typeof $request !== "undefined" && $request) {
        attachBodyBytes($request);
        if (reqUrl && typeof $request.sessionIndex === "undefined") { try { $request.sessionIndex = hashText(reqUrl); } catch (e) {} }
      }
    } catch (e) {}
    G.__qxDone = function (result) {
      var out = result;
      try {
        if (out && typeof out === "object") {
          if (out.bodyBytes !== undefined && out.body === undefined) {
            var bb = out.bodyBytes, u8 = null;
            if (typeof ArrayBuffer !== "undefined" && bb instanceof ArrayBuffer) u8 = new Uint8Array(bb);
            else if (typeof Uint8Array !== "undefined" && bb instanceof Uint8Array) u8 = bb;
            else if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView(bb)) u8 = new Uint8Array(bb.buffer, bb.byteOffset, bb.byteLength);
            out.body = u8 || bb;
            try { delete out.bodyBytes; } catch (e) { out.bodyBytes = undefined; }
          }
          if (typeof out.status === "string" && /^HTTP\//i.test(out.status)) {
            var m = /^HTTP\/[0-9.]+\s+(\d+)/i.exec(out.status);
            out = { response: { status: m ? parseInt(m[1], 10) : 200, headers: out.headers || {}, body: out.body === undefined ? "" : out.body } };
          }
        }
        if (out === undefined && (typeof $request !== "undefined" || typeof $response !== "undefined")) out = {};
      } catch (e) {}
      return $done(out);
    };
  } else {
    if (typeof G.__qxDone === "undefined") G.__qxDone = function (result) { return typeof $done === "function" ? $done(result) : undefined; };
  }
  return true;
})();
const url = $request.url;
let body = $response.body;

const keepTabs = ["index.html", "chat_list.html", "personal.html"];

function scanFields(s, depthWant, keys) {
  const found = {};
  let depth = 0, i = 0, n = s.length, lastKey = null, keyDepth = -1;
  while (i < n) {
    const c = s[i];
    if (c === '"') {
      let j = i + 1;
      while (j < n && s[j] !== '"') j += s[j] === "\\" ? 2 : 1;
      const str = s.slice(i + 1, j);
      let k = j + 1;
      while (k < n && /\s/.test(s[k])) k++;
      if (s[k] === ":" && depth === depthWant && keys.includes(str)) {
        lastKey = str;
        keyDepth = depth;
        k++;
        while (k < n && /\s/.test(s[k])) k++;
        found[str] = { start: k };
        i = k;
        continue;
      }
      i = j + 1;
      continue;
    }
    if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (lastKey && depth === keyDepth && found[lastKey].end === undefined) {
        found[lastKey].end = i + 1;
        lastKey = null;
      }
    } else if (lastKey && depth === keyDepth && c === ",") {
      if (found[lastKey].end === undefined) found[lastKey].end = i;
      lastKey = null;
    }
    i++;
  }
  return found;
}

function splice(s, found, fn) {
  const items = Object.keys(found).map(k => ({ k, ...found[k] })).filter(x => x.end > x.start).sort((a, b) => b.start - a.start);
  let changed = false;
  for (const it of items) {
    const raw = s.slice(it.start, it.end);
    const rep = fn(it.k, raw);
    if (rep !== null && rep !== raw) {
      s = s.slice(0, it.start) + rep + s.slice(it.end);
      changed = true;
    }
  }
  return changed ? s : null;
}

function pageOf(link) {
  return String(link || "").split("?")[0].split("#")[0];
}

try {
  let out = null;
  if (/\/api\/alexa\/homepage\/hub/.test(url)) {
    const f = scanFields(body, 2, ["bottom_tabs", "buffer_bottom_tabs"]);
    out = splice(body, f, (k, raw) => {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return null;
      const kept = arr.filter(t => t && keepTabs.includes(pageOf(t.link)));
      if (!kept.length || kept.length === arr.length) return null;
      return JSON.stringify(kept);
    });
  } else if (/\/hungary\/(window\/)?global\//.test(url)) {
    const f = scanFields(body, 1, ["list"]);
    out = splice(body, f, (k, raw) => {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) && arr.length ? "[]" : null;
    });
  } else if (/\/api\/growth\/nagato\/app\/index\/gather/.test(url)) {
    const f = scanFields(body, 1, ["newer_index_banner", "push_banner"]);
    out = splice(body, f, (k, raw) => {
      const o = JSON.parse(raw);
      return o && typeof o === "object" && o.valid_data !== false ? '{"valid_data":false}' : null;
    });
  }
  if (out !== null) body = out;
} catch (e) {}

__qxDone({ body });
