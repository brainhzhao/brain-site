#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""备份 site 1(建陵) 全部点位到 JSON，作为 UPDATE 前的安全网。"""
import json
import os
import pymysql

# 密码不入库，从环境变量读取：
#   export BLOG_DB_PWD='xxx' && python3 backup-jianling.py
CONF = dict(host="175.27.243.44", port=3306, user="root",
            password=os.environ.get("BLOG_DB_PWD", ""), database="blog",
            charset="utf8mb4", connect_timeout=15)

conn = pymysql.connect(**CONF)
try:
    with conn.cursor(pymysql.cursors.DictCursor) as cur:
        cur.execute(
            "SELECT id, site_id, name, area, category, description, "
            "lng, lat, sort_order FROM heritage_point WHERE site_id=1 ORDER BY id"
        )
        rows = cur.fetchall()
    for r in rows:
        for k, v in list(r.items()):
            if hasattr(v, "__str__") and not isinstance(v, (int, float, str, type(None))):
                r[k] = str(v)
    with open("backup-jianling-points.json", "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
    print(f"已备份 {len(rows)} 个点到 backup-jianling-points.json")
    bad = sum(1 for r in rows if (r["description"] or "").startswith("类别："))
    print(f"其中坐标串污染 {bad} 个")
finally:
    conn.close()
