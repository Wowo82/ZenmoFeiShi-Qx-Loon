/* =====================================================================
 * [Qx → Loon 转换版] 原文件：xhey-ad-clean.js（https://github.com/ZenmoFeiShi/Qx）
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
var xhUrl = ($request && $request.url) || "";
var xhFinished = false;

function xhDone(body) {
  if (xhFinished) return;
  xhFinished = true;
  __qxDone(typeof body === "string" ? { body: body } : {});
}

function xhParse(text) {
  try {
    var o = JSON.parse(text);
    return o && typeof o === "object" && !Array.isArray(o) ? o : null;
  } catch (e) {
    return null;
  }
}

var XH_FORCE = {
  CloseAllAd: { type: "BOOLEAN", value: "true" }
};

function xhHasForced(item) {
  if (!item || !Array.isArray(item.variables)) return false;
  for (var i = 0; i < item.variables.length; i++) {
    var v = item.variables[i];
    if (v && Object.prototype.hasOwnProperty.call(XH_FORCE, v.name)) return true;
  }
  return false;
}

function xhSubject(results) {
  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    if (r && r.subject_id) return { id: String(r.subject_id), name: r.subject_name || "USER" };
  }
  var req = xhParse(($request && $request.body) || "");
  if (req) {
    var id = req.login_id || req.distinct_id || req.anonymous_id;
    if (id) return { id: String(id), name: "USER" };
  }
  return null;
}

function xhSensorsAB(text) {
  var o = xhParse(text);
  if (!o || o.status !== "SUCCESS") return null;
  var results = Array.isArray(o.results) ? o.results : [];
  var subject = xhSubject(results);
  var kept = [];
  for (var i = 0; i < results.length; i++) {
    if (!xhHasForced(results[i])) kept.push(results[i]);
  }
  var seq = 0;
  for (var name in XH_FORCE) {
    if (!Object.prototype.hasOwnProperty.call(XH_FORCE, name)) continue;
    seq++;
    var expId = String(990000 + seq);
    var item = {
      abtest_experiment_id: expId,
      abtest_experiment_group_id: "1",
      is_control_group: false,
      is_white_list: true,
      experiment_type: "CODE",
      variables: [{ name: name, type: XH_FORCE[name].type, value: XH_FORCE[name].value }],
      abtest_experiment_result_id: expId + "0101",
      abtest_experiment_version: "1",
      cacheable: true
    };
    if (subject) {
      item.subject_id = subject.id;
      item.subject_name = subject.name;
    }
    kept.push(item);
  }
  o.results = kept;
  if (Array.isArray(o.out_list)) {
    o.out_list = o.out_list.filter(function (x) { return !xhHasForced(x); });
  }
  if (Array.isArray(o.fuzzy_experiments)) {
    o.fuzzy_experiments = o.fuzzy_experiments.filter(function (n) {
      return !Object.prototype.hasOwnProperty.call(XH_FORCE, n);
    });
  }
  return JSON.stringify(o);
}

function xhJtConfig(text) {
  var o = xhParse(text);
  if (!o) return null;
  o.enableAppStoreOpt = 0;
  o.adWindowEnable = 0;
  o.splashShowType = 0;
  o.interstitialShowType = 0;
  o.rewardShowType = 0;
  return JSON.stringify(o);
}

try {
  var xhBody = ($response && $response.body) || "";
  var xhOut = null;
  if (xhBody) {
    if (/\/api\/v2\/abtest\/online\/results/.test(xhUrl)) {
      xhOut = xhSensorsAB(xhBody);
    } else if (/\/iOSConfig\.txt/.test(xhUrl)) {
      xhOut = xhJtConfig(xhBody);
    }
  }
  xhDone(xhOut);
} catch (e) {
  xhDone(null);
}
