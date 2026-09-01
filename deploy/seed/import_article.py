#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""将 Markdown 文章导入 blog.article 表（参数化插入，避免特殊字符问题）"""
import sys
import pymysql

DB = dict(host="127.0.0.1", port=3306, user="root",
          password="zh19950830", database="blog", charset="utf8mb4")

# 文章元信息
TITLE = "Redis 分布式锁实战：从原理到生产级实现"
SUMMARY = "从分布式锁的使用场景出发，对比数据库、ZooKeeper、Redis 三种实现方案，再深入剖析 Redis 分布式锁从 SETNX 到 Redisson 看门狗、RedLock 的完整演进。"
CATEGORY = "后端开发"
TAGS = "Redis,分布式锁,分布式系统"
COVER = "/covers/redis-lock.png"
MD_FILE = "/root/soft/brain/seed/redis-lock.md"


def main():
    with open(MD_FILE, "r", encoding="utf-8") as f:
        content = f.read()

    conn = pymysql.connect(**DB)
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id FROM article WHERE title=%s AND deleted=0", (TITLE,))
            row = cur.fetchone()
            if row:
                cur.execute(
                    "UPDATE article SET summary=%s, content=%s, cover_image=%s, "
                    "category=%s, tags=%s, status=1, update_time=NOW() WHERE id=%s",
                    (SUMMARY, content, COVER, CATEGORY, TAGS, row[0]))
                conn.commit()
                print("UPDATE OK, id =", row[0])
            else:
                cur.execute(
                    "INSERT INTO article "
                    "(title, summary, content, cover_image, category, tags, "
                    " view_count, like_count, status, create_time, update_time, deleted) "
                    "VALUES (%s, %s, %s, %s, %s, %s, 0, 0, 1, NOW(), NOW(), 0)",
                    (TITLE, SUMMARY, content, COVER, CATEGORY, TAGS))
                conn.commit()
                print("INSERT OK, new id =", conn.insert_id())
    finally:
        conn.close()


if __name__ == "__main__":
    main()
