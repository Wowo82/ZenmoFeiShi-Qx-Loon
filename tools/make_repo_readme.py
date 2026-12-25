#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 GitHub 仓库根 README.md（在线导入版，带上游仓库标注）。
用法：make_repo_readme.py --plugins-dir <repo>/plugins --out <repo>/README.md \
        --repo Wowo82/ZenmoFeiShi-Qx-Loon --commit <sha> --commit-date 2026-12-25
"""
import os
import re
import sys
import json
import argparse

ROOT = os.path.dirname(os.path.abspath(__file__))

ap = argparse.ArgumentParser()
ap.add_argument("--plugins-dir", required=True)
ap.add_argument("--report", default=None, help="conversion-report.json 路径（默认取 plugins 同级）")
ap.add_argument("--out", required=True)
ap.add_argument("--repo", default="Wowo82/ZenmoFeiShi-Qx-Loon")
ap.add_argument("--branch", default="main")
ap.add_argument("--commit", default="a2fee4aeee0fc94f4023d7b230474334911cc8d5")
ap.add_argument("--commit-date", default="2026-12-25")
args = ap.parse_args()

plugins_dir = args.plugins_dir
report_path = args.report or os.path.join(os.path.dirname(os.path.abspath(plugins_dir)), "conversion-report.json")
rep = json.load(open(report_path, encoding="utf-8"))

OWNER_REPO = args.repo
BRANCH = args.branch
COMMIT = args.commit
COMMIT_SHORT = COMMIT[:7]
COMMIT_DATE = args.commit_date
UPSTREAM = "https://github.com/ZenmoFeiShi/Qx"
BASE = "https://raw.githubusercontent.com/%s/%s/plugins/" % (OWNER_REPO, BRANCH)

rows = []
for p in sorted(rep["plugins"], key=lambda x: x["plugin"].lower()):
    txt = open(os.path.join(plugins_dir, p["plugin"]), encoding="utf-8").read()
    name = re.search(r"^#!name\s*=\s*(.*)$", txt, re.M).group(1).strip()
    desc = re.search(r"^#!desc\s*=\s*(.*)$", txt, re.M)
    desc = desc.group(1).strip() if desc else ""
    if len(desc) > 48:
        desc = desc[:46] + "…"
    parts = []
    if p["rules"]:
        parts.append("规则%d" % p["rules"])
    if p["rewrites"]:
        parts.append("重写%d" % p["rewrites"])
    if p["scripts"]:
        parts.append("脚本%d" % p["scripts"])
    if p["has_cron"]:
        parts.append("定时")
    url = BASE + p["plugin"]
    rows.append("| [%s](%s) | %s | %s | [`%s`](%s) |" % (p["plugin"], url, name, " / ".join(parts), p["plugin"], url))
table = "\n".join(rows)
n_plugins = len(rep["plugins"])
n_scripts = len(rep["scripts"])

docs = f'''# ZenmoFeiShi/Qx → Loon 转换版（非官方）

> **上游仓库**：[ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx)（作者 [@ZenmoFeiShi](https://github.com/ZenmoFeiShi)）
> **基准版本**：上游 `main` 分支 commit [`{COMMIT_SHORT}`]({UPSTREAM}/commit/{COMMIT})（{COMMIT_DATE} 同步）
> **性质**：本仓库是上游仓库的**第三方 Quantumult X → Loon 转换版，非上游作者官方发布**，与上游作者无隶属关系。
> **版权**：规则与脚本的原始版权归上游作者及原脚本作者（怎么肥事、app2smile、可莉、TG@ZenmoFiShi 等，详见上游 README）所有；上游仓库未附带 LICENSE 文件，本仓库仅做格式转换，仅供学习与个人使用，请勿用于商业用途。

---

## 这是什么

把上游仓库 **全部** 内容转换为 Loon 可直接使用的格式：

- 上游 **57 个 `.snippet`**（29 个顶层 + 28 个 `docs/qx/`）→ `plugins/` 下 `{n_plugins} 个 .plugin`
- 上游 **47 个 `.js`** → `scripts/` 下 47 个已注入 QX→Loon 兼容层的脚本
- 其中 26 个插件带定时任务；`TaskHotBiliVideo.js` 上游没有 `.snippet`，已单独补成 `TaskHotBiliVideo.plugin`
- `plugins/` 中的 `script-path` 指向本仓库 `scripts/` 的 raw 地址，**可直接在线导入**；`ZenmoFeiShi-Qx-Loon.zip` 为离线包（本地脚本引用）

> **自动同步**：仓库内置 GitHub Actions 定时任务（每天北京时间 09:00 左右），会检查上游 `{UPSTREAM}` 的最新 commit 并自动重新转换、更新 `plugins/`、`scripts/`、README 与离线 zip，同时创建新的 Release。也可在 Actions 页手动触发 `Sync upstream`。

---

## 安装

### 方式 A：在线导入（推荐）

打开 **Loon → 配置 → 插件 → 右上角 `+` → 输入插件地址**，粘贴下表「导入地址」列的 raw 链接即可；用到的脚本会自动从本仓库 `scripts/` 加载，无需手动放文件（设备需能访问 `raw.githubusercontent.com`）。

| 插件 | 说明 | 内容 | 导入地址（复制到 Loon） |
|---|---|---|---|
{table}

### 方式 B：离线 zip

1. 下载 [Releases 最新版](https://github.com/{OWNER_REPO}/releases/latest) 里的 `ZenmoFeiShi-Qx-Loon.zip`（或仓库根目录同名 zip）并解压。
2. 把 `Loon脚本/` 里的 47 个 `.js` 复制到 Loon 的本地脚本目录（文件 App → iCloud 云盘 → `Loon` → `Scripts`，没有就放 `Loon` 根目录）。
3. 导入 `Loon插件/` 下需要的 `.plugin`（文件 App 点开 → 分享 → 用 Loon 打开；或 Loon → 配置 → 插件 → `+` → 从文件导入）。
4. 详细说明见离线包内的 `使用说明.md`。

### 安装后检查

- Loon → 配置 → 插件：确认插件开关已打开。
- 确保 MitM 证书已安装并信任、MitM 已开启、Loon 通知权限已允许。
- 插件已自带 MITM 域名、重写规则、脚本规则、定时任务，**不需要**再手写 QX 的 `[rewrite_local]` / `[task_local]` / `[mitm]`。
- 如果 QX 里也启用了同一套规则，请关闭 QX 对应规则，避免双重改写 / 双重签到。
- 抓取 CK 类脚本：首次按通知提示打开对应 App / 小程序一次（进入「我的」、会员页或活动页）触发抓取，之后由定时任务自动运行。
- QX 与 Loon 的存储互相独立，**旧 CK 不会迁移**，需要在 Loon 下重新抓一次。

---

## 与 Quantumult X 的差异（转换对照）

### 配置层

| Quantumult X | Loon |
|---|---|
| `[rewrite_local]`：`pattern url reject` / `reject-200` / `reject-img` / `reject-dict` / `reject-array` | `[Rewrite]`：`pattern reject` 等（去掉 `url`） |
| `pattern url 302 地址` / `307` | `pattern 302 地址` / `307` |
| `pattern url jsonjq-response-body 'jq...'` | `pattern response-body-json-jq 'jq...'` |
| `pattern url request-header ...` | `pattern header-replace 头名 值`（本仓库为 `header-replace Accept-Encoding identity`） |
| `script-request-header` / `script-request-body` | `[Script]` `http-request`，`requires-body=false/true`（二进制请求加 `binary-body-mode=true`） |
| `script-response-header` / `script-response-body` | `http-response`，`requires-body=false/true`（二进制响应加 `binary-body-mode=true`） |
| `script-echo-response` | `http-request`，兼容层把返回的 `{{status,headers,body}}` 包成 `{{response:{{...}}}}` |
| `host` / `host-suffix` / `host-wildcard` / `host-keyword` / `ip-cidr` / `ip6-cidr` | `[Rule]` `DOMAIN` / `DOMAIN-SUFFIX` / `DOMAIN-WILDCARD` / `DOMAIN-KEYWORD` / `IP-CIDR`（+`no-resolve`）/ `IP-CIDR6` |
| `[mitm] hostname = ...` | `[MITM] hostname = ...` |
| `[task_local]` 定时 | `[Script]` `cron "分 时 日 月 周" script-path=..., tag=...` |
| `require-devices=...` | Loon 无此能力，已忽略 |

### 脚本 API 兼容层（注入到每个 JS 顶部）

| Quantumult X 写法 | Loon 中的实现 |
|---|---|
| `$prefs.valueForKey/setValueForKey/removeValueForKey/removeAllValues` | 封装到 `$persistentStore.read/write` |
| `$task.fetch(opts)` | `$httpClient` 的 Promise 封装；支持 `opts.policy`→`node`、`auto-cookie`、`redirection` |
| `$notify(t,s,b,opts)` | `$notification.post`；`open-url`→`openUrl`、`media-url`→`mediaUrl` |
| `$environment` | 补齐 `{{app:"Loon", variables:{{}}}}` |
| `$response.statusCode` | 映射为 `$response.status` 的同值别名 |
| `$response.bodyBytes` / `$request.bodyBytes` | 二进制模式下 `body` 为 `Uint8Array`，兼容层挂 `bodyBytes` 返回 `ArrayBuffer` |
| `$request.sessionIndex` / `$response.sessionIndex` | 用 URL 哈希生成相同纯数字 ID（供哈啰净化关联请求/响应） |
| `$done({{bodyBytes}})` | 转为 `$done({{body: Uint8Array}})` |
| `$done({{status:"HTTP/1.1 200 OK", headers, body}})` | 转为 `$done({{response:{{status, headers, body}}}})` |
| `$done()`（HTTP 场景） | 转为 `$done({{}})`，避免被 Loon 当成「中断请求」 |
| cron 场景访问 `$request` / `$response` | 兼容层补为 `undefined`，`if ($request)` 不再报 ReferenceError |
| 顶层 `return`（CalShot、hongze、LKXDYF、SLY） | 自动包一层函数，避免 `Illegal return statement` |

---

## 已知限制

1. **`response-body-json-jq`**：`WB.plugin`（微博净化）等插件的 jq 表达式很长（含 `?` 可选链、`def` 函数等语法），依赖较新版本 Loon 内置 jq；个别规则若不生效属 jq 版本差异，可看 Loon 日志确认。
2. **`TB.plugin` 的两条贴吧主净化规则**：引用 app2smile 仓库的 `tieba-json.js` / `tieba-proto.js`（不属于上游仓库、无法离线转换），插件里保留原远程地址；如在 Loon 下异常，停用这两行即可，`TB.plugin` 其余规则不受影响。
3. **哈啰净化（`helloobike.plugin`）**：QX 用 `sessionIndex` 关联「请求捕获的密钥」与「响应改写」；Loon 无该字段，已用 URL 哈希模拟，极端并发同 URL 请求理论上可能串数据。
4. **`require-devices` 已丢弃**：原作者原规则限制只在自己设备运行；转换后任意设备均可运行对应定时任务与脚本。
5. **`SLY.js` 小修正**：原脚本在「未抓到请求头」分支 `$done()` 后没有 `return`，已补 `return;`（Loon 不会在 `$done()` 后终止脚本），避免继续解析空值报错。
6. **版本要求**：使用 Loon 经典 `[Rewrite]` / `[Script]` 语法，Loon 3.x 均可用（3.5.1+ 同样兼容）；`binary-body-mode`、`response-body-json-jq` 需较新的 Loon 3.x。
7. **验证范围**：已通过 47 个脚本编译检查、86 个模拟 Loon 运行时场景、17 项兼容层单元测试；**未在真实 Loon 上逐条实测**，二进制请求体改写（腾讯视频 i.video、YouTube player 等）建议导入后实测。

---

## 上游与致谢

- **上游仓库**：[ZenmoFeiShi/Qx](https://github.com/ZenmoFeiShi/Qx) — 作者 [@ZenmoFeiShi](https://github.com/ZenmoFeiShi)，本仓库的全部规则与脚本均来自该仓库（基准 commit `{COMMIT_SHORT}`，{COMMIT_DATE}）。
- 上游仓库内引用的原脚本/规则作者：TG@ZenmoFiShi、怎么肥事、app2smile、可莉 等。
- 本仓库仅做 Quantumult X → Loon 的格式转换与 API 兼容层适配；如上游更新，欢迎以上游为准。

## 目录结构

```
ZenmoFeiShi-Qx-Loon/
├── README.md                 # 本文件（含上游仓库说明与插件导入地址）
├── plugins/                  # {n_plugins} 个 .plugin，脚本走本仓库 scripts/ 的 raw 地址（在线导入用）
├── scripts/                  # {n_scripts} 个已注入 QX→Loon 兼容层的 JS
├── tools/                    # 转换器、同步脚本与验证工具
├── .github/workflows/        # 定时同步上游（GitHub Actions）
├── .upstream_commit          # 当前同步的上游 commit
├── conversion-report.json    # 机器可读的转换清单
└── ZenmoFeiShi-Qx-Loon.zip   # 离线包（插件内为本地脚本引用）
```

## 重新生成 / 自动同步

```bash
git clone --depth 1 https://github.com/ZenmoFeiShi/Qx /tmp/upstream
python3 tools/sync_package.py --upstream /tmp/upstream --out . \\
  --repo {OWNER_REPO} --branch {BRANCH} \\
  --commit "$(git -C /tmp/upstream rev-parse HEAD)" --commit-date "$(date +%F)"
node tools/loon_smoke_test.js ./out
node tools/shim_unit_test.js ./out
```

> 上游仓库：<{UPSTREAM}>
'''
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
open(args.out, "w", encoding="utf-8", newline="\n").write(docs)
print("repo README written:", args.out, len(docs), "chars;", n_plugins, "plugins;", n_scripts, "scripts")