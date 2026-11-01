"""Generate the simple ink and mustard RepCut mark used by iOS and splash."""
from pathlib import Path
from PIL import Image, ImageDraw
import math
import struct
import wave

ROOT = Path(__file__).resolve().parents[1] / "assets" / "repcut"
ROOT.mkdir(parents=True, exist_ok=True)
INK = "#202120"
MUSTARD = "#F4C84D"
CANVAS = "#F5F1EA"


def mark(image: Image.Image, rect: tuple[int, int, int, int], shadow: bool) -> None:
    draw = ImageDraw.Draw(image)
    x0, y0, x1, y1 = rect
    unit = (x1 - x0) / 684
    offset = int(23 * unit)
    radius = int(140 * unit)
    outline = max(4, int(18 * unit))
    if shadow:
        draw.rounded_rectangle((x0 + offset, y0 + offset, x1 + offset, y1 + offset), radius=radius, fill=INK)
    draw.rounded_rectangle(rect, radius=radius, fill=MUSTARD, outline=INK, width=outline)

    cy = int((y0 + y1) / 2)
    cx = int((x0 + x1) / 2)
    stroke = max(8, int(22 * unit))
    draw.line((cx - int(150 * unit), cy, cx + int(150 * unit), cy), fill=INK, width=stroke)
    for side in (-1, 1):
        near = cx + side * int(143 * unit)
        far = cx + side * int(213 * unit)
        left, right = sorted((near, far))
        draw.rounded_rectangle((left, cy - int(123 * unit), right, cy + int(123 * unit)), radius=int(17 * unit), fill=MUSTARD, outline=INK, width=stroke)
        cap = cx + side * int(242 * unit)
        left, right = sorted((far, cap))
        draw.rounded_rectangle((left, cy - int(82 * unit), right, cy + int(82 * unit)), radius=int(10 * unit), fill=MUSTARD, outline=INK, width=max(6, int(15 * unit)))


icon = Image.new("RGB", (1024, 1024), CANVAS)
mark(icon, (160, 155, 844, 839), shadow=True)
icon.save(ROOT / "icon.png")

splash = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
mark(splash, (86, 80, 426, 420), shadow=True)
splash.save(ROOT / "splash.png")

with wave.open(str(ROOT / "rest-done.wav"), "wb") as sound:
    sound.setnchannels(1)
    sound.setsampwidth(2)
    sound.setframerate(44100)
    frames = []
    for i in range(int(44100 * 0.32)):
        t = i / 44100
        fade = min(1.0, t / 0.018) * max(0.0, 1.0 - t / 0.32)
        value = int(10000 * fade * math.sin(2 * math.pi * 880 * t))
        frames.append(struct.pack("<h", value))
    sound.writeframes(b"".join(frames))
