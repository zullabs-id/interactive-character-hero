"""Contact sheet of all frames with their index, to pick the numbers for src/hero/frames.ts.

    pip install pillow
    python scripts/contact_sheet.py            # -> contact_sheet.png
    python scripts/contact_sheet.py 20 160     # 20 columns, 160 px wide thumbnails
"""
import glob
import os
import sys
from PIL import Image, ImageDraw

cols = int(sys.argv[1]) if len(sys.argv) > 1 else 15
tw = int(sys.argv[2]) if len(sys.argv) > 2 else 192
root = os.path.join(os.path.dirname(__file__), "..")
files = sorted(glob.glob(os.path.join(root, "public", "frames", "f_*.webp")))
if not files:
    sys.exit("no frames in public/frames")
w0, h0 = Image.open(files[0]).size
th = round(tw * h0 / w0)
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th), "white")
draw = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    x, y = (i % cols) * tw, (i // cols) * th
    sheet.paste(Image.open(f).convert("RGB").resize((tw, th)), (x, y))
    draw.rectangle((x, y, x + 34, y + 16), fill="white")
    draw.text((x + 3, y + 2), str(i), fill=(200, 0, 0))
out = os.path.join(root, "contact_sheet.png")
sheet.save(out)
print(f"{len(files)} frames -> {os.path.abspath(out)}")
