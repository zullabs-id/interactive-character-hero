"""Generate the demo character frames (public/frames/f_###.webp).

The real thing uses frames extracted from an AI-generated or filmed video
(see docs/VIDEO_GUIDE.md). This script only draws a simple placeholder
character so the template runs out of the box, with no real person in it.

    pip install pillow
    python scripts/make_demo_frames.py

Timeline (15 fps, 150 frames) - must match src/hero/frames.ts:
    0-29    idle: typing on the laptop (played back and forth)
    30-55   looks to the left of the screen (peak 40), back to typing
    56-81   looks to the right of the screen (peak 66), back to typing
    82-149  greeting: looks at the viewer, smiles, waves, points down
"""

import math
import os
from PIL import Image, ImageDraw

W, H = 1280, 720
SS = 2  # supersampling for smooth edges
K = 1.0  # character scale around the bottom centre
DY = 30  # push the character down so the laptop runs off the bottom edge
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "frames")

BG = (253, 251, 246)
SKIN = (233, 190, 150)
SKIN_D = (214, 168, 128)
HAIR = (58, 44, 36)
SWEATER = (40, 40, 46)
SWEATER_L = (58, 58, 66)
LAPTOP = (196, 198, 204)
LAPTOP_D = (160, 163, 170)
INK = (40, 30, 26)
CHEEK = (236, 150, 130)


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def ramp(i, a, b):
    """0 before a, 1 after b, eased in between."""
    return ease((i - a) / max(1, b - a))


def state(i: int) -> dict:
    """Pose parameters for frame i."""
    s = dict(turn=0.0, look_down=1.0, smile=0.25, wave=0.0, point=0.0, typing=0.0, blink=False)
    if i < 30:  # idle typing
        s["typing"] = 1.0
    elif i < 56:  # left
        k = ramp(i, 30, 40) * (1 - ramp(i, 47, 55))
        s.update(turn=-k, look_down=1 - k, typing=1 - k, smile=0.25 + 0.2 * k)
    elif i < 82:  # right
        k = ramp(i, 56, 66) * (1 - ramp(i, 73, 81))
        s.update(turn=k, look_down=1 - k, typing=1 - k, smile=0.25 + 0.2 * k)
    else:  # greet
        look = ramp(i, 82, 90)
        s.update(look_down=1 - look, typing=1 - look, smile=0.25 + 0.75 * ramp(i, 86, 96))
        s["wave"] = ramp(i, 96, 104) * (1 - ramp(i, 124, 130))
        s["point"] = ramp(i, 128, 136)
        s["blink"] = i in (92, 93)
    if i in (14, 15):
        s["blink"] = True
    return s


def draw_frame(i: int) -> Image.Image:
    p = state(i)
    im = Image.new("RGB", (W * SS, H * SS), BG)
    d = ImageDraw.Draw(im)

    def S(*v):
        out = []
        for n, x in enumerate(v):
            out.append(((x - 640) * K + 640) * SS if n % 2 == 0 else ((x - 720) * K + 720 + DY) * SS)
        return out

    cx = 640
    turn = p["turn"]

    # --- body ---
    d.rounded_rectangle(S(470, 430, 810, 760), radius=int(120 * SS * K), fill=SWEATER)
    d.ellipse(S(600, 405, 680, 450), fill=SWEATER_L)  # collar
    d.rectangle(S(618, 380, 662, 428), fill=SKIN_D)  # neck

    # --- arms / hands on the keyboard ---
    tw = p["typing"]
    bob_l = math.sin(i * 1.3) * 6 * tw
    bob_r = math.sin(i * 1.3 + 1.7) * 6 * tw
    hand_y = 585 + 40 * (1 - tw)
    d.line(S(500, 520, 555, hand_y + bob_l), fill=SWEATER, width=int(46 * SS * K))
    d.ellipse(S(535, hand_y - 22 + bob_l, 579, hand_y + 22 + bob_l), fill=SKIN)

    if p["wave"] > 0 or p["point"] > 0:
        if p["point"] > 0:  # right hand points down toward the page
            k = p["point"]
            hx, hy = 790 + 30 * k, 600 + 40 * k
            d.line(S(780, 520, hx, hy), fill=SWEATER, width=int(46 * SS * K))
            d.ellipse(S(hx - 24, hy - 24, hx + 24, hy + 24), fill=SKIN)
            d.line(S(hx, hy + 10, hx + 4, hy + 50 * k), fill=SKIN, width=int(14 * SS * K))
        else:  # right hand raised and waving
            k = p["wave"]
            ang = math.sin(i * 0.9) * 0.35 * k
            ex, ey = 800, 470
            hx = ex + 70 * k + math.sin(ang) * 60
            hy = 585 - 230 * k
            d.line(S(780, 520, ex + 30 * k, ey), fill=SWEATER, width=int(46 * SS * K))
            d.line(S(ex + 30 * k, ey, hx, hy), fill=SWEATER, width=int(40 * SS * K))
            d.ellipse(S(hx - 30, hy - 34, hx + 30, hy + 30), fill=SKIN)
            for f in range(4):
                fx = hx - 21 + f * 14 + math.sin(ang) * 6
                d.line(S(fx, hy - 28, fx + math.sin(ang) * 10, hy - 56), fill=SKIN, width=int(11 * SS * K))
    else:
        d.line(S(780, 520, 725, hand_y + bob_r), fill=SWEATER, width=int(46 * SS * K))
        d.ellipse(S(701, hand_y - 22 + bob_r, 745, hand_y + 22 + bob_r), fill=SKIN)

    # --- head (features shift with the turn) ---
    hx0 = cx + turn * 14
    d.ellipse(S(hx0 - 112, 150, hx0 + 112, 395), fill=SKIN)
    head_mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(head_mask).ellipse(S(hx0 - 112, 150, hx0 + 112, 395), fill=255)
    # ears: the far ear hides as the head turns
    for side in (-1, 1):
        vis = 1 - max(0.0, side * -turn) * 0.9
        ex = hx0 + side * (108 - 6 * (1 - vis))
        d.ellipse(S(ex - 18 * vis, 255, ex + 18 * vis, 310), fill=SKIN_D)
    # hair: top cap plus the back of the head showing as it turns, clipped to the head
    hair = Image.new("L", im.size, 0)
    hd = ImageDraw.Draw(hair)
    hd.ellipse(S(hx0 - 140 + turn * 20, 110, hx0 + 140 + turn * 20, 232), fill=255)
    if abs(turn) > 0.01:  # back of the head comes into view on the side facing away
        back = hx0 - math.copysign(215 - 120 * abs(turn), turn)
        hd.ellipse(S(back - 95, 120, back + 95, 360), fill=255)
    cut = Image.new("L", im.size, 0)
    cut.paste(hair, (0, 0), head_mask)
    im.paste(Image.new("RGB", im.size, HAIR), (0, 0), cut)
    d = ImageDraw.Draw(im)

    fx = hx0 + turn * 62  # face centre
    look_y = 10 * p["look_down"]
    # eyes
    for side in (-1, 1):
        squash = 1 - 0.25 * abs(turn) * (1 if side * turn < 0 else 0)
        ex = fx + side * 44 * (1 - 0.15 * abs(turn))
        ey = 272
        if p["blink"]:
            d.line(S(ex - 15, ey + 2, ex + 15, ey + 2), fill=INK, width=int(4 * SS * K))
        else:
            d.ellipse(S(ex - 15 * squash, ey - 17, ex + 15 * squash, ey + 17), fill=(255, 255, 255))
            px = ex + turn * 7
            d.ellipse(S(px - 8, ey - 8 + look_y, px + 8, ey + 8 + look_y), fill=INK)
        # brows
        lift = 6 * p["smile"]
        d.line(S(ex - 18, ey - 30 - lift, ex + 18, ey - 33 - lift), fill=HAIR, width=int(6 * SS * K))
    # nose
    d.line(S(fx + turn * 10, 290, fx + turn * 22, 318), fill=SKIN_D, width=int(5 * SS * K))
    # cheeks
    if p["smile"] > 0.5:
        a = int(90 * (p["smile"] - 0.5) * 2)
        for side in (-1, 1):
            cxk = fx + side * 70
            ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(ov).ellipse(S(cxk - 18, 318, cxk + 18, 336), fill=CHEEK + (a,))
            im.paste(ov, (0, 0), ov)
            d = ImageDraw.Draw(im)
    # mouth
    sm = p["smile"]
    mw = 26 + 16 * sm
    d.arc(S(fx - mw, 318 - 10 * sm, fx + mw, 340 + 18 * sm), start=15, end=165, fill=INK, width=int(5 * SS * K))

    # --- laptop (back faces the viewer) ---
    d.polygon(S(470, 720, 810, 720, 790, 540, 490, 540), fill=LAPTOP)
    d.rectangle(S(470, 706, 810, 720), fill=LAPTOP_D)
    d.ellipse(S(628, 615, 652, 639), fill=(225, 227, 232))

    return im.resize((W, H), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    for i in range(150):
        draw_frame(i).save(os.path.join(OUT, f"f_{i:03d}.webp"), quality=78)
    print("wrote 150 frames to", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
