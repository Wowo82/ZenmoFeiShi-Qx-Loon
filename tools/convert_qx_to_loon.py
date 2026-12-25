#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Quantumult X（ZenmoFeiShi/Qx 仓库）→ Loon 转换脚本。

- 把每个 .snippet（rewrite_local / task_local / mitm）转换为 Loon .plugin
- 把引用到的 .js 脚本注入 QX → Loon 兼容层
- 处理二进制 body、script-echo-response、jsonjq、host 规则等差异
"""
import os
import re
import sys
import json
import shutil
import datetime
from collections import defaultdict

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/Qx_repo"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/home/user/Doubao/chats/38461900456174082/build/ZenmoFeiShi-Qx-Loon"
CONVERT_DATE = "2026-12-25"

# 需要以二进制方式读取响应 body 的脚本
BINARY_RESPONSE_SCRIPTS = {"bili_view_ad.js", "txsports-ad-clean.js", "Txvideoad.js", "yt-auto-response.js"}
# 需要以二进制方式读取请求 body 的脚本（仅这些脚本的部分规则）
BINARY_REQUEST_SCRIPTS = {"Txvideoad.js", "yt-auto-request.js"}

SHIM_HEADER = r'''/* =====================================================================
 * [Qx → Loon 转换版] 原文件：{orig}（https://github.com/ZenmoFeiShi/Qx）
 * 已注入 Loon 兼容层，用于在 Loon 中模拟 Quantumult X 的脚本 API：
 *   $prefs / $task.fetch / $notify / $environment
 *   $response.bodyBytes / $response.statusCode / $request.sessionIndex
 *   __qxDone（把 QX 风格的 $done 结果转换为 Loon 写法）
 * 转换日期：{date}
 * ===================================================================== */
'''

SHIM = r''';var __loonShim=(function () {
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
'''


def norm_date(s):
    s = (s or "").strip().replace("/", "-").replace(".", "-")
    m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if m:
        return "%04d-%02d-%02d" % (int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return CONVERT_DATE


def read_text(p):
    with open(p, "r", encoding="utf-8-sig", errors="replace") as f:
        t = f.read()
    return t.replace("\r\n", "\n").replace("\r", "\n")


def parse_readme_desc(src):
    """从 README 表格里取每个文件的说明文字，用于插件 #!desc。"""
    desc = {}
    p = os.path.join(src, "README.md")
    if not os.path.exists(p):
        return desc
    for line in read_text(p).splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = line.split("|")
        if len(cells) < 4:
            continue
        links = re.findall(r"\[([^\]]+)\]\(([^)]+)\)", cells[2])
        text = cells[3].strip()
        if not links or not text or text in ("说明", "---"):
            continue
        text = re.sub(r"`([^`]*)`", r"\1", text)
        for _, href in links:
            base = os.path.basename(href.split("#")[0].split("?")[0])
            if base.endswith((".snippet", ".js")) and base not in desc:
                desc[base] = text
    # 表格里没有说明的（docs/qx 下的签到脚本），从更新日志里取
    for line in read_text(p).splitlines():
        if "：" not in line:
            continue
        left, right = line.split("：", 1)
        right = right.strip()
        if not right:
            continue
        for _, href in re.findall(r"\[([^\]]+)\]\(([^)]+)\)", left):
            base = os.path.basename(href.split("#")[0].split("?")[0])
            if base.endswith((".snippet", ".js")) and base not in desc:
                desc[base] = right if len(right) <= 200 else right[:200] + "…"
    return desc


def parse_header_meta(txt):
    meta = {}
    head = txt[:2000]
    for m in re.finditer(r"^#!\s*([A-Za-z_\-]+)\s*=\s*(.*?)\s*$", head, re.M):
        meta[m.group(1).lower()] = m.group(2).strip()
    return meta


def parse_js_cron(txt):
    """从 JS 头部注释的 [task_local] 里取 cron 行。"""
    head = txt[:3000]
    m = re.search(r"\[task_local\]\s*\n([^\n]+)", head)
    if not m:
        return None
    line = m.group(1).strip()
    # 形如： 25 8 * * * https://.../pingme.js?v=1.0.1, tag=xxx, require-devices=..., enabled=true
    mm = re.match(r"^([\d*,/\-]+(?:\s+[\d*,/\-]+){4,5})\s+(\S+?\.js(?:\?[^\s,]*)?)\s*,\s*(.*)$", line)
    if not mm:
        return None
    fields = mm.group(1).strip()
    rest = mm.group(3)
    tag = ""
    mt = re.search(r"tag=([^,\n]+)", rest)
    if mt:
        tag = mt.group(1).strip()
    return {"fields": fields, "tag": tag}


def clean_host_list(s):
    s = s.replace("\u00a0", " ").replace("\u200b", "")
    parts = [x.strip() for x in s.split(",")]
    return [x for x in parts if x]


def esc_hash(pattern):
    # Loon 配置里 # 可能被当作注释起始，正则中用十六进制转义代替
    return pattern.replace("#", r"\x23")


def convert_snippet(path, src, desc_map):
    txt = read_text(path)
    meta = parse_header_meta(txt)
    rules, rewrites, scripts, mitms = [], [], [], []
    script_urls = []
    errors = []

    for raw in txt.splitlines():
        s = raw.strip()
        if not s or s.startswith("#!") or s.startswith("#") or s.startswith("//"):
            continue
        if s.startswith("[") and s.endswith("]"):
            continue
        low = s.lower()
        if low.startswith("hostname"):
            val = s.split("=", 1)[1] if "=" in s else ""
            mitms = clean_host_list(val)
            continue
        if re.match(r"^(host|host-suffix|host-wildcard|host-keyword|ip-cidr|ip6-cidr)\s*,", low):
            parts = [x.strip() for x in s.split(",")]
            if len(parts) < 3:
                errors.append("无法解析规则: " + s)
                continue
            kind = parts[0].lower()
            val = parts[1]
            act = parts[2].upper()
            if act in ("REJECT", "REJECT-DROP", "REJECT-TINYGIF"):
                act = "REJECT"
            if kind == "host":
                rules.append("DOMAIN, %s, %s" % (val, act))
            elif kind == "host-suffix":
                rules.append("DOMAIN-SUFFIX, %s, %s" % (val, act))
            elif kind == "host-wildcard":
                rules.append("DOMAIN-WILDCARD, %s, %s" % (val, act))
            elif kind == "host-keyword":
                rules.append("DOMAIN-KEYWORD, %s, %s" % (val, act))
            elif kind == "ip-cidr":
                rules.append("IP-CIDR, %s, %s, no-resolve" % (val, act))
            elif kind == "ip6-cidr":
                rules.append("IP-CIDR6, %s, %s, no-resolve" % (val, act))
            continue

        # rewrite 行
        if " url-and-header " in s:
            left, actpart = s.split(" url-and-header ", 1)
            pat = left.split()[0]  # 丢弃 QX 的头部正则（脚本自身有 UA 判断）
            tokens = actpart.split()
        elif re.search(r"\surl\s", s):
            pat, actpart = re.split(r"\surl\s", s, maxsplit=1)
            pat = pat.strip()
            tokens = actpart.split()
        else:
            errors.append("无法解析重写: " + s)
            continue
        if not tokens:
            errors.append("缺少动作: " + s)
            continue
        pat = esc_hash(pat)
        act = tokens[0]

        if act in ("reject", "reject-200", "reject-img", "reject-dict", "reject-array", "reject-drop"):
            rewrites.append("%s %s" % (pat, act))
        elif act in ("302", "307"):
            target = actpart.split(None, 1)[1].strip() if len(actpart.split(None, 1)) > 1 else ""
            rewrites.append("%s %s %s" % (pat, act, target))
        elif act == "request-header":
            # QX: pattern url request-header <regex> request-header <replacement>
            # 这里替换的是 Accept-Encoding → identity
            idx = None
            for i, t in enumerate(tokens):
                if i > 0 and t == "request-header":
                    idx = i
                    break
            repl = " ".join(tokens[idx + 1:]) if idx is not None else "Accept-Encoding: identity"
            repl = re.sub(r"\$\d+", "", repl).strip()
            if ":" in repl:
                hname, hval = repl.split(":", 1)
                rewrites.append("%s header-replace %s %s" % (pat, hname.strip(), hval.strip()))
            else:
                errors.append("无法解析 request-header: " + s)
        elif act == "jsonjq-response-body":
            expr = actpart.split(None, 1)[1].strip() if len(actpart.split(None, 1)) > 1 else ""
            if expr.startswith("'") and expr.endswith("'"):
                expr = expr[1:-1]
            elif expr.startswith('"') and expr.endswith('"'):
                expr = expr[1:-1]
            expr = expr.replace("'", "'\\''")
            rewrites.append("%s response-body-json-jq '%s'" % (pat, expr))
        elif act.startswith("script-"):
            url = tokens[1] if len(tokens) > 1 else ""
            base = os.path.basename(url.split("?")[0])
            if not base:
                errors.append("缺少脚本地址: " + s)
                continue
            script_urls.append(url)
            if not os.path.exists(os.path.join(src, base)):
                # 外部脚本（如 app2smile）保持原远程地址
                script_path = url
                external = True
            else:
                script_path = base
                external = False
            scripts.append({"act": act, "pattern": pat, "script": script_path, "external": external})
        else:
            errors.append("未知动作 %s: %s" % (act, s))

    name = meta.get("name") or os.path.splitext(os.path.basename(path))[0]
    author = meta.get("author") or "ZenmoFeiShi"
    date = norm_date(meta.get("update")) if meta.get("update") else CONVERT_DATE
    desc = meta.get("desc") or desc_map.get(os.path.basename(path), "")

    return {
        "file": path, "base": os.path.splitext(os.path.basename(path))[0],
        "name": name, "author": author, "date": date, "desc": desc,
        "rules": rules, "rewrites": rewrites, "scripts": scripts, "mitms": mitms,
        "errors": errors,
    }


def build_plugin(item, js_crons, src, desc_map):
    name = item["name"]
    lines = []
    lines.append("#!name = %s" % name)
    if item["desc"]:
        lines.append("#!desc = %s" % item["desc"].replace("\n", " "))
    lines.append("#!author = %s" % item["author"])
    lines.append("#!date = %s" % item["date"])
    rel = os.path.relpath(item["file"], src).replace(os.sep, "/")
    lines.append("# 由 https://github.com/ZenmoFeiShi/Qx 的 %s 转换（Quantumult X → Loon），转换日期 %s" % (rel, CONVERT_DATE))
    lines.append("")

    if item["rules"]:
        lines.append("[Rule]")
        for r in item["rules"]:
            lines.append(r)
        lines.append("")

    if item["rewrites"]:
        lines.append("[Rewrite]")
        for r in item["rewrites"]:
            lines.append(r)
        lines.append("")

    # scripts + cron
    script_lines = []
    # 统计同方向（请求/响应）数量，便于生成唯一 tag
    def is_req(act):
        return act.startswith("script-request") or act == "script-echo-response"
    cnt = {"req": 0, "resp": 0}
    for sc in item["scripts"]:
        cnt["req" if is_req(sc["act"]) else "resp"] += 1
    used = {"req": 0, "resp": 0}
    used_files = []
    for sc in item["scripts"]:
        act = sc["act"]
        k = "req" if is_req(act) else "resp"
        used[k] += 1
        suffix = ("·请求" if k == "req" else "·响应")
        if cnt[k] > 1:
            suffix += str(used[k])
        tag = name + suffix
        fname = sc["script"].split("?")[0]
        if sc["external"]:
            spath = sc["script"]
        else:
            spath = fname
            if fname not in used_files:
                used_files.append(fname)
        req_body = act in ("script-request-body",)
        is_echo = act == "script-echo-response"
        if act in ("script-request-header", "script-request-body", "script-echo-response"):
            ltype = "http-request"
            rb = "true" if req_body else "false"
        elif act in ("script-response-header", "script-response-body"):
            ltype = "http-response"
            rb = "true" if act == "script-response-body" else "false"
        else:
            continue
        binary = "false"
        base = os.path.basename(fname)
        if ltype == "http-response" and base in BINARY_RESPONSE_SCRIPTS:
            binary = "true"
            # 腾讯视频 rdelivery 走字符串 JSON 分支，不启用二进制
            if base == "Txvideoad.js" and "rdelivery" in sc["pattern"]:
                binary = "false"
        if ltype == "http-request" and act == "script-request-body" and base in BINARY_REQUEST_SCRIPTS:
            binary = "true"
            if base == "yt-auto-request.js" and "log_event" in sc["pattern"]:
                binary = "false"
        timeout = 120 if base == "yt-auto-response.js" else 60
        script_lines.append("%s %s script-path=%s, requires-body=%s, binary-body-mode=%s, timeout=%d, tag=%s, enable=true" % (
            ltype, sc["pattern"], spath, rb, binary, timeout, tag))

    # cron（来自 JS 头部的 task_local）
    for fname in used_files:
        cron = js_crons.get(fname)
        if cron:
            tag = cron.get("tag") or (name + "·定时")
            script_lines.append('cron "%s" script-path=%s, tag=%s, timeout=600, enable=true' % (cron["fields"], fname, tag))

    # 独立 cron 脚本（没有 snippet 的情况）
    for extra in item.get("extra_crons", []):
        fname = extra["script"]
        tag = extra.get("tag") or (name + "·定时")
        script_lines.append('cron "%s" script-path=%s, tag=%s, timeout=600, enable=true' % (extra["fields"], fname, tag))

    if script_lines:
        lines.append("[Script]")
        for l in script_lines:
            lines.append(l)
        lines.append("")

    mitms = []
    for h in item["mitms"]:
        if h not in mitms:
            mitms.append(h)
    if mitms:
        lines.append("[MITM]")
        lines.append("hostname = " + ", ".join(mitms))
        lines.append("")

    return "\n".join(lines).rstrip() + "\n", used_files


# 这些脚本含顶层 return（QX 运行时会包一层函数），全局代码会报 Illegal return statement，需要包一层 IIFE
WRAP_SCRIPTS = {"CalShot.js", "hongze.js", "LKXDYF.js", "SLY.js"}


# 对原脚本做的最小修正（QX 在 $done() 后会终止脚本，Loon 不会，个别分支需补 return）
SOURCE_PATCHES = {
    "SLY.js": [(
        "    $done();\n  }\n  \n  const ckObj = JSON.parse(headersRaw);",
        "    $done();\n    return;\n  }\n  \n  const ckObj = JSON.parse(headersRaw);",
    )],
}


def convert_js(txt, orig_name):
    code = txt.lstrip("\ufeff")
    for a, b in SOURCE_PATCHES.get(orig_name, []):
        if a not in code:
            print("[警告] 补丁未匹配：%s" % orig_name)
        code = code.replace(a, b)
    # QX $done(...) → __qxDone(...)（只替换调用点，不影响 typeof $done）
    code = re.sub(r"(?<![A-Za-z0-9_$])\$done\s*\(", "__qxDone(", code)
    if orig_name in WRAP_SCRIPTS:
        code = "(function () {\n" + code.rstrip() + "\n})();\n"
    header = SHIM_HEADER.format(orig=orig_name, date=CONVERT_DATE)
    return header + SHIM + code


def main():
    src = SRC
    desc_map = parse_readme_desc(src)
    snippet_files = []
    for f in sorted(os.listdir(src)):
        if f.endswith(".snippet"):
            snippet_files.append(os.path.join(src, f))
    docs_qx = os.path.join(src, "docs", "qx")
    if os.path.isdir(docs_qx):
        for f in sorted(os.listdir(docs_qx)):
            if f.endswith(".snippet"):
                snippet_files.append(os.path.join(docs_qx, f))

    # JS cron 映射
    js_crons = {}
    js_files = sorted(f for f in os.listdir(src) if f.endswith(".js"))
    for f in js_files:
        t = read_text(os.path.join(src, f))
        c = parse_js_cron(t)
        if c:
            js_crons[f] = c
            c["script"] = f

    items = [convert_snippet(p, src, desc_map) for p in snippet_files]
    for it in items:
        if not it["desc"]:
            for sc in it["scripts"]:
                b = os.path.basename(sc["script"].split("?")[0])
                if desc_map.get(b):
                    it["desc"] = desc_map[b]
                    break
        # 更新日志里的“修复/优化…”不属于功能描述，回退为插件名
        if it["desc"] and re.match(r"^(修复|优化|调整|改动|改为|移除|删除|新增支持)", it["desc"]):
            it["desc"] = it["name"]
    # 去重（同一 base 只保留第一个）
    seen = {}
    uniq_items = []
    for it in items:
        key = it["base"].lower()
        if key in seen:
            print("[跳过重复] %s（与 %s 重名）" % (it["file"], seen[key]))
            continue
        seen[key] = it["file"]
        uniq_items.append(it)

    # 收集所有被引用的脚本（内部）
    used_js = set()
    for it in uniq_items:
        for sc in it["scripts"]:
            if not sc["external"]:
                used_js.add(sc["script"])

    # 没有 snippet 的 cron 脚本 → 生成独立插件
    for f, c in js_crons.items():
        if f not in used_js:
            items.append({
                "file": os.path.join(src, f), "base": os.path.splitext(f)[0],
                "name": c.get("tag") or os.path.splitext(f)[0],
                "author": "ZenmoFeiShi", "date": CONVERT_DATE,
                "desc": desc_map.get(f, ""),
                "rules": [], "rewrites": [], "scripts": [], "mitms": [],
                "errors": [], "extra_crons": [{"script": f, "fields": c["fields"], "tag": c.get("tag", "")}],
            })
            used_js.add(f)

    # 清理输出目录
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(os.path.join(OUT, "Loon插件"))
    os.makedirs(os.path.join(OUT, "Loon脚本"))

    report = {"plugins": [], "scripts": [], "errors": [], "skipped": []}
    out_plugin_names = set()

    for it in uniq_items + [x for x in items if x not in uniq_items]:
        pname = it["base"]
        pfile = pname + ".plugin"
        low = pfile.lower()
        if low in out_plugin_names:
            print("[插件重名，跳过] %s" % pfile)
            continue
        out_plugin_names.add(low)
        plugin_text, files = build_plugin(it, js_crons, src, desc_map)
        with open(os.path.join(OUT, "Loon插件", pfile), "w", encoding="utf-8", newline="\n") as f:
            f.write(plugin_text)
        report["plugins"].append({
            "plugin": pfile, "name": it["name"], "source": os.path.relpath(it["file"], src).replace(os.sep, "/"),
            "rules": len(it["rules"]), "rewrites": len(it["rewrites"]),
            "scripts": len(it["scripts"]), "has_cron": bool(js_crons and any(f in js_crons for f in files)) or bool(it.get("extra_crons")),
            "mitm": len(set(it["mitms"])), "files": files,
        })
        for e in it["errors"]:
            report["errors"].append({"plugin": pfile, "error": e})

    # 转换全部 JS（仓库内全部脚本都转，保证手动引用也可用）
    for f in js_files:
        t = read_text(os.path.join(src, f))
        out = convert_js(t, f)
        with open(os.path.join(OUT, "Loon脚本", f), "w", encoding="utf-8", newline="\n") as fp:
            fp.write(out)
        report["scripts"].append({"file": f, "size": len(out)})

    with open(os.path.join(OUT, "conversion-report.json"), "w", encoding="utf-8") as fp:
        json.dump(report, fp, ensure_ascii=False, indent=2)

    print("插件数：", len(report["plugins"]))
    print("脚本数：", len(report["scripts"]))
    print("解析错误：", len(report["errors"]))
    for e in report["errors"][:20]:
        print("  !", e["plugin"], e["error"])
    refs = set()
    for it in items:
        for sc in it["scripts"]:
            if not sc["external"]:
                refs.add(sc["script"])
    print("未被插件引用的脚本：", sorted(set(js_files) - refs - used_js))


if __name__ == "__main__":
    main()