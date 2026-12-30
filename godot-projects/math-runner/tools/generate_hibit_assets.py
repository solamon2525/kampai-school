#!/usr/bin/env python3
"""Deterministic Hi-bit 16-bit Bright Adventure sprite & parallax generator for Math Runner.

Outputs crisp transparent PNGs (with 1px #131C35 ink outline, top-left sunlit key light,
multi-tone shading, and zero anti-aliased fringe) plus opaque tileable sky plates into
godot-projects/math-runner/assets/sprites/.
"""

from __future__ import annotations

import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

OUT_ROOT = Path(__file__).resolve().parent.parent / "assets" / "sprites"
INK = (19, 28, 53, 255)  # #131C35


def hx(s: str, a: int = 255) -> tuple[int, int, int, int]:
    s = s.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def mix(c1: tuple[int, int, int, int], c2: tuple[int, int, int, int], t: float) -> tuple[int, int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
        int(c1[3] + (c2[3] - c1[3]) * t),
    )


def shade(col: tuple[int, int, int, int], factor: float) -> tuple[int, int, int, int]:
    if factor >= 1.0:
        return mix(col, (255, 255, 240, col[3]), min(1.0, (factor - 1.0) * 0.7))
    return mix(col, (19, 28, 53, col[3]), min(1.0, 1.0 - factor))


def apply_ink_outline(img: Image.Image, ink: tuple[int, int, int, int] = INK, thickness: int = 1) -> Image.Image:
    """Add crisp 4-connected outline around opaque pixels without mutating existing pixels."""
    out = img.copy()
    for _ in range(max(1, thickness)):
        w, h = out.size
        src = out.load()
        nxt = out.copy()
        dst = nxt.load()
        for y in range(h):
            for x in range(w):
                if src[x, y][3] > 0:
                    continue
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] >= 128:
                        dst[x, y] = ink
                        break
        out = nxt
    return out


def shade_rect(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], base: tuple[int, int, int, int], round_r: int = 0) -> None:
    x0, y0, x1, y1 = box
    if round_r > 0:
        draw.rounded_rectangle(box, radius=round_r, fill=base)
    else:
        draw.rectangle(box, fill=base)
    # Top-left highlight strip
    if x1 - x0 >= 3 and y1 - y0 >= 3:
        draw.line((x0 + 1, y0, x1 - 1, y0), fill=shade(base, 1.32))
        draw.line((x0, y0 + 1, x0, y1 - 2), fill=shade(base, 1.22))
        draw.line((x0 + 1, y1, x1 - 1, y1), fill=shade(base, 0.72))
        draw.line((x1, y0 + 2, x1, y1 - 1), fill=shade(base, 0.76))


def shade_ellipse(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], base: tuple[int, int, int, int]) -> None:
    x0, y0, x1, y1 = box
    draw.ellipse(box, fill=base)
    w = x1 - x0
    h = y1 - y0
    if w >= 6 and h >= 6:
        draw.ellipse((x0 + 2, y0 + h // 2, x1 - 1, y1), fill=shade(base, 0.80))
        draw.ellipse((x0 + 1, y0 + 1, x1 - w // 3, y1 - h // 3), fill=shade(base, 1.15))
        draw.ellipse((x0 + max(2, w // 4), y0 + max(1, h // 5), x0 + max(4, w // 2), y0 + max(3, h // 3)), fill=shade(base, 1.48))


def draw_star(draw: ImageDraw.ImageDraw, cx: float, cy: float, r_out: float, r_in: float, fill: tuple[int, int, int, int]) -> None:
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        r = r_out if i % 2 == 0 else r_in
        pts.append((round(cx + math.cos(ang) * r), round(cy + math.sin(ang) * r)))
    draw.polygon(pts, fill=fill)


def save_png(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG", optimize=True, compress_level=9)


# ---------------------------------------------------------------------------
# 1. HEROES (512x64 = 8 frames of 64x64: idle, run0, run1, run2, jump, slide, dash, happy)
# ---------------------------------------------------------------------------

HERO_SPECS = {
    "kla_sprinter": {
        "body": hx("#38bdf8"), "accent": hx("#f43f5e"), "trim": hx("#fef08a"),
        "skin": hx("#fcd3a1"), "hair": hx("#1e293b"), "shoe": hx("#ef4444"), "kind": "runner",
    },
    "volt_fox": {
        "body": hx("#facc15"), "accent": hx("#06b6d4"), "trim": hx("#fef9c3"),
        "skin": hx("#fef08a"), "hair": hx("#eab308"), "shoe": hx("#1e293b"), "kind": "fox",
    },
    "hop_frog": {
        "body": hx("#4ade80"), "accent": hx("#f59e0b"), "trim": hx("#dcfce7"),
        "skin": hx("#86efac"), "hair": hx("#16a34a"), "shoe": hx("#fb923c"), "kind": "frog",
    },
    "aegis_knight": {
        "body": hx("#818cf8"), "accent": hx("#38bdf8"), "trim": hx("#e0e7ff"),
        "skin": hx("#fcd3a1"), "hair": hx("#94a3b8"), "shoe": hx("#475569"), "kind": "knight",
    },
    "magnet_mage": {
        "body": hx("#e879f9"), "accent": hx("#38bdf8"), "trim": hx("#fae8ff"),
        "skin": hx("#fde6c4"), "hair": hx("#6b21a8"), "shoe": hx("#4c1d95"), "kind": "mage",
    },
    "astro_kid": {
        "body": hx("#fb923c"), "accent": hx("#38bdf8"), "trim": hx("#f8fafc"),
        "skin": hx("#fde0c2"), "hair": hx("#7c2d12"), "shoe": hx("#334155"), "kind": "astro",
    },
}


def draw_hero_frame(spec: dict, state: str) -> Image.Image:
    canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    body = spec["body"]
    acc = spec["accent"]
    trim = spec["trim"]
    skin = spec["skin"]
    hair = spec["hair"]
    shoe = spec["shoe"]
    kind = spec["kind"]

    # Base pose offsets (feet baseline at y=58)
    cx = 32
    bob = 0
    lean = 0
    leg_l = (-4, 0)
    leg_r = (4, 0)
    arm_l = (-9, -1)
    arm_r = (9, 0)
    crouch = False
    happy = False
    dash_fx = False

    if state == "idle":
        bob = 0
    elif state == "run0":
        bob = -2; lean = 2; leg_l = (-9, -2); leg_r = (8, -1); arm_l = (7, -3); arm_r = (-7, 1)
    elif state == "run1":
        bob = 1; lean = 2; leg_l = (-2, 0); leg_r = (2, -2); arm_l = (-3, 0); arm_r = (4, 0)
    elif state == "run2":
        bob = -2; lean = 3; leg_l = (8, -1); leg_r = (-9, -3); arm_l = (-8, 1); arm_r = (8, -3)
    elif state == "jump":
        bob = -7; lean = 2; leg_l = (-6, -6); leg_r = (6, -3); arm_l = (-10, -8); arm_r = (10, -7)
    elif state == "slide":
        crouch = True; lean = 5
    elif state == "dash":
        bob = -2; lean = 6; leg_l = (-12, -3); leg_r = (-4, -1); arm_l = (-11, 0); arm_r = (12, -2); dash_fx = True
    elif state == "happy":
        bob = -3; leg_l = (-5, 0); leg_r = (5, 0); arm_l = (-10, -10); arm_r = (10, -10); happy = True

    if dash_fx:
        # Speed streak ghosts behind body
        for ox, col_a in ((-16, 95), (-10, 150)):
            d.polygon([(cx + ox - 8, 28), (cx + ox + 4, 24), (cx + ox + 1, 40), (cx + ox - 11, 42)], fill=(trim[0], trim[1], trim[2], col_a))
        d.line((6, 26, 20, 26), fill=(trim[0], trim[1], trim[2], 220), width=2)
        d.line((4, 38, 18, 38), fill=(acc[0], acc[1], acc[2], 210), width=2)

    if crouch:
        # Slide pose — compact low silhouette with legs kicked forward
        # Cape/scarf flying left
        d.polygon([(8, 40), (24, 42), (22, 48), (6, 46)], fill=acc)
        # Body tucked
        shade_rect(d, (20, 40, 40, 52), body, 4)
        d.rectangle((22, 45, 38, 48), fill=trim)
        # Front sliding legs + bright shoes
        shade_rect(d, (35, 48, 52, 56), shade(body, 0.85), 3)
        shade_rect(d, (47, 46, 56, 56), shoe, 3)
        d.rectangle((48, 53, 55, 55), fill=trim)
        # Head tucked
        shade_ellipse(d, (18, 25, 38, 43), skin if kind not in ("fox", "frog") else body)
        _draw_hero_headgear(d, kind, 28, 34, body, acc, trim, hair, happy=False)
        _draw_hero_face(d, kind, 30, 34, happy=False, slide=True)
        # Dust puff behind slide
        shade_ellipse(d, (8, 49, 18, 57), hx("#f8fafc", 220))
        shade_ellipse(d, (14, 51, 22, 58), hx("#e2e8f0", 220))
        return apply_ink_outline(canvas)

    hy = 24 + bob
    ty = 36 + bob

    # Back accessories (cape, scarf, tail, jetpack)
    if kind == "fox":
        # Big fluffy lightning tail
        tx = cx - 10 - lean
        d.polygon([(tx + 4, ty + 10), (tx - 10, ty + 2), (tx - 5, ty - 4), (tx - 14, ty - 8), (tx - 2, ty - 10), (tx + 6, ty + 2)], fill=body)
        d.polygon([(tx - 14, ty - 8), (tx - 7, ty - 8), (tx - 10, ty - 2)], fill=trim)
    elif kind == "knight":
        d.polygon([(cx - 8 + lean, ty - 1), (cx - 18, ty + 14), (cx - 6, ty + 18), (cx - 2 + lean, ty + 6)], fill=hx("#4338ca"))
    elif kind == "astro":
        shade_rect(d, (cx - 16 + lean, ty - 1, cx - 7 + lean, ty + 13), hx("#e2e8f0"), 2)
        d.rectangle((cx - 14 + lean, ty + 2, cx - 9 + lean, ty + 8), fill=acc)
        if state in ("jump", "dash", "run0", "run2"):
            d.polygon([(cx - 14 + lean, ty + 13), (cx - 9 + lean, ty + 13), (cx - 12 + lean, ty + 20)], fill=hx("#fde047"))
    elif kind == "runner":
        # Flowing headband scarf tails
        d.polygon([(cx - 6 + lean, hy - 5), (cx - 20, hy - 8 + (2 if bob < 0 else -1)), (cx - 17, hy - 2), (cx - 5 + lean, hy - 2)], fill=acc)
    elif kind == "mage":
        # Floating magnet rune orb behind/beside
        ox, oy = cx - 15 + lean, ty + 2
        d.ellipse((ox - 4, oy - 4, ox + 4, oy + 4), fill=acc)
        d.ellipse((ox - 2, oy - 2, ox + 1, oy + 1), fill=hx("#ffffff"))

    # Back leg
    lx, ly = cx + leg_l[0], 50 + leg_l[1] + (0 if state == "jump" else 0)
    shade_rect(d, (lx - 3, ty + 12, lx + 4, ly + 4), shade(body, 0.78), 2)
    shade_rect(d, (lx - 4, ly + 2, lx + 6, ly + 8), shade(shoe, 0.85), 2)

    # Back arm
    ax, ay = cx + arm_l[0] + lean, ty + 4 + arm_l[1]
    shade_ellipse(d, (ax - 3, ay - 3, ax + 4, ay + 4), shade(body, 0.88))

    # Torso
    shade_rect(d, (cx - 9 + lean, ty, cx + 9 + lean, ty + 15), body, 4)
    if kind == "runner":
        d.rectangle((cx - 8 + lean, ty + 5, cx + 8 + lean, ty + 9), fill=hx("#f8fafc"))
        d.rectangle((cx - 2 + lean, ty + 1, cx + 3 + lean, ty + 14), fill=trim)
    elif kind == "knight":
        d.rectangle((cx - 8 + lean, ty + 6, cx + 8 + lean, ty + 10), fill=hx("#cbd5e1"))
        d.polygon([(cx + 1 + lean, ty + 3), (cx + 7 + lean, ty + 5), (cx + 5 + lean, ty + 12), (cx + 1 + lean, ty + 11)], fill=acc)
    elif kind == "mage":
        # Skirt/robe flair
        d.polygon([(cx - 9 + lean, ty + 10), (cx + 9 + lean, ty + 10), (cx + 12 + lean, ty + 18), (cx - 12 + lean, ty + 18)], fill=body)
        d.line((cx - 10 + lean, ty + 16, cx + 10 + lean, ty + 16), fill=trim, width=2)
        draw_star(d, cx + 2 + lean, ty + 8, 4, 2, hx("#fde047"))
    elif kind == "fox":
        d.ellipse((cx - 4 + lean, ty + 3, cx + 6 + lean, ty + 14), fill=trim)
        # Teal neck scarf
        d.rectangle((cx - 9 + lean, ty - 1, cx + 9 + lean, ty + 4), fill=acc)
    elif kind == "frog":
        d.ellipse((cx - 5 + lean, ty + 3, cx + 7 + lean, ty + 14), fill=hx("#fef9c3"))
        d.rectangle((cx - 9 + lean, ty + 11, cx + 9 + lean, ty + 14), fill=acc)
    elif kind == "astro":
        d.rectangle((cx - 5 + lean, ty + 4, cx + 6 + lean, ty + 10), fill=trim)
        d.rectangle((cx - 3 + lean, ty + 5, cx + 1 + lean, ty + 9), fill=hx("#ef4444"))
        d.rectangle((cx + 2 + lean, ty + 5, cx + 5 + lean, ty + 9), fill=acc)

    # Front leg
    rx, ry = cx + leg_r[0], 50 + leg_r[1]
    shade_rect(d, (rx - 3, ty + 12, rx + 4, ry + 4), body, 2)
    shade_rect(d, (rx - 4, ry + 2, rx + 7, ry + 8), shoe, 2)
    d.line((rx - 3, ry + 7, rx + 6, ry + 7), fill=hx("#f8fafc"))

    # Head
    hx_c = cx + lean
    head_fill = body if kind in ("fox", "frog") else skin
    shade_ellipse(d, (hx_c - 12, hy - 12, hx_c + 12, hy + 12), head_fill)
    _draw_hero_headgear(d, kind, hx_c, hy, body, acc, trim, hair, happy)
    _draw_hero_face(d, kind, hx_c + 2, hy + 1, happy=happy, slide=False)

    # Front arm + weapon/shield/prop
    fx, fy = cx + arm_r[0] + lean, ty + 4 + arm_r[1]
    shade_ellipse(d, (fx - 4, fy - 4, fx + 4, fy + 4), trim if kind == "astro" else (skin if kind == "runner" else body))
    if kind == "knight":
        # Glowing crystal buckler shield
        shade_rect(d, (fx + 1, fy - 6, fx + 10, fy + 6), acc, 3)
        d.line((fx + 5, fy - 4, fx + 5, fy + 4), fill=hx("#ffffff"))
        d.line((fx + 3, fy, fx + 8, fy), fill=hx("#ffffff"))
    elif kind == "mage":
        # Golden horseshoe magnet charm
        d.arc((fx + 1, fy - 7, fx + 11, fy + 3), start=180, end=0, fill=hx("#ef4444"), width=3)
        d.line((fx + 2, fy - 2, fx + 2, fy + 3), fill=hx("#e2e8f0"), width=2)
        d.line((fx + 10, fy - 2, fx + 10, fy + 3), fill=hx("#38bdf8"), width=2)

    if happy:
        draw_star(d, hx_c - 15, hy - 12, 4, 2, hx("#fde047"))
        draw_star(d, hx_c + 16, hy - 10, 4, 2, hx("#fef08a"))

    return apply_ink_outline(canvas)


def _draw_hero_headgear(d: ImageDraw.ImageDraw, kind: str, cx: int, cy: int, body, acc, trim, hair, happy: bool) -> None:
    if kind == "runner":
        d.pieslice((cx - 12, cy - 13, cx + 12, cy + 4), 175, 365, fill=hair)
        d.polygon([(cx - 11, cy - 8), (cx - 6, cy - 16), (cx - 1, cy - 10)], fill=hair)
        d.polygon([(cx - 3, cy - 11), (cx + 4, cy - 17), (cx + 8, cy - 9)], fill=hair)
        # Headband
        d.rectangle((cx - 11, cy - 6, cx + 11, cy - 2), fill=acc)
        d.rectangle((cx + 3, cy - 6, cx + 8, cy - 2), fill=trim)
    elif kind == "fox":
        # Tall pointed ears
        d.polygon([(cx - 10, cy - 6), (cx - 13, cy - 20), (cx - 3, cy - 11)], fill=body)
        d.polygon([(cx - 9, cy - 8), (cx - 11, cy - 16), (cx - 5, cy - 11)], fill=hx("#fb923c"))
        d.polygon([(cx + 2, cy - 11), (cx + 10, cy - 20), (cx + 11, cy - 6)], fill=body)
        d.polygon([(cx + 4, cy - 10), (cx + 8, cy - 16), (cx + 9, cy - 8)], fill=hx("#fb923c"))
        # Cream cheeks
        d.ellipse((cx - 10, cy + 1, cx - 2, cy + 9), fill=trim)
        d.ellipse((cx + 3, cy + 1, cx + 11, cy + 9), fill=trim)
    elif kind == "frog":
        # Big frog eye bumps on crown
        shade_ellipse(d, (cx - 9, cy - 17, cx - 1, cy - 8), body)
        shade_ellipse(d, (cx + 2, cy - 17, cx + 10, cy - 8), body)
        d.ellipse((cx - 7, cy - 15, cx - 2, cy - 10), fill=hx("#ffffff"))
        d.ellipse((cx + 4, cy - 15, cx + 9, cy - 10), fill=hx("#ffffff"))
        d.rectangle((cx - 4, cy - 13, cx - 3, cy - 11), fill=INK)
        d.rectangle((cx + 6, cy - 13, cx + 7, cy - 11), fill=INK)
        # Orange headband
        d.rectangle((cx - 11, cy - 6, cx + 11, cy - 3), fill=acc)
    elif kind == "knight":
        # Steel visor helmet + plume
        d.pieslice((cx - 13, cy - 13, cx + 13, cy + 6), 170, 370, fill=hx("#cbd5e1"))
        d.rectangle((cx - 6, cy - 19, cx + 4, cy - 12), fill=acc)
        d.polygon([(cx - 12, cy - 17), (cx - 4, cy - 19), (cx - 4, cy - 12), (cx - 14, cy - 12)], fill=hx("#38bdf8"))
        d.rectangle((cx - 3, cy - 4, cx + 12, cy + 2), fill=hx("#1e293b"))
        d.rectangle((cx + 1, cy - 3, cx + 9, cy), fill=hx("#7dd3fc"))
    elif kind == "mage":
        # Tall starry wizard hat
        d.ellipse((cx - 15, cy - 8, cx + 15, cy - 2), fill=hair)
        d.polygon([(cx - 11, cy - 6), (cx + 11, cy - 6), (cx - 3, cy - 22)], fill=hair)
        d.rectangle((cx - 10, cy - 8, cx + 10, cy - 5), fill=hx("#facc15"))
        draw_star(d, cx - 1, cy - 12, 3.5, 1.5, hx("#fde047"))
    elif kind == "astro":
        # Glossy bubble helmet shell & visor
        shade_ellipse(d, (cx - 13, cy - 13, cx + 13, cy + 12), hx("#f8fafc"))
        shade_ellipse(d, (cx - 7, cy - 8, cx + 11, cy + 8), hx("#0f172a"))
        d.ellipse((cx - 4, cy - 6, cx + 3, cy - 1), fill=hx("#38bdf8"))
        d.rectangle((cx + 1, cy - 5, cx + 3, cy - 3), fill=hx("#ffffff"))


def _draw_hero_face(d: ImageDraw.ImageDraw, kind: str, fx: int, fy: int, happy: bool, slide: bool) -> None:
    if kind in ("knight", "astro", "frog"):
        if kind == "frog":
            d.ellipse((fx - 7, fy + 2, fx - 4, fy + 5), fill=hx("#fb7185"))
            d.ellipse((fx + 5, fy + 2, fx + 8, fy + 5), fill=hx("#fb7185"))
            d.arc((fx - 4, fy + 1, fx + 5, fy + 7), 10, 170, fill=INK, width=1)
        return
    if happy:
        d.arc((fx - 5, fy - 3, fx - 1, fy + 1), 190, 350, fill=INK, width=2)
        d.arc((fx + 2, fy - 3, fx + 6, fy + 1), 190, 350, fill=INK, width=2)
        d.pieslice((fx - 2, fy + 2, fx + 4, fy + 7), 0, 180, fill=hx("#f43f5e"))
    else:
        # Expressive eyes + white catchlight
        d.rectangle((fx - 4, fy - 3, fx - 1, fy + 2), fill=INK)
        d.rectangle((fx + 2, fy - 3, fx + 5, fy + 2), fill=INK)
        d.point((fx - 4, fy - 3), fill=hx("#ffffff"))
        d.point((fx + 2, fy - 3), fill=hx("#ffffff"))
        # Warm blush
        d.rectangle((fx - 7, fy + 2, fx - 5, fy + 3), fill=hx("#fb7185", 200))
        d.rectangle((fx + 5, fy + 2, fx + 7, fy + 3), fill=hx("#fb7185", 200))
        if slide:
            d.line((fx - 1, fy + 5, fx + 3, fy + 5), fill=INK)
        else:
            d.arc((fx - 2, fy + 2, fx + 4, fy + 6), 10, 170, fill=INK)


def generate_heroes() -> None:
    states = ["idle", "run0", "run1", "run2", "jump", "slide", "dash", "happy"]
    for hero_id, spec in HERO_SPECS.items():
        sheet = Image.new("RGBA", (512, 64), (0, 0, 0, 0))
        for idx, st in enumerate(states):
            frame = draw_hero_frame(spec, st)
            sheet.alpha_composite(frame, (idx * 64, 0))
        save_png(sheet, OUT_ROOT / "heroes" / f"{hero_id}.png")


# ---------------------------------------------------------------------------
# 2. BIOME PARALLAX SETS (sky 320x180, far 320x120, mid 320x120, landmark 128x128, track 128x48)
# ---------------------------------------------------------------------------

BIOME_SPECS = {
    "windmill_meadow": {
        "sky_top": hx("#38bdf8"), "sky_mid": hx("#bae6fd"), "sun": hx("#fef08a"),
        "far": hx("#4ade80"), "far2": hx("#22c55e"),
        "mid": hx("#16a34a"), "mid_acc": hx("#fef08a"),
        "track_a": hx("#84cc16"), "track_b": hx("#65a30d"), "track_edge": hx("#3f6212"),
    },
    "luminous_mushroom": {
        "sky_top": hx("#1e1b4b"), "sky_mid": hx("#3730a3"), "sun": hx("#2dd4bf"),
        "far": hx("#312e81"), "far2": hx("#4338ca"),
        "mid": hx("#4c1d95"), "mid_acc": hx("#2dd4bf"),
        "track_a": hx("#334155"), "track_b": hx("#27354a"), "track_edge": hx("#6366f1"),
    },
    "sun_pyramid": {
        "sky_top": hx("#f59e0b"), "sky_mid": hx("#fde68a"), "sun": hx("#fef9c3"),
        "far": hx("#d97706"), "far2": hx("#b45309"),
        "mid": hx("#ca8a04"), "mid_acc": hx("#fef3c7"),
        "track_a": hx("#d97706"), "track_b": hx("#b45309"), "track_edge": hx("#78350f"),
    },
    "crystal_glacier": {
        "sky_top": hx("#0ea5e9"), "sky_mid": hx("#e0f2fe"), "sun": hx("#ffffff"),
        "far": hx("#7dd3fc"), "far2": hx("#38bdf8"),
        "mid": hx("#0284c7"), "mid_acc": hx("#e0f2fe"),
        "track_a": hx("#7dd3fc"), "track_b": hx("#38bdf8"), "track_edge": hx("#0369a1"),
    },
    "molten_caldera": {
        "sky_top": hx("#450a0a"), "sky_mid": hx("#991b1b"), "sun": hx("#fb923c"),
        "far": hx("#3b1d1d"), "far2": hx("#291515"),
        "mid": hx("#1c1917"), "mid_acc": hx("#f97316"),
        "track_a": hx("#292524"), "track_b": hx("#3b2f2f"), "track_edge": hx("#f97316"),
    },
    "starlight_cosmos": {
        "sky_top": hx("#020617"), "sky_mid": hx("#1e1b4b"), "sun": hx("#fde047"),
        "far": hx("#172554"), "far2": hx("#312e81"),
        "mid": hx("#1e293b"), "mid_acc": hx("#a855f7"),
        "track_a": hx("#1e293b"), "track_b": hx("#252f4f"), "track_edge": hx("#a855f7"),
    },
}


def generate_biomes() -> None:
    rng = random.Random(202603)
    for bid, sp in BIOME_SPECS.items():
        # Sky (320x180 opaque RGB, tileable horizontally)
        sky = Image.new("RGB", (320, 180))
        sd = ImageDraw.Draw(sky)
        t_c, m_c = sp["sky_top"][:3], sp["sky_mid"][:3]
        for y in range(180):
            # Subtle 2px stepped band gradient for Hi-bit feel
            step_y = (y // 3) * 3
            f = step_y / 179.0
            col = (
                int(t_c[0] + (m_c[0] - t_c[0]) * f),
                int(t_c[1] + (m_c[1] - t_c[1]) * f),
                int(t_c[2] + (m_c[2] - t_c[2]) * f),
            )
            sd.line((0, y, 319, y), fill=col)

        sun_c = sp["sun"][:3]
        if bid in ("luminous_mushroom", "starlight_cosmos"):
            for _ in range(42):
                sx = rng.randrange(0, 320)
                sy = rng.randrange(4, 130)
                r = 1 if rng.random() < 0.78 else 2
                sc = (255, 255, 240) if rng.random() < 0.7 else sun_c
                sd.ellipse((sx - r, sy - r, sx + r, sy + r), fill=sc)
            sd.ellipse((220, 18, 256, 54), fill=sun_c)
            if bid == "luminous_mushroom":
                sd.ellipse((230, 16, 260, 48), fill=t_c)
        else:
            # Radiant sun halo + layered pixel clouds
            sd.ellipse((212, 12, 272, 72), fill=(min(255, m_c[0] + 22), min(255, m_c[1] + 22), min(255, m_c[2] + 15)))
            sd.ellipse((224, 24, 260, 60), fill=sun_c)
            for cx, cy, cw in ((40, 38, 26), (138, 56, 20), (290, 42, 22)):
                cloud_c = (255, 250, 240) if bid != "molten_caldera" else (127, 29, 29)
                for ox in (0, 320, -320):
                    sd.ellipse((cx + ox - cw, cy - 8, cx + ox + cw, cy + 8), fill=cloud_c)
                    sd.ellipse((cx + ox - cw // 2, cy - 15, cx + ox + cw // 2, cy + 4), fill=cloud_c)
        save_png(sky, OUT_ROOT / "biomes" / f"{bid}_sky.png")

        # Far parallax (320x120 RGBA, seamless horizontal wave)
        far = Image.new("RGBA", (320, 120), (0, 0, 0, 0))
        fd = ImageDraw.Draw(far)
        for x in range(320):
            ang = x * (2 * math.pi / 320.0)
            if bid in ("crystal_glacier", "molten_caldera"):
                # Sharp mountain peaks
                h1 = int(52 + abs(math.sin(ang * 2)) * 28 + abs(math.sin(ang * 5 + 1.0)) * 14)
                h2 = int(68 + abs(math.sin(ang * 3 + 0.6)) * 22)
            elif bid == "sun_pyramid":
                h1 = int(64 + math.sin(ang * 2) * 14 + math.sin(ang * 4) * 5)
                h2 = int(80 + math.sin(ang * 3 + 1.2) * 10)
            else:
                h1 = int(58 + math.sin(ang * 2) * 16 + math.cos(ang * 4) * 8)
                h2 = int(76 + math.sin(ang * 3 + 1.4) * 12)
            fd.line((x, h1, x, 119), fill=sp["far"])
            fd.line((x, h2, x, 119), fill=sp["far2"])
            if bid == "crystal_glacier" and h1 < 68:
                fd.line((x, h1, x, h1 + 6), fill=hx("#e0f2fe"))
            elif bid == "molten_caldera" and h1 < 62:
                fd.line((x, h1, x, h1 + 3), fill=hx("#fb923c"))
        save_png(far, OUT_ROOT / "biomes" / f"{bid}_far.png")

        # Mid parallax (320x120 RGBA, seamless scenic silhouettes)
        mid = Image.new("RGBA", (320, 120), (0, 0, 0, 0))
        md = ImageDraw.Draw(mid)
        md.rectangle((0, 102, 320, 119), fill=sp["mid"])
        if bid == "windmill_meadow":
            for px in (24, 96, 178, 256):
                shade_ellipse(md, (px - 14, 70, px + 14, 102), sp["mid"])
                md.rectangle((px - 3, 94, px + 3, 106), fill=hx("#78350f"))
                md.ellipse((px - 8, 74, px - 2, 82), fill=shade(sp["mid"], 1.28))
            for fx in range(0, 320, 16):
                md.rectangle((fx + 6, 94, fx + 9, 108), fill=hx("#fef3c7"))
                md.rectangle((fx, 98, fx + 15, 100), fill=hx("#fde68a"))
        elif bid == "luminous_mushroom":
            for px, sc in ((32, 18), (112, 24), (200, 16), (276, 22)):
                md.rectangle((px - 4, 102 - sc, px + 4, 106), fill=hx("#cbd5e1"))
                md.pieslice((px - sc, 102 - sc - sc // 2, px + sc, 108 - sc // 2), 180, 360, fill=sp["mid"])
                md.ellipse((px - sc // 2, 102 - sc - sc // 4, px - sc // 4, 102 - sc + 1), fill=sp["mid_acc"])
                md.ellipse((px + sc // 5, 102 - sc - sc // 5, px + sc // 2, 102 - sc + 2), fill=hx("#f472b6"))
        elif bid == "sun_pyramid":
            for px, pw in ((40, 28), (148, 38), (260, 32)):
                md.polygon([(px - pw, 104), (px + pw, 104), (px, 104 - pw)], fill=sp["mid"])
                md.polygon([(px, 104 - pw), (px + pw, 104), (px, 104)], fill=shade(sp["mid"], 0.80))
                md.polygon([(px - pw // 4, 104 - pw * 3 // 4), (px + pw // 4, 104 - pw * 3 // 4), (px, 104 - pw)], fill=sp["mid_acc"])
        elif bid == "crystal_glacier":
            for px, ch in ((28, 34), (92, 46), (170, 38), (242, 50), (300, 30)):
                md.polygon([(px - 10, 104), (px + 10, 104), (px, 104 - ch)], fill=sp["mid"])
                md.polygon([(px - 10, 104), (px, 104), (px, 104 - ch)], fill=sp["mid_acc"])
        elif bid == "molten_caldera":
            for px in (44, 144, 244):
                md.polygon([(px - 22, 104), (px + 22, 104), (px + 10, 68), (px - 10, 68)], fill=sp["mid"])
                md.rectangle((px - 8, 66, px + 8, 71), fill=sp["mid_acc"])
                md.rectangle((px - 3, 71, px + 2, 104), fill=hx("#fb923c"))
        else:
            for px, r in ((46, 12), (146, 18), (262, 14)):
                md.ellipse((px - r, 82 - r, px + r, 82 + r), fill=hx("#312e81"))
                md.arc((px - r - 8, 82 - r // 3, px + r + 8, 82 + r // 3), 0, 180, fill=sp["mid_acc"], width=2)
                draw_star(md, px + r + 14, 62, 4, 1.5, hx("#fde047"))
        save_png(mid, OUT_ROOT / "biomes" / f"{bid}_mid.png")

        # Iconic Landmark (128x128 RGBA)
        lm = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lm)
        _draw_landmark(ld, bid, sp)
        lm = apply_ink_outline(lm)
        save_png(lm, OUT_ROOT / "biomes" / f"{bid}_landmark.png")

        # Track surface strip (128x48 RGBA with 2px alpha bevel edge so tufts/rivets read cleanly)
        tr = Image.new("RGBA", (128, 48), (0, 0, 0, 0))
        td = ImageDraw.Draw(tr)
        td.rectangle((0, 3, 127, 44), fill=sp["track_a"])
        td.rectangle((0, 22, 127, 44), fill=sp["track_b"])
        td.rectangle((0, 2, 127, 6), fill=sp["track_edge"])
        td.rectangle((0, 42, 127, 45), fill=sp["track_edge"])
        # Top specular & rhythmic ground storytelling detail
        for x in range(0, 128, 16):
            td.rectangle((x + 2, 8, x + 10, 10), fill=shade(sp["track_a"], 1.24))
            td.ellipse((x + 6, 26, x + 10, 30), fill=shade(sp["track_b"], 0.80))
            if bid == "windmill_meadow":
                td.polygon([(x + 3, 3), (x + 5, 0), (x + 7, 3)], fill=hx("#4ade80"))
                td.ellipse((x + 9, 14, x + 12, 17), fill=hx("#fef08a"))
            elif bid == "luminous_mushroom":
                td.ellipse((x + 4, 15, x + 8, 19), fill=hx("#2dd4bf"))
                td.ellipse((x + 11, 33, x + 14, 36), fill=hx("#f472b6"))
            elif bid == "sun_pyramid":
                td.rectangle((x + 4, 2, x + 12, 5), fill=hx("#fef3c7"))
            elif bid == "crystal_glacier":
                td.line((x + 2, 11, x + 10, 19), fill=hx("#ffffff", 180))
                td.polygon([(x + 6, 3), (x + 8, 0), (x + 10, 3)], fill=hx("#e0f2fe"))
            elif bid == "molten_caldera":
                td.rectangle((x + 3, 2, x + 11, 4), fill=hx("#fbbf24"))
                td.line((x + 4, 24, x + 12, 34), fill=hx("#f97316", 190))
            else:
                draw_star(td, x + 8, 16, 2.5, 1.0, hx("#fde047", 200))
                td.rectangle((x, 42, x + 15, 44), fill=hx("#c084fc"))
        save_png(tr, OUT_ROOT / "biomes" / f"{bid}_track.png")


def _draw_landmark(d: ImageDraw.ImageDraw, bid: str, sp: dict) -> None:
    if bid == "windmill_meadow":
        # Stone cottage windmill base + arched door + grass mound
        d.ellipse((32, 108, 96, 122), fill=hx("#15803d"))
        d.polygon([(46, 114), (82, 114), (74, 48), (54, 48)], fill=hx("#fef3c7"))
        d.polygon([(64, 48), (74, 48), (82, 114), (64, 114)], fill=hx("#fde68a"))
        d.polygon([(48, 48), (80, 48), (64, 28)], fill=hx("#b45309"))
        d.polygon([(64, 28), (80, 48), (64, 48)], fill=hx("#92400e"))
        d.rectangle((58, 92, 70, 114), fill=hx("#78350f"))
        d.ellipse((58, 86, 70, 98), fill=hx("#78350f"))
        d.ellipse((58, 64, 70, 76), fill=hx("#38bdf8"))
        d.line((64, 64, 64, 76), fill=hx("#fef3c7"), width=2)
        d.line((58, 70, 70, 70), fill=hx("#fef3c7"), width=2)
        # 4 big latticed wooden Windmill Sails
        cx, cy = 64, 52
        for ang in (0.42, 0.42 + math.pi / 2, 0.42 + math.pi, 0.42 + 3 * math.pi / 2):
            ex, ey = int(cx + math.cos(ang) * 52), int(cy + math.sin(ang) * 52)
            px, py = int(-math.sin(ang) * 12), int(math.cos(ang) * 12)
            d.polygon([(cx + px // 4, cy + py // 4), (ex, ey), (ex + px, ey + py), (cx + px, cy + py)], fill=hx("#fef9c3"))
            d.line((cx, cy, ex, ey), fill=hx("#78350f"), width=3)
            for t in (0.35, 0.65):
                mx, my = int(cx + (ex - cx) * t), int(cy + (ey - cy) * t)
                d.line((mx, my, mx + px, my + py), fill=hx("#b45309"), width=2)
        shade_ellipse(d, (57, 45, 71, 59), hx("#facc15"))
    elif bid == "luminous_mushroom":
        # Moss mound + flared mushroom stem + glowing gills & cap spots
        d.ellipse((24, 106, 104, 122), fill=hx("#1e1b4b"))
        d.polygon([(52, 62), (76, 62), (82, 114), (46, 114)], fill=hx("#cbd5e1"))
        d.polygon([(64, 62), (76, 62), (82, 114), (64, 114)], fill=hx("#94a3b8"))
        d.rectangle((59, 90, 69, 114), fill=hx("#0d9488"))
        d.ellipse((59, 85, 69, 95), fill=hx("#2dd4bf"))
        # Soft glowing underside gills
        d.ellipse((18, 56, 110, 76), fill=hx("#4c1d95"))
        d.ellipse((26, 60, 102, 74), fill=hx("#2dd4bf"))
        # Sculpted spotted cap
        d.pieslice((14, 18, 114, 96), 180, 360, fill=hx("#7c3aed"))
        d.pieslice((18, 22, 92, 86), 185, 310, fill=hx("#a855f7"))
        d.ellipse((26, 36, 44, 52), fill=hx("#2dd4bf"))
        d.ellipse((60, 26, 78, 42), fill=hx("#f472b6"))
        d.ellipse((86, 42, 100, 56), fill=hx("#fef08a"))
        draw_star(d, 20, 28, 5, 2, hx("#67e8f9"))
        draw_star(d, 108, 26, 5, 2, hx("#fef08a"))
    elif bid == "sun_pyramid":
        d.ellipse((8, 108, 120, 120), fill=hx("#92400e"))
        d.polygon([(12, 114), (116, 114), (64, 22)], fill=hx("#f59e0b"))
        d.polygon([(64, 22), (116, 114), (64, 114)], fill=hx("#b45309"))
        for y in range(40, 110, 14):
            half = int((y - 22) * 52 / 92)
            d.line((64 - half, y, 64 + half, y), fill=hx("#78350f"), width=2)
        # Central grand staircase
        d.polygon([(54, 114), (74, 114), (69, 48), (59, 48)], fill=hx("#d97706"))
        for y in range(52, 112, 6):
            d.line((56, y, 72, y), fill=hx("#fef3c7"), width=1)
        # Glowing golden capstone
        d.polygon([(51, 46), (77, 46), (64, 22)], fill=hx("#fef08a"))
        draw_star(d, 64, 16, 11, 4, hx("#fef9c3"))
    elif bid == "crystal_glacier":
        # Faceted sparkling ice arch with hanging icicles
        d.polygon([(14, 116), (42, 116), (48, 42), (24, 58)], fill=hx("#0284c7"))
        d.polygon([(14, 116), (28, 116), (38, 48), (24, 58)], fill=hx("#7dd3fc"))
        d.polygon([(86, 116), (114, 116), (104, 58), (80, 42)], fill=hx("#0369a1"))
        d.polygon([(86, 116), (98, 116), (94, 52), (80, 42)], fill=hx("#38bdf8"))
        d.polygon([(20, 60), (64, 18), (108, 60), (80, 56), (64, 38), (48, 56)], fill=hx("#e0f2fe"))
        d.polygon([(64, 18), (108, 60), (80, 56), (64, 38)], fill=hx("#bae6fd"))
        for ix, ih in ((48, 72), (61, 80), (74, 68)):
            d.polygon([(ix - 5, 48), (ix + 5, 48), (ix, ih)], fill=hx("#e0f2fe"))
        draw_star(d, 64, 20, 8, 3, hx("#ffffff"))
        draw_star(d, 26, 36, 5, 2, hx("#e0f2fe"))
    elif bid == "molten_caldera":
        # Jagged dark basalt mountain + branching lava rivers + billowing plume
        d.polygon([(10, 118), (118, 118), (94, 66), (82, 38), (46, 38), (32, 68)], fill=hx("#292524"))
        d.polygon([(64, 38), (82, 38), (94, 66), (118, 118), (64, 118)], fill=hx("#1c1917"))
        d.polygon([(46, 38), (82, 38), (74, 48), (54, 48)], fill=hx("#fbbf24"))
        d.polygon([(52, 42), (64, 44), (72, 76), (62, 110), (54, 72)], fill=hx("#f97316"))
        d.polygon([(56, 44), (62, 44), (64, 92)], fill=hx("#fde047"))
        d.polygon([(38, 64), (48, 62), (44, 112), (34, 96)], fill=hx("#ef4444"))
        # Layered volcanic smoke & spark embers
        shade_ellipse(d, (46, 22, 82, 40), hx("#7f1d1d"))
        shade_ellipse(d, (38, 10, 68, 30), hx("#991b1b"))
        shade_ellipse(d, (60, 8, 86, 26), hx("#ea580c"))
        draw_star(d, 34, 18, 4, 1.5, hx("#fde047"))
        draw_star(d, 92, 16, 4, 1.5, hx("#fbbf24"))
    else:
        # Ringed cosmic planet with subtle crescent highlight & twin moons
        d.arc((8, 52, 120, 86), 180, 360, fill=hx("#c084fc"), width=7)
        shade_ellipse(d, (32, 32, 96, 96), hx("#4338ca"))
        d.ellipse((42, 42, 62, 60), fill=hx("#38bdf8"))
        d.ellipse((68, 64, 86, 80), fill=hx("#a855f7"))
        d.ellipse((38, 70, 52, 82), fill=hx("#6366f1"))
        d.arc((8, 52, 120, 86), 0, 180, fill=hx("#fde047"), width=7)
        shade_ellipse(d, (96, 22, 112, 38), hx("#bae6fd"))
        draw_star(d, 22, 24, 7, 3, hx("#fef08a"))
        draw_star(d, 106, 96, 5, 2, hx("#e0f2fe"))


# ---------------------------------------------------------------------------
# 3. 12 OBSTACLES (64x64 RGBA)
# ---------------------------------------------------------------------------

def generate_obstacles() -> None:
    def make(name: str, fn) -> None:
        img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
        fn(ImageDraw.Draw(img))
        save_png(apply_ink_outline(img), OUT_ROOT / "obstacles" / f"{name}.png")

    def hay_bale(d):
        shade_ellipse(d, (10, 26, 54, 58), hx("#eab308"))
        shade_rect(d, (12, 28, 52, 56), hx("#facc15"), 6)
        d.line((12, 36, 52, 36), fill=hx("#b45309"), width=3)
        d.line((12, 48, 52, 48), fill=hx("#b45309"), width=3)
        d.line((18, 30, 26, 33), fill=hx("#fef9c3"), width=2)
        d.line((36, 40, 46, 43), fill=hx("#fef9c3"), width=2)
        d.line((20, 51, 30, 53), fill=hx("#a16207"), width=2)

    def windmill_beam(d):
        # Overhead timber beam leaving clear bottom slide gap (y=36..64)
        d.rectangle((10, 0, 14, 14), fill=hx("#475569"))
        d.rectangle((50, 0, 54, 14), fill=hx("#475569"))
        shade_rect(d, (4, 12, 60, 34), hx("#b45309"), 3)
        d.rectangle((8, 16, 56, 20), fill=hx("#d97706"))
        d.rectangle((6, 28, 58, 32), fill=hx("#facc15"))
        for rx in (12, 24, 36, 48):
            d.polygon([(rx, 28), (rx + 6, 28), (rx + 3, 33)], fill=hx("#1e293b"))

    def spore_trampoline(d):
        shade_rect(d, (22, 42, 42, 60), hx("#e2e8f0"), 4)
        d.pieslice((6, 20, 58, 54), 180, 360, fill=hx("#2dd4bf"))
        d.ellipse((14, 28, 24, 36), fill=hx("#fef9c3"))
        d.ellipse((34, 25, 44, 33), fill=hx("#ffffff"))
        d.rectangle((10, 37, 54, 41), fill=hx("#0f766e"))
        draw_star(d, 14, 18, 4, 2, hx("#fef08a"))
        draw_star(d, 50, 16, 4, 2, hx("#67e8f9"))

    def hanging_vine(d):
        shade_rect(d, (4, 2, 60, 18), hx("#15803d"), 5)
        for vx, vh in ((10, 35), (22, 32), (34, 36), (48, 33)):
            d.rectangle((vx, 10, vx + 5, vh), fill=hx("#10b981"))
            d.ellipse((vx - 2, vh - 8, vx + 7, vh), fill=hx("#2dd4bf"))
        d.ellipse((16, 8, 22, 14), fill=hx("#f472b6"))
        d.ellipse((40, 10, 46, 16), fill=hx("#fef08a"))

    def quicksand_pit(d):
        shade_ellipse(d, (4, 42, 60, 60), hx("#b45309"))
        d.ellipse((10, 45, 54, 57), fill=hx("#d97706"))
        d.ellipse((18, 48, 46, 55), fill=hx("#92400e"))
        d.ellipse((24, 50, 40, 54), fill=hx("#78350f"))
        d.arc((12, 44, 52, 58), 200, 340, fill=hx("#fde68a"), width=2)

    def sandstone_pillar(d):
        shade_rect(d, (16, 8, 48, 60), hx("#d97706"), 3)
        shade_rect(d, (12, 8, 52, 16), hx("#fbbf24"), 2)
        shade_rect(d, (12, 52, 52, 60), hx("#b45309"), 2)
        # Bright fracture cracks signalling dash-breakable
        d.line((20, 20, 34, 34), fill=hx("#fef9c3"), width=3)
        d.line((34, 34, 26, 46), fill=hx("#67e8f9"), width=2)
        d.line((34, 34, 44, 42), fill=hx("#ffffff"), width=2)

    def icicle_overhang(d):
        shade_rect(d, (4, 2, 60, 16), hx("#38bdf8"), 3)
        for ix, ih in ((10, 36), (22, 30), (34, 38), (46, 32)):
            d.polygon([(ix - 4, 14), (ix + 8, 14), (ix + 2, ih)], fill=hx("#e0f2fe"))
            d.polygon([(ix + 2, 14), (ix + 8, 14), (ix + 2, ih)], fill=hx("#7dd3fc"))

    def frozen_crate(d):
        shade_rect(d, (12, 18, 52, 58), hx("#38bdf8"), 4)
        shade_rect(d, (16, 22, 48, 54), hx("#7dd3fc"), 2)
        d.line((18, 22, 36, 40), fill=hx("#ffffff"), width=3)
        d.line((36, 40, 24, 52), fill=hx("#e0f2fe"), width=2)
        d.line((36, 40, 46, 48), fill=hx("#ffffff"), width=2)
        draw_star(d, 22, 28, 3.5, 1.5, hx("#ffffff"))

    def magma_vent(d):
        d.polygon([(10, 60), (54, 60), (46, 40), (18, 40)], fill=hx("#292524"))
        d.ellipse((18, 36, 46, 45), fill=hx("#ef4444"))
        # Rising lava geyser tongue
        d.polygon([(22, 40), (42, 40), (38, 18), (32, 26), (26, 16)], fill=hx("#f97316"))
        d.polygon([(26, 40), (38, 40), (34, 24), (29, 28)], fill=hx("#fde047"))

    def ember_bar(d):
        d.rectangle((12, 0, 16, 14), fill=hx("#292524"))
        d.rectangle((48, 0, 52, 14), fill=hx("#292524"))
        shade_rect(d, (4, 14, 60, 32), hx("#ef4444"), 5)
        d.rectangle((8, 19, 56, 27), fill=hx("#fbbf24"))
        d.ellipse((14, 30, 18, 36), fill=hx("#f97316"))
        d.ellipse((42, 30, 46, 36), fill=hx("#fde047"))

    def laser_gate(d):
        shade_rect(d, (4, 4, 16, 36), hx("#334155"), 3)
        shade_rect(d, (48, 4, 60, 36), hx("#334155"), 3)
        d.rectangle((14, 14, 50, 26), fill=hx("#f43f5e"))
        d.rectangle((14, 18, 50, 22), fill=hx("#fef08a"))
        d.ellipse((6, 14, 14, 26), fill=hx("#fb7185"))
        d.ellipse((50, 14, 58, 26), fill=hx("#fb7185"))

    def meteor_roller(d):
        # Trailing cosmic fire
        d.polygon([(36, 26), (62, 20), (54, 36), (60, 50), (34, 54)], fill=hx("#a855f7"))
        d.polygon([(38, 32), (56, 30), (50, 42), (38, 48)], fill=hx("#fde047"))
        shade_ellipse(d, (10, 24, 46, 58), hx("#475569"))
        d.ellipse((18, 32, 26, 40), fill=hx("#334155"))
        d.ellipse((30, 42, 36, 48), fill=hx("#334155"))
        d.ellipse((16, 28, 22, 33), fill=hx("#94a3b8"))

    for name, fn in (
        ("hay_bale", hay_bale),
        ("windmill_beam", windmill_beam),
        ("spore_trampoline", spore_trampoline),
        ("hanging_vine", hanging_vine),
        ("quicksand_pit", quicksand_pit),
        ("sandstone_pillar", sandstone_pillar),
        ("icicle_overhang", icicle_overhang),
        ("frozen_crate", frozen_crate),
        ("magma_vent", magma_vent),
        ("ember_bar", ember_bar),
        ("laser_gate", laser_gate),
        ("meteor_roller", meteor_roller),
    ):
        make(name, fn)


# ---------------------------------------------------------------------------
# 4. 6 ANIMATED BOSSES (256x128 = 2 frames of 128x128 RGBA)
# ---------------------------------------------------------------------------

def draw_boss_frame(boss_id: str, charge: bool) -> Image.Image:
    img = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bob = -4 if charge else 0
    glow = hx("#fef08a") if charge else hx("#38bdf8")

    if boss_id == "gale_mill_guardian":
        # Massive sweeping wooden windmill sails behind golem
        cx, cy = 64, 60 + bob
        base_a = 0.65 if charge else 0.25
        for k in range(4):
            ang = base_a + k * math.pi / 2
            ex, ey = int(cx + math.cos(ang) * 58), int(cy + math.sin(ang) * 58)
            px, py = int(-math.sin(ang) * 14), int(math.cos(ang) * 14)
            d.polygon([(cx, cy), (ex, ey), (ex + px, ey + py), (cx + px // 2, cy + py // 2)], fill=hx("#fef3c7"))
            d.line((cx, cy, ex, ey), fill=hx("#78350f"), width=4)
        # Armored timber body + stone belt + big blocky fists
        shade_rect(d, (36, 32 + bob, 92, 106 + bob), hx("#b45309"), 10)
        shade_rect(d, (42, 38 + bob, 86, 86 + bob), hx("#d97706"), 8)
        d.rectangle((36, 82 + bob, 92, 92 + bob), fill=hx("#64748b"))
        d.rectangle((56, 80 + bob, 72, 94 + bob), fill=hx("#facc15"))
        # Glowing turbine eye core + angry brow plate
        d.ellipse((46, 48 + bob, 82, 78 + bob), fill=hx("#1e293b"))
        d.ellipse((52, 54 + bob, 76, 72 + bob), fill=glow)
        d.ellipse((58, 59 + bob, 70, 67 + bob), fill=hx("#ffffff"))
        d.polygon([(40, 44 + bob), (64, 52 + bob), (88, 44 + bob), (86, 38 + bob), (42, 38 + bob)], fill=hx("#78350f"))
        # Floating stone fists + conical roof helmet
        shade_rect(d, (12, 60 + bob, 32, 96 + bob), hx("#92400e"), 6)
        shade_rect(d, (96, 60 + bob, 116, 96 + bob), hx("#92400e"), 6)
        d.polygon([(34, 34 + bob), (64, 10 + bob), (94, 34 + bob)], fill=hx("#facc15"))
        d.line((38, 30 + bob, 90, 30 + bob), fill=hx("#b45309"), width=3)
    elif boss_id == "mycelium_math_king":
        # Royal cape + flared mushroom stem
        d.polygon([(34, 62 + bob), (94, 62 + bob), (108, 116 + bob), (20, 116 + bob)], fill=hx("#5b21b6"))
        shade_rect(d, (42, 62 + bob, 86, 114 + bob), hx("#e2e8f0"), 10)
        d.rectangle((42, 94 + bob, 86, 104 + bob), fill=hx("#facc15"))
        # Glowing gill rim + ornate spotted cap
        d.ellipse((14, 48 + bob, 114, 70 + bob), fill=hx("#2dd4bf"))
        d.pieslice((12, 16 + bob, 116, 86 + bob), 180, 360, fill=hx("#7c3aed"))
        d.ellipse((26, 32 + bob, 44, 48 + bob), fill=hx("#2dd4bf"))
        d.ellipse((84, 32 + bob, 102, 48 + bob), fill=hx("#f472b6"))
        d.ellipse((56, 24 + bob, 72, 38 + bob), fill=hx("#fef08a"))
        # Tall golden royal crown
        d.polygon([(44, 24 + bob), (48, 6 + bob), (56, 17 + bob), (64, 2 + bob), (72, 17 + bob), (80, 6 + bob), (84, 24 + bob)], fill=hx("#facc15"))
        # Regal moustache + expressive eyes + brows
        d.ellipse((47, 70 + bob, 59, 82 + bob), fill=INK)
        d.ellipse((69, 70 + bob, 81, 82 + bob), fill=INK)
        d.ellipse((50, 73 + bob, 56, 79 + bob), fill=glow)
        d.ellipse((72, 73 + bob, 78, 79 + bob), fill=glow)
        d.line((44, 66 + bob, 59, 71 + bob), fill=hx("#4c1d95"), width=3)
        d.line((84, 66 + bob, 69, 71 + bob), fill=hx("#4c1d95"), width=3)
        if charge:
            draw_star(d, 18, 64, 9, 3.5, hx("#2dd4bf"))
            draw_star(d, 110, 58, 9, 3.5, hx("#f472b6"))
    elif boss_id == "sphinx_of_equations":
        # Striped pharaoh nemes headdress + feathered wings
        d.polygon([(14, 38 + bob), (114, 38 + bob), (100, 106 + bob), (28, 106 + bob)], fill=hx("#0284c7"))
        for y in range(46, 98, 12):
            d.line((22, y + bob, 106, y + bob), fill=hx("#facc15"), width=4)
        shade_rect(d, (38, 32 + bob, 90, 96 + bob), hx("#fbbf24"), 10)
        # Golden pyramid crown + turquoise collar
        d.polygon([(46, 34 + bob), (64, 12 + bob), (82, 34 + bob)], fill=hx("#fef08a"))
        d.arc((36, 74 + bob, 92, 106 + bob), 10, 170, fill=hx("#2dd4bf"), width=7)
        d.rectangle((60, 82 + bob, 68, 106 + bob), fill=hx("#d97706"))
        # Fierce eyes + sculpted paws
        d.ellipse((45, 50 + bob, 59, 62 + bob), fill=INK)
        d.ellipse((69, 50 + bob, 83, 62 + bob), fill=INK)
        d.ellipse((49, 53 + bob, 55, 59 + bob), fill=hx("#f43f5e") if charge else hx("#fef08a"))
        d.ellipse((73, 53 + bob, 79, 59 + bob), fill=hx("#f43f5e") if charge else hx("#fef08a"))
        shade_rect(d, (20, 96 + bob, 52, 116 + bob), hx("#d97706"), 6)
        shade_rect(d, (76, 96 + bob, 108, 116 + bob), hx("#d97706"), 6)
        if charge:
            draw_star(d, 64, 12, 8, 3, hx("#fef9c3"))
    elif boss_id == "glacier_yeti":
        # Massive shaggy shoulders & arms
        shade_ellipse(d, (10, 44 + bob, 44, 102 + bob), hx("#bae6fd"))
        shade_ellipse(d, (84, 44 + bob, 118, 102 + bob), hx("#bae6fd"))
        shade_ellipse(d, (22, 26 + bob, 106, 114 + bob), hx("#e0f2fe"))
        shade_ellipse(d, (32, 40 + bob, 96, 104 + bob), hx("#38bdf8"))
        # Crystal horns
        d.polygon([(34, 34 + bob), (18, 8 + bob), (48, 24 + bob)], fill=hx("#7dd3fc"))
        d.polygon([(94, 34 + bob), (110, 8 + bob), (80, 24 + bob)], fill=hx("#7dd3fc"))
        # Expressive recessed dark face
        d.ellipse((40, 46 + bob, 88, 86 + bob), fill=hx("#0c4a6e"))
        d.ellipse((47, 54 + bob, 59, 66 + bob), fill=hx("#67e8f9") if not charge else hx("#fef08a"))
        d.ellipse((69, 54 + bob, 81, 66 + bob), fill=hx("#67e8f9") if not charge else hx("#fef08a"))
        d.line((44, 50 + bob, 60, 56 + bob), fill=hx("#e0f2fe"), width=3)
        d.line((84, 50 + bob, 68, 56 + bob), fill=hx("#e0f2fe"), width=3)
        if charge:
            d.rectangle((48, 72 + bob, 80, 83 + bob), fill=hx("#f8fafc"))
            d.line((54, 72 + bob, 54, 83 + bob), fill=hx("#0c4a6e"), width=2)
            d.line((64, 72 + bob, 64, 83 + bob), fill=hx("#0c4a6e"), width=2)
            d.line((74, 72 + bob, 74, 83 + bob), fill=hx("#0c4a6e"), width=2)
        else:
            d.line((52, 76 + bob, 76, 76 + bob), fill=hx("#f8fafc"), width=3)
    elif boss_id == "caldera_drake":
        # Wide spread bat-dragon wings with gold bone ribs
        wy = -10 if charge else 0
        d.polygon([(46, 56 + bob), (4, 18 + wy), (12, 78 + wy), (42, 82 + bob)], fill=hx("#991b1b"))
        d.polygon([(82, 56 + bob), (124, 18 + wy), (116, 78 + wy), (86, 82 + bob)], fill=hx("#991b1b"))
        d.line((44, 56 + bob, 6, 20 + wy), fill=hx("#facc15"), width=3)
        d.line((84, 56 + bob, 122, 20 + wy), fill=hx("#facc15"), width=3)
        # Spiked body + armored belly scales
        shade_ellipse(d, (32, 28 + bob, 96, 110 + bob), hx("#ef4444"))
        shade_ellipse(d, (46, 54 + bob, 82, 106 + bob), hx("#fbbf24"))
        for y in range(64, 102, 10):
            d.line((48, y + bob, 80, y + bob), fill=hx("#b45309"), width=2)
        # Swept gold dragon horns
        d.polygon([(38, 36 + bob), (26, 8 + bob), (50, 26 + bob)], fill=hx("#facc15"))
        d.polygon([(90, 36 + bob), (102, 8 + bob), (78, 26 + bob)], fill=hx("#facc15"))
        # Fierce slanted eyes
        d.ellipse((43, 40 + bob, 59, 54 + bob), fill=INK)
        d.ellipse((69, 40 + bob, 85, 54 + bob), fill=INK)
        d.ellipse((48, 44 + bob, 54, 50 + bob), fill=hx("#fef08a"))
        d.ellipse((74, 44 + bob, 80, 50 + bob), fill=hx("#fef08a"))
        if charge:
            d.polygon([(48, 60 + bob), (80, 60 + bob), (64, 92 + bob)], fill=hx("#f97316"))
            d.polygon([(54, 62 + bob), (74, 62 + bob), (64, 82 + bob)], fill=hx("#fef08a"))
    else:
        # chrono_star_emperor inside golden astrolabe ring + star burst cape
        d.ellipse((12, 12 + bob, 116, 116 + bob), outline=hx("#fde047"), width=7)
        if charge:
            draw_star(d, 64, 64 + bob, 58, 38, hx("#a855f7"))
        d.polygon([(32, 46 + bob), (96, 46 + bob), (110, 114 + bob), (18, 114 + bob)], fill=hx("#312e81"))
        d.line((22, 108 + bob, 106, 108 + bob), fill=hx("#fde047"), width=3)
        shade_ellipse(d, (40, 24 + bob, 88, 76 + bob), hx("#1e1b4b"))
        d.polygon([(42, 30 + bob), (48, 8 + bob), (64, 22 + bob), (80, 8 + bob), (86, 30 + bob)], fill=hx("#facc15"))
        draw_star(d, 54, 50 + bob, 6.5, 3, hx("#fde047"))
        draw_star(d, 74, 50 + bob, 6.5, 3, hx("#fde047"))
        draw_star(d, 64, 84 + bob, 10, 4.5, hx("#38bdf8"))
        draw_star(d, 38, 88 + bob, 4, 2, hx("#fef08a"))
        draw_star(d, 90, 92 + bob, 4, 2, hx("#c084fc"))

    return apply_ink_outline(img, thickness=2)


def generate_bosses() -> None:
    boss_ids = [
        "gale_mill_guardian", "mycelium_math_king", "sphinx_of_equations",
        "glacier_yeti", "caldera_drake", "chrono_star_emperor",
    ]
    for bid in boss_ids:
        sheet = Image.new("RGBA", (256, 128), (0, 0, 0, 0))
        sheet.alpha_composite(draw_boss_frame(bid, False), (0, 0))
        sheet.alpha_composite(draw_boss_frame(bid, True), (128, 0))
        save_png(sheet, OUT_ROOT / "bosses" / f"{bid}.png")


# ---------------------------------------------------------------------------
# 5. PROPS, ANSWER GATES, POWERUPS, COIN, SHIELD AURA
# ---------------------------------------------------------------------------

def generate_props() -> None:
    # Answer Gates (64x96 RGBA) — neutral / ok / wrong
    for variant, arch_c, trim_c, plaque_c in (
        ("neutral", hx("#d97706"), hx("#fef08a"), hx("#fefce8")),
        ("ok", hx("#16a34a"), hx("#86efac"), hx("#ecfdf5")),
        ("wrong", hx("#e11d48"), hx("#fda4af"), hx("#fff1f2")),
    ):
        g = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
        gd = ImageDraw.Draw(g)
        # Pillars
        shade_rect(gd, (4, 18, 16, 92), arch_c, 3)
        shade_rect(gd, (48, 18, 60, 92), arch_c, 3)
        # Arch top
        shade_rect(gd, (2, 8, 62, 26), arch_c, 6)
        gd.rectangle((8, 12, 56, 18), fill=trim_c)
        # Clean bright digit plaque
        shade_rect(gd, (8, 28, 56, 76), plaque_c, 6)
        gd.rounded_rectangle((10, 30, 54, 74), radius=5, outline=trim_c, width=2)
        if variant == "ok":
            draw_star(gd, 32, 14, 7, 3, hx("#ffffff"))
        elif variant == "wrong":
            gd.line((18, 14, 28, 24), fill=hx("#1e293b"), width=2)
            gd.line((44, 12, 36, 22), fill=hx("#1e293b"), width=2)
        else:
            gd.ellipse((28, 10, 36, 18), fill=hx("#38bdf8"))
        save_png(apply_ink_outline(g), OUT_ROOT / "props" / f"answer_gate_{variant}.png")

    # Powerup Sheet (224x32 = 7 frames of 32x32)
    # 0: shield_bubble, 1: turbo_star, 2: coin_magnet, 3: double_score, 4: slow_hourglass, 5: heart_fruit, 6: math_bomb
    ps = Image.new("RGBA", (224, 32), (0, 0, 0, 0))
    for i in range(7):
        f = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        fd = ImageDraw.Draw(f)
        if i == 0:  # shield_bubble
            shade_ellipse(fd, (4, 4, 28, 28), hx("#38bdf8"))
            fd.ellipse((9, 8, 16, 15), fill=hx("#e0f2fe"))
            fd.arc((6, 6, 26, 26), 190, 290, fill=hx("#ffffff"), width=2)
        elif i == 1:  # turbo_star
            draw_star(fd, 16, 16, 13, 6, hx("#facc15"))
            draw_star(fd, 16, 16, 7, 3, hx("#fef9c3"))
        elif i == 2:  # coin_magnet
            fd.arc((6, 6, 26, 26), 180, 360, fill=hx("#e879f9"), width=6)
            fd.rectangle((6, 16, 12, 26), fill=hx("#f43f5e"))
            fd.rectangle((20, 16, 26, 26), fill=hx("#38bdf8"))
            fd.rectangle((6, 23, 12, 26), fill=hx("#f8fafc"))
            fd.rectangle((20, 23, 26, 26), fill=hx("#f8fafc"))
        elif i == 3:  # double_score
            shade_ellipse(fd, (3, 3, 29, 29), hx("#fb923c"))
            fd.ellipse((6, 6, 26, 26), fill=hx("#fef08a"))
            # Tiny pixel "2x"
            fd.rectangle((10, 11, 15, 13), fill=INK)
            fd.rectangle((13, 13, 15, 16), fill=INK)
            fd.rectangle((10, 16, 15, 18), fill=INK)
            fd.rectangle((10, 18, 12, 21), fill=INK)
            fd.rectangle((10, 20, 15, 22), fill=INK)
            fd.line((18, 13, 23, 21), fill=INK, width=2)
            fd.line((23, 13, 18, 21), fill=INK, width=2)
        elif i == 4:  # slow_hourglass
            shade_rect(fd, (6, 4, 26, 8), hx("#b45309"), 1)
            shade_rect(fd, (6, 24, 26, 28), hx("#b45309"), 1)
            fd.polygon([(8, 8), (24, 8), (16, 16)], fill=hx("#2dd4bf"))
            fd.polygon([(8, 24), (24, 24), (16, 16)], fill=hx("#67e8f9"))
            fd.polygon([(12, 24), (20, 24), (16, 18)], fill=hx("#fde047"))
        elif i == 5:  # heart_fruit
            fd.ellipse((5, 8, 17, 20), fill=hx("#f43f5e"))
            fd.ellipse((15, 8, 27, 20), fill=hx("#f43f5e"))
            fd.polygon([(6, 15), (26, 15), (16, 27)], fill=hx("#f43f5e"))
            fd.ellipse((9, 10, 13, 14), fill=hx("#fecdd3"))
            fd.polygon([(15, 8), (20, 3), (23, 7)], fill=hx("#4ade80"))
        elif i == 6:  # math_bomb
            shade_ellipse(fd, (5, 9, 25, 29), hx("#1e293b"))
            fd.rectangle((13, 5, 19, 10), fill=hx("#475569"))
            fd.line((16, 5, 22, 2), fill=hx("#f97316"), width=2)
            draw_star(fd, 24, 5, 4, 1.5, hx("#fde047"))
            fd.ellipse((9, 13, 14, 18), fill=hx("#64748b"))
        ps.alpha_composite(apply_ink_outline(f), (i * 32, 0))
    save_png(ps, OUT_ROOT / "props" / "powerup_sheet.png")

    # Coin Sheet (96x24 = 4 spinning frames of 24x24)
    cs = Image.new("RGBA", (96, 24), (0, 0, 0, 0))
    widths = (16, 11, 5, 11)
    for i, cw in enumerate(widths):
        f = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
        fd = ImageDraw.Draw(f)
        x0 = 12 - cw // 2
        x1 = 12 + cw // 2
        shade_ellipse(fd, (x0, 3, x1, 21), hx("#facc15"))
        if cw >= 10:
            fd.ellipse((x0 + 2, 6, x1 - 2, 18), fill=hx("#fde047"))
            draw_star(fd, 12, 12, 4, 1.5, hx("#d97706"))
        else:
            fd.line((12, 5, 12, 19), fill=hx("#fef9c3"), width=1)
        cs.alpha_composite(apply_ink_outline(f), (i * 24, 0))
    save_png(cs, OUT_ROOT / "props" / "coin_sheet.png")

    # Shield Aura (64x64 RGBA translucent cyan energy ring)
    sa = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    sad = ImageDraw.Draw(sa)
    sad.ellipse((4, 4, 60, 60), fill=(56, 189, 248, 42), outline=(125, 211, 252, 220), width=3)
    sad.ellipse((9, 9, 55, 55), outline=(224, 242, 254, 130), width=1)
    sad.arc((10, 10, 54, 54), 195, 265, fill=(255, 255, 255, 225), width=2)
    save_png(sa, OUT_ROOT / "props" / "shield_aura.png")


def main() -> None:
    generate_heroes()
    generate_biomes()
    generate_obstacles()
    generate_bosses()
    generate_props()
    print(f"Generated Hi-bit assets under {OUT_ROOT}")


if __name__ == "__main__":
    main()
