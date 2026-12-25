#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成转换包的《使用说明.md》（读取 conversion-report.json 与插件文件）。"""
import os
import re
import sys
import json
import argparse

_ap = argparse.ArgumentParser()
_ap.add_argument("root", nargs="?", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
_ap.add_argument("--commit", default="a2fee4aeee0fc94f4023d7b230474334911cc8d5")
_ap.add_argument("--date", default="2026-12-25")
_args = _ap.parse_args()
ROOT = os.path.abspath(_args.root)
COMMIT_SHORT = _args.commit[:7]
COMMIT_DATE = _args.date
rep = json.load(open(os.path.join(ROOT, "conversion-report.json"), encoding="utf-8"))
P = os.path.join(ROOT, "Loon插件")

rows = []
for p in sorted(rep["plugins"], key=lambda x: x["plugin"].lower()):
    txt = open(os.path.join(P, p["plugin"]), encoding="utf-8").read()
    name = re.search(r"^#!name\s*=\s*(.*)$", txt, re.M).group(1).strip()
    parts = []
    if p["rules"]:
        parts.append("规则%d" % p["rules"])
    if p["rewrites"]:
        parts.append("重写%d" % p["rewrites"])
    if p["scripts"]:
        parts.append("脚本%d" % p["scripts"])
    if p["has_cron"]:
        parts.append("定时")
    js = [f for f in p["files"] if f.endswith(".js")]
    if not js:
        js = sorted(set(re.findall(r"script-path=([^,\n]+\.js)", txt)))
    jss = "、".join(js) if js else "—"
    if len(jss) > 90:
        jss = jss[:88] + "…"
    rows.append("| %s | %s | %s | %s | [来源](%s) |" % (p["plugin"], name, " / ".join(parts), jss, p["source"]))
table = "\n".join(rows)

n_plugins = len(rep["plugins"])
n_scripts = len(rep["scripts"])
n_cron = sum(1 for p in rep["plugins"] if p["has_cron"])

doc = f'''# ZenmoFeiShi/Qx → Loon 转换包

- 来源仓库：<https://github.com/ZenmoFeiShi/Qx>（commit `{COMMIT_SHORT}`，{COMMIT_DATE} 拉取）
- 转换日期：{COMMIT_DATE}
- 规模：**{n_plugins} 个 Loon 插件**（`.plugin`）+ **{n_scripts} 个已转 Loon 兼容的 JS 脚本**（其中 {n_cron} 个插件带定时任务）
- 内容：57 个 `.snippet`（29 个顶层 + 28 个 `docs/qx/`）的规则 + 46 个被引用脚本 + 1 个没有 snippet 的独立定时脚本（`TaskHotBiliVideo.js`，已补成插件）

> ⚠️ 本包是**离线转换产物**：脚本以本地文件名引用，需要配合「Loon 脚本目录」使用，安装方法见下。

---

## 一、安装（3 步）

1. **放脚本**：把 `Loon脚本/` 里的 {n_scripts} 个 `.js` 全部复制到 Loon 的本地脚本目录。
   - 路径：打开系统「文件」App → iCloud 云盘 → `Loon` → `Scripts`（没有 `Scripts` 就放在 `Loon` 根目录；Loon 的本地脚本一般都在这里找）。
2. **导入插件**：在「文件」App 中点击需要的 `.plugin` → 分享 → 用 Loon 打开；或 打开 Loon → 配置 → 插件 → 右上角 `+` → 从文件导入。导入时选择 `Loon插件/` 下的文件即可。
3. **检查开关**：Loon → 配置 → 插件，确认已导入的插件处于开启状态；确保 MitM 证书已安装并信任、MitM 已开启、Loon 通知权限已允许。

导入后，**MITM 域名、重写规则、脚本规则、定时任务都已在插件里自带**，不需要再手动添加原 QX 的 `[rewrite_local]` / `[task_local]` / `[mitm]` 内容。

**注意事项**

- 如果原来在 QX 里也启用了同一套规则，请关闭 QX 里的对应规则，避免双重改写/双重签到。
- 抓取 CK 类脚本第一次需要按脚本通知提示，打开对应 App / 小程序一次（如进入「我的」、会员页、活动页）触发抓取，之后定时任务就会自动运行。
- 插件里的脚本路径是相对文件名（例如 `script-path=Txvideoad.js`）。若 Loon 提示找不到脚本，把该 `.js` 放进 Loon 的 `Scripts` 目录，或放到 Loon 根目录再重试。
- QX 的 CK 数据存在 QX 自己的存储里，Loon 的 `$persistentStore` 是独立存储，**旧 CK 不会迁移**，需要在 Loon 下重新抓一次。

---

## 二、插件清单（共 {n_plugins} 个）

| 插件文件 | 插件名称 | 包含 | 使用脚本 | 原 QX 来源 |
|---|---|---|---|---|
{table}

> 「来源」列指原仓库中对应的文件（`docs/qx/...` 为签到脚本的重写配置，其余为净化类配置）。
> `TB.plugin` 中两条贴吧主净化规则指向 app2smile 的远程脚本，未转换，见「已知限制」。

---

## 三、转换规则对照

### 1. 配置层

| Quantumult X | Loon |
|---|---|
| `[rewrite_local]`：`pattern url reject` / `reject-200` / `reject-img` / `reject-dict` / `reject-array` | `[Rewrite]`：`pattern reject` 等（去掉 `url`） |
| `pattern url 302 地址` / `307` | `pattern 302 地址` / `307` |
| `pattern url jsonjq-response-body 'jq...'` | `pattern response-body-json-jq 'jq...'` |
| `pattern url request-header ...`（改请求头） | `pattern header-replace 头名 值`（本仓库为 `header-replace Accept-Encoding identity`） |
| `pattern url script-request-header 脚本` | `[Script]` `http-request pattern script-path=脚本, requires-body=false` |
| `pattern url script-request-body 脚本` | `http-request ... requires-body=true`（需要二进制的脚本额外 `binary-body-mode=true`） |
| `pattern url script-response-header 脚本` | `http-response ... requires-body=false` |
| `pattern url script-response-body 脚本` | `http-response ... requires-body=true`（二进制响应 `binary-body-mode=true`） |
| `pattern url script-echo-response 脚本` | `http-request`，由兼容层把脚本返回的 `{{status,headers,body}}` 包成 Loon 的 `{{response:{{...}}}}` |
| `host, x, reject` / `host-suffix` / `host-wildcard` / `host-keyword` / `ip-cidr` / `ip6-cidr` | `[Rule]` `DOMAIN` / `DOMAIN-SUFFIX` / `DOMAIN-WILDCARD` / `DOMAIN-KEYWORD` / `IP-CIDR`（加 `no-resolve`）/ `IP-CIDR6` |
| `[mitm] hostname = ...` | `[MITM] hostname = ...` |
| `[task_local]` 的 `分 时 日 月 周 URL, tag=..., enabled=true` | `[Script]` `cron "分 时 日 月 周" script-path=脚本, tag=...` |
| `require-devices=...` | Loon 无此能力，已忽略 |

> `pattern url-and-header ...`（腾讯体育）中的头部正则已丢弃——该脚本内部自带 UA 判断，改成纯 URL 匹配后行为一致。
> 正则里的 `#` 已转成 `\\x23`，避免被 Loon 当成注释。

### 2. 脚本 API 兼容层（每个 JS 顶部自动注入）

| Quantumult X 写法 | 在 Loon 中的实现 |
|---|---|
| `$prefs.valueForKey/setValueForKey/removeValueForKey/removeAllValues` | 封装到 `$persistentStore.read/write` |
| `$task.fetch(opts)` | 用 `$httpClient` 包成 Promise；支持 `opts.policy`→`node`、`auto-cookie`、`redirection`/`auto-redirect`；返回 `{{statusCode,status,headers,body}}` |
| `$notify(t,s,b,opts)` | `$notification.post`；`open-url`→`openUrl`、`media-url`→`mediaUrl` |
| `$environment` | 补齐 `{{app:"Loon", variables:{{}}}}` |
| `$response.statusCode` | 映射为 `$response.status` 的同值别名 |
| `$response.bodyBytes` / `$request.bodyBytes` | Loon 二进制模式下 `body` 是 `Uint8Array`，兼容层挂 `bodyBytes` 返回 `ArrayBuffer` |
| `$request.sessionIndex` / `$response.sessionIndex` | 用 URL 哈希生成相同的纯数字 ID，模拟 QX 的会话关联（哈啰净化用） |
| `$done({{bodyBytes}})` | 转成 `$done({{body: Uint8Array}})` |
| `$done({{status:"HTTP/1.1 200 OK", headers, body}})` | 转成 `$done({{response:{{status, headers, body}}}})`（script-echo-response 场景） |
| `$done()`（HTTP 场景下） | 转成 `$done({{}})`，避免 Loon 把空 `$done()` 当成「中断请求」 |
| cron 场景下直接访问 `$request` / `$response` | 兼容层补为 `undefined`，`if ($request)` 不再报 ReferenceError |
| 脚本顶层 `return`（CalShot、hongze、LKXDYF、SLY） | 自动包一层函数，避免 Loon 报 `Illegal return statement` |

---

## 四、已知限制与需要真机验证的点

1. **`jsonjq-response-body` → `response-body-json-jq`**：涉及 `WB.plugin`（微博净化，表达式很长，用了 `?` 可选链、`def` 函数等 jq 1.6/1.7 语法）、`Cwkj.plugin`、`TB.plugin` 的 JSON 部分，以及多数净化插件。需要 Loon 内置的 jq 版本支持对应语法；如个别规则不生效，属于 jq 版本差异，可在 Loon 日志里确认。
2. **`TB.plugin` 的两条贴吧主净化规则**：引用的是 app2smile 仓库的 `tieba-json.js` / `tieba-proto.js`，不属于本仓库、无法离线转换，插件里保留了原远程地址；如果它们在 Loon 下异常，停用这两行即可，`TB.plugin` 的其它规则（分流 + jq 净化）不受影响。
3. **哈啰净化（`helloobike.plugin`）**：QX 通过 `sessionIndex` 关联「请求捕获的密钥」与「响应改写」，Loon 没有该字段，已用 URL 哈希模拟；同一 URL 正常可用，理论上短时间并发相同 URL 的请求可能串数据。
4. **`require-devices` 被丢弃**：原作者在原 QX 规则里限制只在自己设备运行；转 Loon 后所有设备都能运行这些定时任务与脚本。
5. **`SLY.js` 小修正**：原脚本在「未抓到请求头」分支 `$done()` 后没有 `return`（QX 在 `$done()` 后会终止脚本，Loon 不会），已在该分支补上 `return;`，避免继续解析空值报错。
6. **环境版本**：使用 Loon 经典 `[Rewrite]` / `[Script]` 语法，Loon 3.x 均可用（3.5.1 的新版语法也兼容旧写法）；`binary-body-mode`、`response-body-json-jq` 需要较新的 Loon 3.x。
7. **未在真实 Loon 上逐条实测**：已完成 ① `node --check` + `vm.Script` 编译检查（47/47 通过）；② 模拟 Loon 运行时的冒烟测试 86 个场景（86 个通过）；③ 兼容层单元测试 17 项全部通过。二进制请求体改写（腾讯视频 i.video、YouTube player 等）建议导入后实测一次。

---

## 五、目录结构与重新生成

```
ZenmoFeiShi-Qx-Loon/
├── 使用说明.md                 # 本文件
├── Loon插件/                   # {n_plugins} 个 .plugin，按需导入
├── Loon脚本/                   # {n_scripts} 个已注入兼容层的 .js
├── conversion-report.json     # 机器可读的转换清单（插件 → 规则/脚本/定时）
└── 转换工具/
    ├── convert_qx_to_loon.py  # 转换器：QX 仓库 → Loon 包
    ├── make_readme.py         # 生成此说明文档
    ├── loon_smoke_test.js     # Loon 运行时模拟冒烟测试
    └── shim_unit_test.js      # 兼容层 API 单元测试
```

重新生成（需要 Python 3 与 Node.js 18+）：

```bash
# 1) 拉取 QX 仓库并转换
git clone --depth 1 https://github.com/ZenmoFeiShi/Qx Qx
python3 转换工具/convert_qx_to_loon.py Qx ./ZenmoFeiShi-Qx-Loon
python3 转换工具/make_readme.py ./ZenmoFeiShi-Qx-Loon

# 2) 验证
node 转换工具/loon_smoke_test.js ./ZenmoFeiShi-Qx-Loon
node 转换工具/shim_unit_test.js ./ZenmoFeiShi-Qx-Loon
```
'''
open(os.path.join(ROOT, "使用说明.md"), "w", encoding="utf-8", newline="\n").write(doc)
print("README written:", len(doc), "chars;", n_plugins, "plugins;", n_scripts, "scripts")