#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 正文/*.md 打包成番茄小说后台可批量导入的 TXT。

用法:
    python3 build_txt.py

产物:
    番茄导入-秦岭之下.txt   (UTF-8, 章节标题格式 "第001章 标题")
    控制台输出字数统计与分卷进度

约定:
    - 文件名形如 "第001章-暴雨后的青砖.md"，按文件名排序
    - md 里的 "# " 标题行、"——" 分隔线会被清理
    - 连续空行压缩为一个
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "正文"
OUT = ROOT / "番茄导入-秦岭之下.txt"

# 分卷划分（按章号）
VOLUMES = [
    (1, 14, "第一卷 开口"),
    (15, 35, "第二卷 向下"),
    (36, 50, "第三卷 回声"),
]

CHAPTER_RE = re.compile(r"^第(\d+)章[-－\s]*(.+?)\.md$")


def count_chars(text: str) -> int:
    """统计中文正文字符数（含标点，排除空白）。"""
    return len(re.sub(r"\s", "", text))


def clean_body(md: str) -> str:
    lines = []
    for raw in md.splitlines():
        line = raw.rstrip()
        # 去掉 md 一级标题（标题单独由文件名生成）
        if line.startswith("# "):
            continue
        # 去掉孤立的分隔线
        if re.fullmatch(r"[—\-—_{3,}]", line.strip()):
            continue
        lines.append(line)

    # 压缩连续空行
    out = []
    blank = False
    for line in lines:
        if not line.strip():
            if blank:
                continue
            blank = True
        else:
            blank = False
        out.append(line)

    # 去掉首尾空行
    while out and not out[0].strip():
        out.pop(0)
    while out and not out[-1].strip():
        out.pop()
    return "\n".join(out)


def main() -> int:
    if not SRC.is_dir():
        print(f"错误: 找不到目录 {SRC}", file=sys.stderr)
        return 1

    chapters = []
    for path in sorted(SRC.glob("*.md")):
        m = CHAPTER_RE.match(path.name)
        if not m:
            print(f"跳过(命名不规范): {path.name}")
            continue
        chapters.append((int(m.group(1)), m.group(2), path))

    if not chapters:
        print("错误: 正文目录里没有符合命名规范的章节文件", file=sys.stderr)
        return 1

    chapters.sort(key=lambda x: x[0])

    vol_of = {}
    for start, end, name in VOLUMES:
        for n in range(start, end + 1):
            vol_of[n] = name

    blocks = []
    total = 0
    per_vol: dict[str, int] = {}
    current_vol = None

    for num, title, path in chapters:
        vol = vol_of.get(num, "未分卷")
        body = clean_body(path.read_text(encoding="utf-8"))
        n = count_chars(body)
        total += n
        per_vol[vol] = per_vol.get(vol, 0) + n

        parts = []
        if vol != current_vol:
            parts.append(vol)
            current_vol = vol
        parts.append(f"第{num:03d}章 {title}")
        parts.append(body)
        blocks.append("\n\n".join(parts))

    OUT.write_text("\n\n\n".join(blocks) + "\n", encoding="utf-8")

    print(f"已生成: {OUT}")
    print(f"章节数: {len(chapters)}")
    print(f"总字数: {total:,}")
    for vol in [v[2] for v in VOLUMES]:
        if vol in per_vol:
            print(f"  {vol}: {per_vol[vol]:,} 字")
    if "未分卷" in per_vol:
        print(f"  未分卷: {per_vol['未分卷']:,} 字")
    print(f"距目标 10 万字还差: {max(0, 100000 - total):,} 字")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
