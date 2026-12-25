/* =====================================================================
 * [Qx → Loon 转换版] 原文件：LKXDYF.js（https://github.com/ZenmoFeiShi/Qx）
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
(function () {
//2025/07/26  22:55
/*
@Name：老百姓大药房小程序
@Author：怎么肥事
[rewrite_local]
^https:\/\/mall\.lbxcn\.com\/mall\/scc-point-member\/crm-api\/bonus\/sign-in url script-request-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/LKXDYF.js

[task_local]
1 0 * * * https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/LKXDYF.js, tag=老百姓大药房签到, enabled=true

[MITM]
hostname = mall.lbxcn.com

*/

const key = "lbx_signin_data";
const signUrl = "https://mall.lbxcn.com/mall/scc-point-member/crm-api/bonus/sign-in";

if ($request) {
  const saved = {
    url: $request.url,
    method: $request.method,
    headers: $request.headers,
    body: $request.body || ""
  };

  $prefs.setValueForKey(JSON.stringify(saved), key);
  $notify("老百姓大药房", "参数获取成功", "");
  __qxDone({});
} else {
  const saved = $prefs.valueForKey(key);
  if (!saved) {
    $notify("老百姓大药房", "❌ 参数未获取", "请先手动打开App签到触发请求");
    __qxDone();
    return;
  }

  const info = JSON.parse(saved);
  const request = {
    url: signUrl,
    method: "POST",
    headers: info.headers,
    body: info.body
  };

  $task.fetch(request).then(response => {
    try {
      const obj = JSON.parse(response.body);
      if (obj.code === 0) {
        const days = obj.data?.consecutiveDay ?? "未知";
        const bonus = obj.data?.bonus ?? "未知";
        $notify("老百姓大药房签到成功", "", `已签到${days}天，获得积分：${bonus}`);
      } else if (obj.message) {
        $notify("老百姓大药房签到失败", "", obj.message);
      } else {
        $notify("老百姓大药房签到返回异常", "", response.body);
      }
    } catch (e) {
      console.log("解析失败: " + e);
      $notify("老百姓大药房签到异常", "", response.body);
    }
    __qxDone();
  }, err => {
    console.log("请求异常: " + JSON.stringify(err));
    $notify("老百姓大药房签到失败", "网络异常", JSON.stringify(err));
    __qxDone();
  });
}
})();
