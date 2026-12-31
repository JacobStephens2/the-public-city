"""Draws the app icons from the four-circle mark the website already uses.

Needs Pillow. The results are committed, so a build never runs this.
Run again only if the mark in ../../index.html changes.
"""
import io
import struct
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).parent
SCALE = 4  # draw large, then shrink, for smooth edges


def mark(size: int, margin: float) -> Image.Image:
    """The mark on its dark tile, with `margin` (a share of the size) left clear around it."""
    big = size * SCALE
    unit = big * (1 - 2 * margin) / 36
    at = big * margin
    out = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    tile = [at, at, big - at, big - at]
    ImageDraw.Draw(out).rounded_rectangle(tile, radius=8 * unit, fill="#1e1a15")
    for x, y, color, alpha in [(14, 14, "#468567", 0.88), (22, 14, "#c9543b", 0.86), (14, 22, "#598ba6", 0.86), (22, 22, "#d4a046", 0.88)]:
        layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        fill = tuple(int(color[i : i + 2], 16) for i in (1, 3, 5)) + (round(alpha * 255),)
        cx, cy, r = at + x * unit, at + y * unit, 8 * unit
        ImageDraw.Draw(layer).ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill)
        out = Image.alpha_composite(out, layer)
    c, r = big / 2, 4.2 * unit
    ImageDraw.Draw(out).ellipse([c - r, c - r, c + r, c + r], fill="#faf6ed", outline="#1e1a15", width=round(1.3 * unit))
    return out.resize((size, size), Image.LANCZOS)


def png(image: Image.Image) -> bytes:
    data = io.BytesIO()
    image.save(data, "PNG", optimize=True)
    return data.getvalue()


(HERE / "icon.png").write_bytes(png(mark(512, 0)))

sizes = [16, 24, 32, 48, 64, 128, 256]
images = [png(mark(s, 0)) for s in sizes]
offset = 6 + 16 * len(sizes)
ico = struct.pack("<HHH", 0, 1, len(sizes))
for s, data in zip(sizes, images):
    ico += struct.pack("<BBBBHHII", s % 256, s % 256, 0, 0, 1, 32, len(data), offset)
    offset += len(data)
(HERE / "icon.ico").write_bytes(ico + b"".join(images))

# Apple asks for about a tenth of clear space around the tile.
chunks = b""
for kind, s in [(b"ic11", 32), (b"ic12", 64), (b"ic07", 128), (b"ic13", 256), (b"ic08", 256), (b"ic14", 512), (b"ic09", 512), (b"ic10", 1024)]:
    data = png(mark(s, 0.1))
    chunks += kind + struct.pack(">I", len(data) + 8) + data
(HERE / "icon.icns").write_bytes(b"icns" + struct.pack(">I", len(chunks) + 8) + chunks)
