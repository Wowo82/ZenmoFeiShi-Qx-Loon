/* =====================================================================
 * [Qx → Loon 转换版] 原文件：yt-auto-request.js（https://github.com/ZenmoFeiShi/Qx）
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
// YouTube request runtime: block ad breaks, negotiate keys, prefer maximum quality.
(() => {
  const CONFIG_KEY = "YouTubeConfig";
  const QUALITY_KEY = "YouTubeQuality";

  function qxRequestBytes() {
    const input = $request.bodyBytes;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (input instanceof Uint8Array) return input;
    if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    return null;
  }
  function qxBodyBytes(bytes) {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  function qxRequestResult(bytes) {
    return bytes && bytes.length ? { bodyBytes: qxBodyBytes(bytes) } : {};
  }

  // 1. Quantumult X request entrypoint. Binary request editing uses
  // $request.bodyBytes and writes an ArrayBuffer back through __qxDone().
  function main() {
    const path = $request.url.split("?")[0],
      platform = platformKey($request),
      requestBytes = qxRequestBytes();
    try {
      let result = {};
      if (path.endsWith("/player/ad_break")) result = {};
      else if (path.endsWith("/log_event")) result = prepareLogEvent($request.headers, platform);
      else if (path.endsWith("/initplayback") && requestBytes) result = preparePlayback(requestBytes, platform);
      else if (path.endsWith("/youtubei/v1/player") && readOptions().nativeDownload === true && requestBytes)
        result = qxRequestResult(prepareOfflineDownload(requestBytes));
      else if (path.endsWith("/videoplayback")) {
        const options = readOptions();
        if (options.autoHd !== false && requestBytes?.length)
          result = qxRequestResult(forceHighestQuality(requestBytes, $request.url));
      }
      __qxDone(result);
    } catch (error) {
      console.log("YouTube request: " + error);
      if (path.endsWith("/initplayback")) clearKeys(platform);
      __qxDone({});
    }
  }
  function prepareLogEvent(requestHeaders, platform) {
    const headers = { ...requestHeaders };
    if (!readConfig()[platform]?.clientKey)
      for (const name of Object.keys(headers)) if (name.toLowerCase() === "x-youtube-hot-hash-data") delete headers[name];
    return { headers };
  }
  function preparePlayback(body, platform) {
    const key = readConfig()[platform]?.encryptKey;
    const encrypted = body instanceof Uint8Array && bytesField(body, 3);
    const clientKey = encrypted && bytesField(encrypted, 5);
    if (key && clientKey && sameBytes(clientKey, decodeBase64(key))) return {};
    clearKeys(platform);
    // QX script-request-body can rewrite the request body, but cannot emit
    // Loon's synthetic response object. The matching response script handles
    // the cleared-key case and returns an empty protobuf response.
    return {};
  }

  function prepareOfflineDownload(body) {
    if (!(body instanceof Uint8Array) || !body.length) return;
    const fields = wireFields(body),
      offline = fields.filter((field) => field.no === 8),
      params = fields.filter((field) => field.no === 12),
      video = fields.filter((field) => field.no === 2);
    if (
      offline.length !== 1 ||
      offline[0].wire !== 0 ||
      offline[0].data.length !== 1 ||
      offline[0].data[0] !== 1 ||
      video.length !== 1 ||
      video[0].wire !== 2 ||
      video[0].data.length !== 11 ||
      !/^[A-Za-z0-9_-]{11}$/.test(String.fromCharCode.apply(null, video[0].data)) ||
      params.length > 1 ||
      (params.length === 1 && (params[0].wire !== 2 || params[0].data.length !== 0))
    )
      return;
    return concatBytes(
      fields.map((field) =>
        field === offline[0] ? concatBytes([varint(64), varint(0)]) : field.raw
      )
    );
  }

  // 2. Auto HD: edit only SABR quality preferences; preserve every other field.
  function setQuality(bytes, quality) {
    // A fresh manual selection plus sticky resolution prevents ABR downgrades.
    // Without a matching catalogue, retain the higher-quality preference.
    const values = new Map(
        quality
          ? [
              [13, 0],
              [14, 2],
              [16, quality.height],
              [21, quality.height],
              [26, 3],
              [30, 0]
            ]
          : [
              [16, 4320],
              [26, 1]
            ]
      ),
      seen = new Set(),
      chunks = [];
    for (const field of wireFields(bytes)) {
      if (field.wire === 0 && values.has(field.no)) {
        chunks.push(varint(field.no * 8), varint(values.get(field.no)));
        seen.add(field.no);
      } else chunks.push(field.raw);
    }
    for (const [no, value] of values) if (!seen.has(no)) chunks.push(varint(no * 8), varint(value));
    return concatBytes(chunks);
  }
  function selectQuality(fields, url) {
    try {
      const match = /[?&]id=([^&]+)/.exec(url);
      if (!match) return;
      const quality = readConfig(QUALITY_KEY)?.[decodeURIComponent(match[1])];
      if (
        !Number.isInteger(quality?.height) ||
        quality.height <= 0 ||
        quality.height > 0x7fffffff ||
        !Array.isArray(quality.itags)
      )
        return;
      const config = fields.find((field) => field.no === 5 && field.wire === 2);
      const signed = config && bytesField(config.data, 1);
      if (!signed) return;
      // Copy complete IDs from this request's allowed list; never invent an
      // itag, timestamp, tag or authorization, nor modify the signed config.
      const formats = wireFields(signed)
        .filter((field) => {
          if (field.no !== 6 || field.wire !== 2) return false;
          const itag = wireFields(field.data).find((field) => field.no === 1 && field.wire === 0);
          if (!itag) return false;
          let value = 0,
            scale = 1;
          for (const byte of itag.data) {
            value += (byte & 127) * scale;
            scale *= 128;
          }
          return quality.itags.includes(value);
        })
        .map((field) => field.data);
      return formats.length ? { height: quality.height, formats } : undefined;
    } catch {
      return undefined;
    }
  }
  function forceHighestQuality(bytes, url) {
    const fields = wireFields(bytes),
      quality = selectQuality(fields, url);
    const chunks = [];
    let found = false;
    for (const field of fields) {
      if (field.no === 1 && field.wire === 2) {
        const state = setQuality(field.data, quality);
        chunks.push(varint(10), varint(state.length), state);
        found = true;
      } else if (quality && field.no === 17 && field.wire === 2) {
        continue;
      } else chunks.push(field.raw);
    }
    if (!found) {
      const state = setQuality(new Uint8Array(), quality);
      chunks.push(varint(10), varint(state.length), state);
    }
    if (quality) for (const format of quality.formats) chunks.push(varint(17 * 8 + 2), varint(format.length), format);
    return concatBytes(chunks);
  }

  // 3. Configuration and persistent key state.
  function readOptions(defaults = {}) {
    return {
      ...defaults,
      autoHd: true,
      nativeDownload: true
    };
  }
  function parseArguments() {
    return {};
  }
  function coerceValues(values) {
    return values;
  }
  function platformKey(request) {
    return Object.entries(request.headers ?? {}).some(
      ([name, value]) => name.toLowerCase() === "user-agent" && /music/i.test(value)
    )
      ? "youtubeMusic"
      : "youtube";
  }
  function readConfig(key = CONFIG_KEY) {
    try {
      return JSON.parse($prefs.valueForKey(key) || "{}");
    } catch {
      return {};
    }
  }
  function writeConfig(config) {
    $prefs.setValueForKey(JSON.stringify(config), CONFIG_KEY);
  }
  function clearKeys(platform) {
    const config = readConfig();
    if (config[platform]) {
      delete config[platform];
      writeConfig(config);
    }
  }

  // 4. Byte helpers are local because Surge loads each script independently.
  function bytesField(bytes, number) {
    return wireFields(bytes).find((field) => field.no === number && field.wire === 2)?.data;
  }
  function concatBytes(chunks) {
    const result = new Uint8Array(chunks.reduce((n, b) => n + b.length, 0));
    let offset = 0;
    for (const bytes of chunks) {
      result.set(bytes, offset);
      offset += bytes.length;
    }
    return result;
  }
  function sameBytes(a, b) {
    return a === b || (a.length === b.length && a.every((value, i) => value === b[i]));
  }
  function varint(value) {
    const bytes = [];
    do {
      bytes.push(value % 128 | (value > 127 ? 128 : 0));
      value = Math.floor(value / 128);
    } while (value);
    return new Uint8Array(bytes);
  }
  function wireFields(bytes) {
    const fields = [];
    let offset = 0;
    function read() {
      let value = 0,
        scale = 1;
      for (let i = 0; i < 5; i++) {
        if (offset >= bytes.length) throw new Error("Truncated protobuf varint");
        const byte = bytes[offset++];
        value += (byte & 127) * scale;
        if (!(byte & 128)) {
          if (value > 0xffffffff) throw new Error("Protobuf length/tag overflow");
          return value;
        }
        scale *= 128;
      }
      throw new Error("Invalid protobuf varint");
    }
    while (offset < bytes.length) {
      const start = offset,
        tag = read(),
        no = Math.floor(tag / 8),
        wire = tag % 8;
      if (!no) throw new Error("Invalid protobuf field");
      let payloadStart = offset;
      if (wire === 2) {
        const length = read();
        payloadStart = offset;
        offset += length;
      } else if (wire === 1) offset += 8;
      else if (wire === 5) offset += 4;
      else if (wire === 0) {
        let count = 0,
          byte;
        do {
          if (offset >= bytes.length || count++ === 10) throw new Error("Invalid protobuf integer");
          byte = bytes[offset++];
          if (count === 10 && byte > 1) throw new Error("Protobuf integer overflow");
        } while (byte & 128);
      } else throw new Error("Unsupported protobuf wire type " + wire);
      if (offset > bytes.length) throw new Error("Truncated protobuf field");
      fields.push({
        no,
        wire,
        data: bytes.subarray(payloadStart, offset),
        raw: bytes.subarray(start, offset)
      });
    }
    return fields;
  }
  function decodeBase64(value) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let buffer = 0,
      bits = 0;
    const output = [];
    for (const character of value.replace(/-/g, "+").replace(/_/g, "/")) {
      if (/\s|=/.test(character)) continue;
      const index = alphabet.indexOf(character);
      if (index < 0) throw new Error("Invalid base64 key");
      buffer = (buffer << 6) | index;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        output.push((buffer >>> bits) & 255);
      }
    }
    return new Uint8Array(output);
  }

  main();
})();
