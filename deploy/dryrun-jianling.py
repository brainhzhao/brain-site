#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
干跑验证：不连库，用备份 JSON 模拟 fix-jianling-desc.sql 的执行结果。
确认每条 UPDATE 都能精确命中，并预览改后内容。
"""
import json
import re
import importlib.util

spec = importlib.util.spec_from_file_location("g", "gen-jianling-desc.py")
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)

import os
src = "backup-jianling-points.json"
if not os.path.exists(src):
    # 备份文件不存在时，回退到线上 API 快照
    src = "/tmp/jl.json"
rows = json.load(open(src, encoding="utf-8"))
if isinstance(rows, dict):
    rows = rows.get("data") or []
by_name = {r["name"]: r for r in rows}
print(f"数据源: {src}")

hit, miss = [], []
for name, desc in gen.POINTS:
    if name in by_name:
        hit.append((name, by_name[name], desc))
    else:
        miss.append(name)

print(f"备份点位 {len(rows)} 条 | SQL 语句 {len(gen.POINTS)} 条")
print(f"命中 {len(hit)} 条 | 未命中 {len(miss)} 条")
if miss:
    print("未命中明细:", miss)
print(f"未覆盖的点位: {[r['name'] for r in rows if r['name'] not in dict(gen.POINTS)] or '无'}")

print("\n" + "=" * 60)
print("改后效果预览（弹窗里将显示的内容）")
print("=" * 60)
for name, row, desc in hit[:6]:
    print(f"\n▸ {name}  [{row['category']}] {row['area']}")
    print(f"  改前({len(row['description'] or '')}字): {(row['description'] or '').replace(chr(10), ' / ')[:70]}")
    print(f"  改后({len(desc)}字): {desc[:100]}...")

lens = [len(d) for _, _, d in hit]
print("\n" + "=" * 60)
print(f"改后介绍长度: 平均 {sum(lens)//len(lens)} 字, 最短 {min(lens)}, 最长 {max(lens)}")
print(f"仍含坐标串残留: {sum(1 for _, _, d in hit if d.startswith('类别：'))} 条")
