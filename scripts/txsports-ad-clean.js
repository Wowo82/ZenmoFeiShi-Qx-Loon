/* =====================================================================
 * [Qx → Loon 转换版] 原文件：txsports-ad-clean.js（https://github.com/ZenmoFeiShi/Qx）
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
  function tsqxVarint(b, p) {
    var n = 0, m = 1, i, x;
    for (i = 0; i < 5 && p < b.length; i++) {
      x = b[p++];
      n += (x & 127) * m;
      if (!(x & 128)) {
        if (n > 4294967295) throw new Error("varint");
        return { n: n, p: p };
      }
      m *= 128;
    }
    throw new Error("varint");
  }
  function tsqxFields(b) {
    var out = [], p = 0, t, n, w, s, a, z, i;
    while (p < b.length) {
      if (out.length >= 10000) throw new Error("fields");
      s = p; t = tsqxVarint(b, p); p = t.p;
      n = Math.floor(t.n / 8); w = t.n % 8;
      if (!n) throw new Error("tag");
      if (w === 2) {
        t = tsqxVarint(b, p); a = t.p; z = a + t.n; p = z;
      } else if (w === 0) {
        a = p;
        for (i = 0; i < 10; i++) {
          if (p >= b.length) throw new Error("bounds");
          if (!(b[p++] & 128)) break;
        }
        if (i === 10) throw new Error("varint64");
        z = p;
      } else if (w === 1 || w === 5) {
        a = p; z = p + (w === 1 ? 8 : 4); p = z;
      } else {
        throw new Error("wire");
      }
      if (p > b.length) throw new Error("bounds");
      out.push({ n: n, w: w, s: s, e: p, a: a, z: z });
    }
    return out;
  }
  function tsqxText(b) {
    var s = "", i;
    for (i = 0; i < b.length; i++) {
      if (b[i] > 127) return null;
      s += String.fromCharCode(b[i]);
    }
    return s;
  }
  function tsqxEncode(s) {
    var b = new Uint8Array(s.length), i;
    for (i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function tsqxJoin(parts) {
    var n = 0, i, p = 0, b;
    for (i = 0; i < parts.length; i++) n += parts[i].length;
    if (n > 2097152) throw new Error("size");
    b = new Uint8Array(n);
    for (i = 0; i < parts.length; i++) {
      b.set(parts[i], p); p += parts[i].length;
    }
    return b;
  }
  function tsqxUnsigned(n) {
    var a = [];
    while (n >= 128) {
      a.push((n % 128) + 128); n = Math.floor(n / 128);
    }
    a.push(n);
    return new Uint8Array(a);
  }
  function tsqxPack(n, b) {
    return tsqxJoin([tsqxUnsigned(n * 8 + 2), tsqxUnsigned(b.length), b]);
  }
  function tsqxString(n, s) {
    return tsqxPack(n, tsqxEncode(s));
  }
  function tsqxKey(b, fs) {
    var key = null, i, f;
    for (i = 0; i < fs.length; i++) {
      f = fs[i];
      if (f.n === 1 && f.w === 2) {
        if (key !== null) throw new Error("duplicate-key");
        key = tsqxText(b.subarray(f.a, f.z));
      }
    }
    return key;
  }
  function tsqxValue(b, key, wanted) {
    var fs = tsqxFields(b), chunks = [], count = 0, changed = false, i, f, v;
    for (i = 0; i < fs.length; i++) {
      f = fs[i];
      if (f.n === 4 && f.w === 2 && tsqxText(b.subarray(f.a, f.z)) !== key) {
        throw new Error("name");
      }
      if (f.n === 1 && f.w === 2) {
        count++;
        v = tsqxText(b.subarray(f.a, f.z));
        if (v !== wanted) {
          chunks.push(tsqxString(1, wanted)); changed = true;
          continue;
        }
      }
      chunks.push(b.subarray(f.s, f.e));
    }
    if (!count) throw new Error("value");
    return changed ? tsqxJoin(chunks) : b;
  }
  function tsqxEntry(b, fs, key, wanted) {
    var chunks = [], count = 0, changed = false, i, f, old, next;
    for (i = 0; i < fs.length; i++) {
      f = fs[i];
      if (f.n === 2 && f.w === 2) {
        count++;
        old = b.subarray(f.a, f.z); next = tsqxValue(old, key, wanted);
        if (next !== old) {
          chunks.push(tsqxPack(2, next)); changed = true;
          continue;
        }
      }
      chunks.push(b.subarray(f.s, f.e));
    }
    if (count !== 1) throw new Error("entry");
    return changed ? tsqxJoin(chunks) : b;
  }
  function tsqxNewEntry(key, value) {
    return tsqxPack(3, tsqxJoin([
      tsqxString(1, key),
      tsqxPack(2, tsqxJoin([tsqxString(1, value), tsqxString(4, key)]))
    ]));
  }
  function tsqxHeaderUserAgent() {
    var hs = $request.headers || {}, h;
    for (h in hs) if (h.toLowerCase() === "user-agent") return String(hs[h]);
    return "";
  }
  function tsqxXmlRun(url) {
    var raw, ua, out;
    if (!/^https?:\/\/k\.ssp\.qq\.com\/getsdkconfig(?:\?|$)/.test(url)) return {};
    ua = tsqxHeaderUserAgent();
    if (!/^QQSportsV3\//i.test(ua)) return {};
    raw = $response.body;
    if (typeof raw !== "string" || !raw) return {};
    out = raw.replace(/(<key>adOn<\/key>\s*<string>)YES(<\/string>)/g, "$1NO$2");
    out = out.replace(/(<key>gdtAdOn<\/key>\s*<string>)YES(<\/string>)/g, "$1NO$2");
    return out !== raw ? { body: out } : {};
  }
  function tsqxClearAdInfos(a) {
    var i, x, changed = false;
    if (!Array.isArray(a)) return false;
    for (i = 0; i < a.length; i++) {
      x = a[i];
      if (x && typeof x === "object" && Array.isArray(x.adInfos) && x.adInfos.length) {
        x.adInfos = [];
        changed = true;
      }
    }
    return changed;
  }
  function tsqxDropMyModules(a) {
    var drop = { "804": true, "810": true, "816": true, "817": true }, keep = [], i, x, t;
    if (!Array.isArray(a)) return false;
    for (i = 0; i < a.length; i++) {
      x = a[i]; t = x && Number(x.moduleType);
      if (drop[String(t)]) continue;
      keep.push(x);
    }
    if (keep.length === a.length) return false;
    a.length = 0;
    for (i = 0; i < keep.length; i++) a.push(keep[i]);
    return true;
  }
  function tsqxDropHotRaceRail(a) {
    var keep = [], i, x, t, hit = false;
    if (!Array.isArray(a)) return false;
    for (i = 0; i < a.length; i++) {
      x = a[i]; t = x && typeof x === "object" ? Number(x.type) : NaN;
      if (t === 1120) { hit = true; continue; }
      keep.push(x);
    }
    if (!hit) return false;
    a.length = 0;
    for (i = 0; i < keep.length; i++) a.push(keep[i]);
    return true;
  }
  function tsqxSspTargetRequest() {
    var raw = $request.body, req, a, i, slot, hit = false;
    if (typeof raw !== "string" || !raw) return false;
    try { req = JSON.parse(raw); } catch (e) { return false; }
    a = req && req.adReqData;
    if (!a || a.adtype !== 7 || a.chid !== 5 || String(a.launch) !== "0" || !Array.isArray(a.slot)) return false;
    for (i = 0; i < a.slot.length; i++) {
      slot = a.slot[i];
      if (slot && String(slot.loid) === "71,73") hit = true;
    }
    return hit;
  }
  function tsqxJsonRun(url) {
    var raw = $response.body, o, d, inner, changed = false, i;
    if (typeof raw !== "string" || !raw) return {};
    try { o = JSON.parse(raw); } catch (e) { return {}; }
    if (/^https?:\/\/app\.sports\.qq\.com\/init\/config(?:\?|$)/.test(url)) {
      d = o && o.data;
      if (!d || typeof d !== "object" || !d.middleIcon || typeof d.middleIcon !== "object") return {};
      if (String(d.middleIcon.isAble) === "0") return {};
      d.middleIcon.isAble = "0";
      return { body: JSON.stringify(o) };
    }
    if (/^https?:\/\/app\.sports\.qq\.com\/user\/homePageV2(?:\?|$)/.test(url)) {
      d = o && o.data;
      if (!d || typeof d !== "object" || !tsqxDropMyModules(d.moduleList)) return {};
      return { body: JSON.stringify(o) };
    }
    if (/^https?:\/\/app\.sports\.qq\.com\/m\/match\/liveSum(?:\?|$)/.test(url)) {
      d = o && o.data;
      if (!d || typeof d !== "object") return {};
      if (Number(d.sum) === 0 && d.mids && typeof d.mids === "object" && Object.keys(d.mids).length === 0) return {};
      d.sum = 0;
      d.mids = {};
      return { body: JSON.stringify(o) };
    }
    if (/^https?:\/\/app\.sports\.qq\.com\/match\/multiUpdate(?:\?|$)/.test(url)) {
      d = o && o.data;
      if (!d || typeof d !== "object" || Array.isArray(d)) return {};
      for (i in d) {
        if (d[i] && typeof d[i] === "object" && d[i].matchInfo) {
          o.data = {};
          return { body: JSON.stringify(o) };
        }
      }
      return {};
    }
    if (/^https?:\/\/app\.sports\.qq\.com\/feeds\/(?:home|list)(?:\?|$)/.test(url)) {
      d = o && o.data;
      if (!d || typeof d !== "object") return {};
      if (Array.isArray(d.topItem) && tsqxDropHotRaceRail(d.topItem)) changed = true;
      if (/^https?:\/\/app\.sports\.qq\.com\/feeds\/home(?:\?|$)/.test(url) && Array.isArray(d.hotWords) && d.hotWords.length) {
        d.hotWords = [];
        changed = true;
      }
      if (/^https?:\/\/app\.sports\.qq\.com\/feeds\/home(?:\?|$)/.test(url) && Object.prototype.hasOwnProperty.call(d, "coinIcon")) {
        delete d.coinIcon;
        changed = true;
      }
      if (typeof d.adList === "string" && d.adList !== "") {
        d.adList = "";
        changed = true;
      }
      if (tsqxClearAdInfos(d.list)) changed = true;
      if (tsqxClearAdInfos(d.topItem)) changed = true;
      return changed ? { body: JSON.stringify(o) } : {};
    }
    if (/^https?:\/\/sports\.ssp\.qq\.com\/app(?:\?|$)/.test(url)) {
      if (!tsqxSspTargetRequest() || !o || typeof o.adList !== "string" || !o.adList) return {};
      try { inner = JSON.parse(o.adList); } catch (e2) { return {}; }
      if (!inner || !Array.isArray(inner.index) || !inner.index.length || !Array.isArray(inner.order) || !inner.order.length) return {};
      for (i = 0; i < inner.index.length; i++) {
        if (!inner.index[i] || Number(inner.index[i].channel_id) !== 7247) return {};
      }
      inner.order = [];
      o.adList = JSON.stringify(inner);
      return { body: JSON.stringify(o) };
    }
    return {};
  }
  function tsqxRun() {
    if (typeof $request === "undefined" || typeof $response === "undefined") return {};
    var tsqxUrl = $request.url || "";
    if (/^https?:\/\/k\.ssp\.qq\.com\/getsdkconfig(?:\?|$)/.test(tsqxUrl)) return tsqxXmlRun(tsqxUrl);
    if (/^https?:\/\/app\.sports\.qq\.com\/(?:init\/config|user\/homePageV2|m\/match\/liveSum|match\/multiUpdate|feeds\/(?:home|list))(?:\?|$)|^https?:\/\/sports\.ssp\.qq\.com\/app(?:\?|$)/.test(tsqxUrl)) return tsqxJsonRun(tsqxUrl);
    if (!/^https?:\/\/config\.ab\.qq\.com\/tab\/GetTabRemoteConfig(?:\?|$)/.test(tsqxUrl)) return {};
    var hs = $request.headers || {}, ua = "", h, raw, b;
    for (h in hs) if (h.toLowerCase() === "user-agent") ua = String(hs[h]);
    if (!/^QQSportsV3\//i.test(ua)) return {};
    if ($response.statusCode && $response.statusCode !== 200) return {};
    raw = $response.bodyBytes;
    if (!raw) return {};
    if (Object.prototype.toString.call(raw) === "[object ArrayBuffer]") {
      b = new Uint8Array(raw);
    } else if (ArrayBuffer.isView(raw)) {
      b = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    } else {
      return {};
    }
    if (!b.length || b.length > 2097152) return {};
    var values = { iqad_splash_forbid_splash: "1", teenager_guide_show_interval: "36500" };
    var fs = tsqxFields(b), code = null, maps = 0, i, f, sub, ef, key, next;
    var seen = {}, chunks = [], changed = false;
    for (i = 0; i < fs.length; i++) {
      f = fs[i];
      if (f.n === 1 && f.w === 0) code = tsqxVarint(b, f.a).n;
      if (f.n === 3 && f.w === 2) maps++;
    }
    if (code !== 100 || !maps) return {};
    for (i = 0; i < fs.length; i++) {
      f = fs[i];
      if (f.n === 3 && f.w === 2) {
        sub = b.subarray(f.a, f.z); ef = tsqxFields(sub); key = tsqxKey(sub, ef);
        if (Object.prototype.hasOwnProperty.call(values, key)) {
          seen[key] = true; next = tsqxEntry(sub, ef, key, values[key]);
          if (next !== sub) {
            chunks.push(tsqxPack(3, next)); changed = true;
            continue;
          }
        }
      }
      chunks.push(b.subarray(f.s, f.e));
    }
    for (key in values) {
      if (!seen[key]) {
        chunks.push(tsqxNewEntry(key, values[key])); changed = true;
      }
    }
    return changed ? { bodyBytes: tsqxJoin(chunks).buffer } : {};
  }
  var tsqxOutput = {};
  try { tsqxOutput = tsqxRun(); } catch (tsqxError) {}
  __qxDone(tsqxOutput);
})();
