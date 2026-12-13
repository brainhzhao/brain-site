#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成地图点位圆点图标 assets/markers/mk_<category>_<frame>.png

设计要点：
  旧版图标为脉冲动画设计，画布 96x96 而实心圆点仅 30px(占31%)，
  缩到 marker 的 26x26 后圆点只有 8px，在卫星图上几乎不可见。
  现改为静态单帧，无需为光晕扩散预留大量留白，故收紧画布让圆点占主体。

  画布 64x64：实心核半径 14(直径28, 占44%) + 3px 白描边 + 渐变光晕。
  配合 marker 40x40 渲染，圆点实际约 17~18px，清晰可见。
"""
import os
from PIL import Image, ImageDraw

OUT = "assets/markers"
SIZE = 64
C = SIZE // 2

CATEGORIES = {
    "gate":   "#ef5350",
    "lion":   "#ff9800",
    "corner": "#00bcd4",
    "bldg":   "#ffc107",
    "tomb":   "#e91e63",
    "stone":  "#90a4ae",
    "tomb2":  "#9c27b0",
    "ref":    "#4caf50",
}

CORE_R = 14      # 实心核半径
STROKE = 3       # 白色描边宽度
# 四帧光晕外半径（静态展示只用一帧，保留多帧以便后续启用脉冲）
HALO_R = [18, 22, 26, 30]


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def make_frame(color_hex, halo_r):
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r, g, b = hex2rgb(color_hex)

    # 1) 外层光晕：由内向外 alpha 递减，营造发光感
    for rr in range(halo_r, CORE_R + STROKE - 1, -1):
        t = (rr - CORE_R - STROKE + 1) / max(1, halo_r - CORE_R - STROKE + 1)
        a = int(110 * (1 - t) ** 1.6)
        d.ellipse([C - rr, C - rr, C + rr, C + rr], fill=(r, g, b, a))

    # 2) 白色描边：把圆点从卫星图背景中"托"出来，提升对比
    d.ellipse([C - CORE_R - STROKE, C - CORE_R - STROKE,
               C + CORE_R + STROKE, C + CORE_R + STROKE],
              fill=(255, 255, 255, 235))

    # 3) 实心核
    d.ellipse([C - CORE_R, C - CORE_R, C + CORE_R, C + CORE_R],
              fill=(r, g, b, 255))

    # 4) 左上高光：必须用"不透明的提亮色"，不能用半透明白。
    #    PIL 的 ImageDraw 在 RGBA 上画半透明色是"替换像素"而非 alpha 混合，
    #    用 (255,255,255,70) 会把实心核挖出一个低 alpha 的缺口（月牙形透底）。
    hl = tuple(min(255, int(c * 0.72 + 255 * 0.28)) for c in (r, g, b))
    d.ellipse([C - CORE_R + 4, C - CORE_R + 3,
               C - 2, C + CORE_R // 2],
              fill=(*hl, 255))
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    n = 0
    for cat, color in CATEGORIES.items():
        for i, hr in enumerate(HALO_R):
            make_frame(color, hr).save(f"{OUT}/mk_{cat}_{i}.png")
            n += 1
    total = sum(os.path.getsize(f"{OUT}/{f}") for f in os.listdir(OUT))
    print(f"生成 {n} 张 -> {OUT}/  (共 {total//1024} KB)")

    # 自检：报告圆点在画布中的占比
    im = Image.open(f"{OUT}/mk_gate_1.png").convert("RGBA")
    px = im.load()
    core = max(r for r in range(C) if px[min(C + r, SIZE - 1), C][3] > 200)
    print(f"实心核半径 {core}px -> 直径 {core*2}px / 画布 {SIZE}px "
          f"(占 {core*2/SIZE*100:.0f}%)")
    print(f"marker 40x40 渲染时圆点直径约 {core*2*40/SIZE:.1f}px")


if __name__ == "__main__":
    main()
