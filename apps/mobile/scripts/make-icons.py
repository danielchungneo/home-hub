"""Draw the Home Hub app icon, splash mark and favicon from vectors.

The mark is the house outline + three family dots from assets/home-hub-logo.png,
without the paper tag or brass pin. Run from apps/mobile:

    python scripts/make-icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"

PLASTER = (0xE5, 0xE3, 0xDE, 255)
INK = (0x2E, 0x2A, 0x25, 255)
DOTS = [(0x6F, 0x7A, 0x4A, 255), (0xA6, 0x62, 0x3F, 255), (0xBF, 0x8A, 0x30, 255)]

# Geometry in the source logo's 655px space; bounding box of the stroked mark.
ROOF = [(180, 325), (325, 205), (470, 325)]
# Walls start on the roof centerline; their square ends sit inside the roof stroke.
WALLS = [(212, 298), (212, 452), (445, 452), (445, 298)]
DOT_CENTERS = [(282, 407), (327, 407), (372, 407)]
DOT_R = 16
STROKE = 23
BOX = (180 - STROKE / 2, 205 - STROKE / 2, 470 + STROKE / 2, 452 + STROKE / 2)

SS = 4  # supersample for smooth edges


def draw_mark(draw: ImageDraw.ImageDraw, cx: float, cy: float, width: float) -> None:
    x0, y0, x1, y1 = BOX
    scale = width / (x1 - x0)
    ox = cx - (x0 + x1) / 2 * scale
    oy = cy - (y0 + y1) / 2 * scale

    def pt(p):
        return (ox + p[0] * scale, oy + p[1] * scale)

    stroke = STROKE * scale
    r = stroke / 2

    def dot(p):
        x, y = pt(p)
        draw.ellipse((x - r, y - r, x + r, y + r), fill=INK)

    # Segment by segment with round caps at every vertex gives round joins and ends.
    for line in (ROOF, WALLS):
        for a, b in zip(line, line[1:]):
            draw.line([pt(a), pt(b)], fill=INK, width=round(stroke))
    for p in (ROOF[0], ROOF[1], ROOF[2], WALLS[1], WALLS[2]):
        dot(p)
    for (x, y), color in zip(DOT_CENTERS, DOTS):
        x, y = pt((x, y))
        r = DOT_R * scale
        draw.ellipse((x - r, y - r, x + r, y + r), fill=color)


def canvas(size: int, bg):
    img = Image.new("RGBA", (size * SS, size * SS), bg)
    return img, ImageDraw.Draw(img)


def save(img: Image.Image, size: int, name: str) -> None:
    img.resize((size, size), Image.LANCZOS).save(OUT / name)
    print("wrote", name)


def icon() -> None:
    size = 1024
    img, d = canvas(size, PLASTER)
    # ~12% safe margin each side → mark ~62% of the tile so the roof breathes.
    draw_mark(d, size * SS / 2, size * SS * 0.5, size * SS * 0.62)
    save(img.convert("RGB"), size, "icon.png")


def adaptive() -> None:
    size = 1024
    img, d = canvas(size, (0, 0, 0, 0))
    # Android masks to ~66% safe zone.
    draw_mark(d, size * SS / 2, size * SS / 2, size * SS * 0.5)
    save(img, size, "android-icon-foreground.png")

    mono, md = canvas(size, (0, 0, 0, 0))
    draw_mark(md, size * SS / 2, size * SS / 2, size * SS * 0.5)
    alpha = mono.getchannel("A")
    white = Image.new("RGBA", mono.size, (255, 255, 255, 255))
    white.putalpha(alpha)
    save(white, size, "android-icon-monochrome.png")

    bg = Image.new("RGB", (size, size), PLASTER[:3])
    bg.save(OUT / "android-icon-background.png")
    print("wrote android-icon-background.png")


def splash() -> None:
    size = 1024
    img, d = canvas(size, (0, 0, 0, 0))
    draw_mark(d, size * SS / 2, size * SS * 0.40, size * SS * 0.62)
    font_path = next(
        (ROOT / "node_modules" / "@expo-google-fonts" / "newsreader").rglob("Newsreader_400Regular.ttf")
    )
    font = ImageFont.truetype(str(font_path), size=int(150 * SS))
    text = "Home Hub"
    w = d.textlength(text, font=font)
    d.text(((size * SS - w) / 2, size * SS * 0.72), text, font=font, fill=INK)
    save(img, size, "splash-icon.png")


def favicon() -> None:
    size = 196
    img, d = canvas(size, PLASTER)
    draw_mark(d, size * SS / 2, size * SS / 2, size * SS * 0.78)
    save(img.convert("RGB"), size, "favicon.png")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    icon()
    adaptive()
    splash()
    favicon()
