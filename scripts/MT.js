/* =====================================================================
 * [Qx → Loon 转换版] 原文件：MT.js（https://github.com/ZenmoFeiShi/Qx）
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
const mtqxUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
const mtqxHideTabs = ["video", "xiaotuan"];
const mtqxKeepTabs = ["homepage", "mine"];
const mtqxFeedScenes = ["gwc_feed1_2265", "personalcenter_2154"];
const mtqxMineHide = ["mine_cross_recommend"];
const mtqxSearchHide = ["EntranceHotwordsV2Hotwords", "EntranceHotwordsV2ContentCard"];

function mtqxIsObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function mtqxTab(obj) {
  const res = obj && obj.data && obj.data.resource;
  if (!mtqxIsObj(res) || !Array.isArray(res.tabArea)) return false;
  const names = res.tabArea.map(t => (mtqxIsObj(t) ? t.tabName : ""));
  if (!mtqxKeepTabs.every(n => names.indexOf(n) >= 0)) return false;
  const kept = res.tabArea.filter(t => !(mtqxIsObj(t) && mtqxHideTabs.indexOf(t.tabName) >= 0));
  if (kept.length === res.tabArea.length) return false;
  res.tabArea = kept;
  return true;
}

function mtqxFeed(obj) {
  const m = mtqxUrl.match(/\/lycoris\/scene\/([A-Za-z0-9_]+)/);
  if (!m || mtqxFeedScenes.indexOf(m[1]) < 0) return false;
  if (!mtqxIsObj(obj) || !Array.isArray(obj.data)) return false;
  obj.data = [];
  obj.bottom = true;
  if (!mtqxIsObj(obj.ext)) obj.ext = {};
  obj.ext.forbidByExp = true;
  return true;
}

function mtqxMine(obj) {
  if (!mtqxIsObj(obj) || !Array.isArray(obj.children)) return false;
  const kept = obj.children.filter(c => !(mtqxIsObj(c) && mtqxMineHide.indexOf(c.name) >= 0));
  if (kept.length === obj.children.length) return false;
  obj.children = kept;
  return true;
}

function mtqxDefaultWord(obj) {
  const res = obj && obj.searchIntroduceResponse;
  if (!mtqxIsObj(res)) return false;
  let changed = false;
  const dw = res.defaultWordRes;
  if (mtqxIsObj(dw) && Array.isArray(dw.defaultWordItems) && dw.defaultWordItems.length) {
    dw.defaultWordItems = [];
    changed = true;
  }
  if (Array.isArray(res.HotWordInfos) && res.HotWordInfos.length) {
    res.HotWordInfos = [];
    changed = true;
  }
  return changed;
}

function mtqxHotRecommend(obj) {
  const d = obj && obj.data;
  if (!mtqxIsObj(d) || !Array.isArray(d.segmentsV2)) return false;
  let changed = false;
  const kept = [];
  d.segmentsV2.forEach(s => {
    if (!mtqxIsObj(s) || !Array.isArray(s.hotwordSegments)) {
      kept.push(s);
      return;
    }
    const hs = s.hotwordSegments.filter(h => !(mtqxIsObj(h) && mtqxSearchHide.indexOf(h.pageName) >= 0));
    if (hs.length === s.hotwordSegments.length) {
      kept.push(s);
      return;
    }
    changed = true;
    if (hs.length) {
      s.hotwordSegments = hs;
      kept.push(s);
    }
  });
  if (changed) d.segmentsV2 = kept;
  const b = d.aiSearchBubble;
  if (mtqxIsObj(b) && Array.isArray(b.bubbleTexts) && b.bubbleTexts.length) {
    b.bubbleTexts = [];
    changed = true;
  }
  return changed;
}

function mtqxAiSkill(obj) {
  if (!mtqxIsObj(obj) || typeof obj.data !== "string") return false;
  const d = JSON.parse(obj.data);
  if (!mtqxIsObj(d) || !mtqxIsObj(d.skills) || !Object.keys(d.skills).length) return false;
  d.skills = {};
  obj.data = JSON.stringify(d);
  return true;
}

function mtqxClearArea(root, key) {
  const holders = [root, root && root.data];
  let changed = false;
  holders.forEach(h => {
    if (!mtqxIsObj(h)) return;
    [h.resourcesMap, h.resource].forEach(r => {
      if (mtqxIsObj(r) && Array.isArray(r[key]) && r[key].length) {
        r[key] = [];
        changed = true;
      }
    });
  });
  return changed;
}

(function () {
  const body = typeof $response !== "undefined" && $response ? $response.body : "";
  if (typeof body !== "string" || !body) {
    __qxDone({});
    return;
  }
  let obj;
  try {
    obj = JSON.parse(body);
  } catch (e) {
    __qxDone({});
    return;
  }
  let changed = false;
  try {
    if (/\/aggroup\/indexTab/.test(mtqxUrl)) changed = mtqxTab(obj);
    else if (/\/lycoris\/scene\//.test(mtqxUrl)) changed = mtqxFeed(obj);
    else if (/\/usercenter\/display/.test(mtqxUrl)) changed = mtqxMine(obj);
    else if (/\/searchpage\/defaultword/.test(mtqxUrl)) changed = mtqxDefaultWord(obj);
    else if (/\/searchpage\/hotword\/city\/divide\/hotrecommend\//.test(mtqxUrl)) changed = mtqxHotRecommend(obj);
    else if (/\/assistant\/getAppClientHornConfig/.test(mtqxUrl)) changed = mtqxAiSkill(obj);
    else if (/\/mop\/entry\/shoppingCartEntry/.test(mtqxUrl)) changed = mtqxClearArea(obj, "topBannerArea");
    else if (/\/entryModule\/startupPicture/.test(mtqxUrl)) changed = mtqxClearArea(obj, "startupPicArea");
  } catch (e) {
    changed = false;
  }
  if (changed) __qxDone({ body: JSON.stringify(obj) });
  else __qxDone({});
})();
