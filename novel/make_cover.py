#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《秦岭之下》封面合成脚本。

做三件事：
  1. 把底图里的蓝绿"釉面瓷砖"色相压成土黄褐（古砖质感）
  2. 顶部/底部加渐变，压出标题空间
  3. 排版：书名 + 副标 + 署名

输出：
  cover/秦岭之下-封面-1200x1600.jpg   （投稿/存档）
  cover/秦岭之下-封面-600x800.jpg     （番茄后台上传用）

用法：
  python3 make_cover.py [底图路径]
"""

import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
COVER_DIR = os.path.join(ROOT, "cover")

DEFAULT_SRC = os.path.join(
    COVER_DIR, "5e50dbeb-b22d-444a-be36-3e35cba9cc77_image_2.png"
)

TITLE = "秦岭之下"
SUBTITLE = "1993 · 考古手记"
AUTHOR = "北岭 著"

FONT_TITLE = "/System/Library/Fonts/Supplemental/Songti.ttc"  # index 0 = Songti SC Black
FONT_TITLE_IDX = 0
FONT_SUB = "/System/Library/Fonts/Hiragino Sans GB.ttc"  # index 2 = W6
FONT_SUB_IDX = 2


def load_font(path, size, index=0):
    try:
        return ImageFont.truetype(path, size, index=index)
    except Exception:
        return ImageFont.load_default()


def fix_brick_color(img, h_lo=78, h_hi=205, s_min=55,
                    target_h=30, s_scale=0.28, v_scale=0.86):
    """把蓝绿色相区（青砖/瓷砖）转成土黄褐色相区。"""
    hsv = img.convert("HSV")
    h, s, v = hsv.split()

    mask_h = h.point(lambda p: 255 if h_lo <= p <= h_hi else 0)
    mask_s = s.point(lambda p: 255 if p >= s_min else 0)
    mask = ImageChops.multiply(mask_h, mask_s)
    mask = mask.filter(ImageFilter_BoxBlur(2))

    h_new = Image.composite(Image.new("L", img.size, target_h), h, mask)
    s_new = Image.composite(s.point(lambda p: int(p * s_scale)), s, mask)
    v_new = Image.composite(v.point(lambda p: int(p * v_scale)), v, mask)

    return Image.merge("HSV", (h_new, s_new, v_new)).convert("RGB")


def ImageFilter_BoxBlur(r):
    from PIL import ImageFilter

    return ImageFilter.BoxBlur(r)


def vertical_gradient(size, top_alpha, bottom_alpha, start=0.0, end=1.0):
    """生成一张竖向渐变 L 图，用于压暗。"""
    w, h = size
    grad = Image.new("L", (1, h))
    px = grad.load()
    for y in range(h):
        t = y / max(1, h - 1)
        if t < start or t > end:
            px[0, y] = 0
            continue
        k = (t - start) / max(1e-6, (end - start))
        px[0, y] = int(top_alpha + (bottom_alpha - top_alpha) * k)
    return grad.resize((w, h))


def centered_text(draw, y, text, font, fill, stroke_width=0, stroke_fill=None, width=0):
    bbox = draw.textbbox((0, 0), text, font=font, stroke_width=stroke_width)
    tw = bbox[2] - bbox[0]
    x = (width - tw) / 2 - bbox[0]
    draw.text((x, y), text, font=font, fill=fill,
              stroke_width=stroke_width, stroke_fill=stroke_fill)
    return bbox[3] - bbox[1]


def render(base, out_w, out_h):
    img = base.resize((out_w, out_h), Image.LANCZOS).convert("RGB")

    # 顶部压暗（放书名）+ 底部压暗（放署名）
    top = vertical_gradient((out_w, out_h), 215, 0, start=0.0, end=0.46)
    bot = vertical_gradient((out_w, out_h), 0, 150, start=0.86, end=1.0)
    img = Image.composite(Image.new("RGB", (out_w, out_h), (0, 0, 0)), img, top)
    img = Image.composite(Image.new("RGB", (out_w, out_h), (0, 0, 0)), img, bot)

    draw = ImageDraw.Draw(img)

    scale = out_w / 1200.0
    f_title = load_font(FONT_TITLE, int(196 * scale), FONT_TITLE_IDX)
    f_sub = load_font(FONT_SUB, int(52 * scale), FONT_SUB_IDX)
    f_author = load_font(FONT_SUB, int(38 * scale), FONT_SUB_IDX)

    centered_text(draw, int(96 * scale), TITLE, f_title, (255, 255, 255),
                  stroke_width=max(2, int(5 * scale)), stroke_fill=(10, 12, 10),
                  width=out_w)

    centered_text(draw, int(330 * scale), SUBTITLE, f_sub, (226, 226, 220),
                  width=out_w)

    centered_text(draw, int(out_h - 108 * scale), AUTHOR, f_author,
                  (208, 208, 202), width=out_w)

    return img


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SRC
    if not os.path.exists(src):
        print(f"找不到底图: {src}", file=sys.stderr)
        return 1

    os.makedirs(COVER_DIR, exist_ok=True)
    raw = Image.open(src).convert("RGB")

    # 附带导出一张左上角裁切，用来肉眼检查是否有平台水印
    raw.crop((0, 0, min(700, raw.width), min(280, raw.height))).save(
        os.path.join(COVER_DIR, "_check_corner.png")
    )

    fixed = fix_brick_color(raw)

    for w, h in ((1200, 1600), (600, 800)):
        out = render(fixed, w, h)
        path = os.path.join(COVER_DIR, f"秦岭之下-封面-{w}x{h}.jpg")
        out.save(path, "JPEG", quality=94, optimize=True, progressive=True)
        print(f"已生成: {path}  ({os.path.getsize(path) // 1024} KB)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
