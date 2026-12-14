"""Normalize a generated, row-major sprite grid into fixed-size pet cells."""

import argparse
from pathlib import Path
from statistics import median

from PIL import Image, ImageChops, ImageFilter

CELL = 256
GROUND = 254
HEIGHT = 249
ALPHA = [0 if value < 12 else value for value in range(256)]
SOLID = [0 if value < 180 else 255 for value in range(256)]


def read_sprite(image, trim_halo=False):
    alpha = image.getchannel("A").point(ALPHA)
    solid = alpha.point(SOLID)
    if trim_halo:
        alpha = ImageChops.multiply(alpha, solid.filter(ImageFilter.MaxFilter(3)))
    image.putalpha(alpha)
    box = solid.getbbox()
    if box is None:
        raise ValueError("Empty sprite cell")
    _, top, _, bottom = box
    hip_row = top + round((bottom - top) * 0.69)
    hip = solid.crop((0, hip_row, image.width, hip_row + 1)).getbbox()
    center = (hip[0] + hip[2]) / 2 if hip else (box[0] + box[2]) / 2
    return image, center, bottom, bottom - top


def place_sprite(sprite, scale, fit_wide=False):
    image, center, bottom, _ = sprite
    box = image.getchannel("A").getbbox()
    crop = image.crop(box)
    crop = crop.resize(
        (round(crop.width * scale), round(crop.height * scale)), Image.Resampling.LANCZOS
    )
    x = round(CELL / 2 - (center - box[0]) * scale)
    y = GROUND - round((bottom - box[1]) * scale)
    if fit_wide and crop.width <= CELL:
        x = max(0, min(x, CELL - crop.width))
    if x < 0 or y < 0 or x + crop.width > CELL or y + crop.height > CELL:
        raise ValueError("Sprite exceeds the destination cell")
    frame = Image.new("RGBA", (CELL, CELL))
    frame.alpha_composite(crop, (x, y))
    return frame


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--columns", type=int, default=4)
    parser.add_argument("--rows", type=int, required=True)
    parser.add_argument("--height", type=int, default=HEIGHT, help="Target height of a standing sprite")
    parser.add_argument("--row-cuts", nargs="+", type=int, help="Source pixel coordinates of row boundaries")
    parser.add_argument("--reference-rows", type=int, help="Standing rows used to set the common scale")
    parser.add_argument("--trim-halo", action="store_true", help="Remove the diffuse alpha outside sprite outlines")
    parser.add_argument("--fit-wide", action="store_true", help="Allow wide poses to shift just enough to fit")
    parser.add_argument("--idle", type=Path, help="Use the original idle pose at selected indices")
    parser.add_argument("--idle-cell", type=int, help="Read idle from this index in a packed atlas")
    parser.add_argument("--idle-at", type=int, nargs="*", default=[])
    args = parser.parse_args()

    source = Image.open(args.source).convert("RGBA")
    xs = [round(i * source.width / args.columns) for i in range(args.columns + 1)]
    ys = args.row_cuts or [round(i * source.height / args.rows) for i in range(args.rows + 1)]
    if len(ys) != args.rows + 1 or ys[0] < 0 or ys[-1] > source.height or any(
        top >= bottom for top, bottom in zip(ys, ys[1:])
    ):
        parser.error("Row cuts must define every row, in increasing source pixel coordinates")
    reference_rows = args.reference_rows if args.reference_rows is not None else args.rows
    if not 1 <= reference_rows <= args.rows:
        parser.error("Reference rows must select at least one row within the grid")
    sprites = [
        read_sprite(source.crop((xs[col], ys[row], xs[col + 1], ys[row + 1])), args.trim_halo)
        for row in range(args.rows)
        for col in range(args.columns)
    ]
    scale = args.height / median(sprite[3] for sprite in sprites[:reference_rows * args.columns])
    frames = [place_sprite(sprite, scale, args.fit_wide) for sprite in sprites]
    if args.idle:
        idle = Image.open(args.idle).convert("RGBA")
        if args.idle_cell is None:
            idle.thumbnail((CELL, CELL), Image.Resampling.LANCZOS)
        else:
            row, col = divmod(args.idle_cell, idle.width // CELL)
            idle = idle.crop((col * CELL, row * CELL, (col + 1) * CELL, (row + 1) * CELL))
        for index in args.idle_at:
            frames[index] = idle

    atlas = Image.new("RGBA", (args.columns * CELL, args.rows * CELL))
    for index, frame in enumerate(frames):
        row, col = divmod(index, args.columns)
        atlas.alpha_composite(frame, (col * CELL, row * CELL))
    atlas.save(args.output, optimize=True)


if __name__ == "__main__":
    main()
