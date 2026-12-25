#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把上游 QX 仓库（默认 ZenmoFeiShi/Qx）完整转换成 Loon 包，并直接写入 GitHub 仓库目录：
  plugins/   58 个 .plugin（script-path 指向本仓库 raw 地址）
  scripts/   47 个已注入 QX→Loon 兼容层的 JS
  tools/     转换/同步/验证脚本
  README.md  带「上游仓库」标注与插件导入地址表
  ZenmoFeiShi-Qx-Loon.zip  离线包（本地脚本引用）
  conversion-report.json / .upstream_commit / .upstream_date

用法：
  python3 tools/sync_package.py --upstream /path/to/Qx --out . \
      --repo Wowo82/ZenmoFeiShi-Qx-Loon --branch main \
      --commit <sha> --commit-date YYYY-MM-DD [--verify] [--skip-zip]
"""
import os
import re
import sys
import json
import shutil
import argparse
import subprocess
import tempfile
import zipfile

TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))


def cp_file(src, dst):
    """复制文件；源与目标为同一文件（在仓库目录内就地同步）时跳过。"""
    if os.path.exists(dst) and os.path.samefile(src, dst):
        return
    shutil.copy(src, dst)


def run(cmd, **kw):
    print("+", " ".join(cmd))
    r = subprocess.run(cmd, **kw)
    if r.returncode != 0:
        raise SystemExit("命令失败（%d）：%s" % (r.returncode, " ".join(cmd)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--upstream", required=True, help="上游 QX 仓库目录（含 .js / .snippet）")
    ap.add_argument("--out", required=True, help="目标仓库根目录")
    ap.add_argument("--repo", default="Wowo82/ZenmoFeiShi-Qx-Loon")
    ap.add_argument("--branch", default="main")
    ap.add_argument("--commit", required=True)
    ap.add_argument("--commit-date", required=True)
    ap.add_argument("--verify", action="store_true", help="打包前运行 node 冒烟测试与单元测试")
    ap.add_argument("--skip-zip", action="store_true")
    args = ap.parse_args()

    upstream = os.path.abspath(args.upstream)
    out = os.path.abspath(args.out)
    if not os.path.isdir(upstream):
        raise SystemExit("上游目录不存在: " + upstream)
    os.makedirs(out, exist_ok=True)

    tmp = tempfile.mkdtemp(prefix="qx2loon-")
    build = os.path.join(tmp, "ZenmoFeiShi-Qx-Loon")
    try:
        # 1) 基础转换（离线包结构）
        run([sys.executable, os.path.join(TOOLS_DIR, "convert_qx_to_loon.py"), upstream, build])

        # 2) 把转换工具放进离线包
        tools_out = os.path.join(build, "转换工具")
        os.makedirs(tools_out, exist_ok=True)
        for f in ["convert_qx_to_loon.py", "make_readme.py", "make_repo_readme.py", "loon_smoke_test.js", "shim_unit_test.js", "sync_package.py"]:
            cp_file(os.path.join(TOOLS_DIR, f), os.path.join(tools_out, f))

        # 3) 离线包说明文档（带 commit / 日期）
        run([sys.executable, os.path.join(TOOLS_DIR, "make_readme.py"), build,
             "--commit", args.commit, "--date", args.commit_date])

        # 4) 可选验证（用离线包结构跑 node 测试）
        if args.verify:
            run(["node", os.path.join(tools_out, "loon_smoke_test.js"), build])
            run(["node", os.path.join(tools_out, "shim_unit_test.js"), build])

        # 5) 离线 zip
        if not args.skip_zip:
            zpath = os.path.join(out, "ZenmoFeiShi-Qx-Loon.zip")
            if os.path.exists(zpath):
                os.remove(zpath)
            with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
                for dp, dn, fn in os.walk(build):
                    dn.sort()
                    fn.sort()
                    for f in fn:
                        fp = os.path.join(dp, f)
                        arc = os.path.join("ZenmoFeiShi-Qx-Loon", os.path.relpath(fp, build))
                        z.write(fp, arc)
            print("离线 zip:", zpath, os.path.getsize(zpath), "bytes")

        # 6) scripts/
        scripts_out = os.path.join(out, "scripts")
        if os.path.isdir(scripts_out):
            shutil.rmtree(scripts_out)
        shutil.copytree(os.path.join(build, "Loon脚本"), scripts_out)
        for f in os.listdir(scripts_out):
            p = os.path.join(scripts_out, f)
            os.chmod(p, 0o644)

        # 7) plugins/（script-path 改为本仓库 raw 地址 + 标注上游仓库）
        raw_scripts = "https://raw.githubusercontent.com/%s/%s/scripts/" % (args.repo, args.branch)
        plugins_out = os.path.join(out, "plugins")
        if os.path.isdir(plugins_out):
            shutil.rmtree(plugins_out)
        os.makedirs(plugins_out)
        for f in sorted(os.listdir(os.path.join(build, "Loon插件"))):
            if not f.endswith(".plugin"):
                continue
            t = open(os.path.join(build, "Loon插件", f), encoding="utf-8").read()

            def repl(m):
                p = m.group(1)
                if p.startswith("http"):
                    return m.group(0)
                return "script-path=" + raw_scripts + p

            t = re.sub(r"script-path=([^,\n]+)", repl, t)
            t = re.sub(
                r"# 由 https://github\.com/ZenmoFeiShi/Qx 的 (.+?) 转换（Quantumult X → Loon），转换日期 (.+)",
                r"# 上游仓库：https://github.com/ZenmoFeiShi/Qx ｜ 来源：\1（Quantumult X → Loon 转换，\2）",
                t,
            )
            with open(os.path.join(plugins_out, f), "w", encoding="utf-8", newline="\n") as fp:
                fp.write(t)

        # 8) tools/、报告、上游标记
        tools_repo = os.path.join(out, "tools")
        os.makedirs(tools_repo, exist_ok=True)
        for f in ["convert_qx_to_loon.py", "make_readme.py", "make_repo_readme.py", "loon_smoke_test.js", "shim_unit_test.js", "sync_package.py"]:
            cp_file(os.path.join(TOOLS_DIR, f), os.path.join(tools_repo, f))
        shutil.copy(os.path.join(build, "conversion-report.json"), os.path.join(out, "conversion-report.json"))
        with open(os.path.join(out, ".upstream_commit"), "w", encoding="utf-8", newline="\n") as fp:
            fp.write(args.commit.strip() + "\n")
        with open(os.path.join(out, ".upstream_date"), "w", encoding="utf-8", newline="\n") as fp:
            fp.write(args.commit_date.strip() + "\n")

        # 9) 仓库 README（在线导入版，带上游标注）
        run([sys.executable, os.path.join(TOOLS_DIR, "make_repo_readme.py"),
             "--plugins-dir", plugins_out,
             "--report", os.path.join(out, "conversion-report.json"),
             "--out", os.path.join(out, "README.md"),
             "--repo", args.repo, "--branch", args.branch,
             "--commit", args.commit, "--commit-date", args.commit_date])
        print("同步完成 →", out)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()