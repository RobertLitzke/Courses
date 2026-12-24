# Makes src/data/earth.webp, the ground of the breathing globe (figures/breath-earth.ts), from Geology's relief of the world:
#   python3 courses/ecology/tools/earth.py
# Three gray maps one above another, each 1024 by 512, plate carree from 180 west: the shore (128 is the waterline),
# the height of the land (0 to 6000 m, square root), and how wet it is (0 desert, 1 forest).
# The heights are Terrain Tiles on AWS (public domain sources). The wet and dry places and the large lakes are set by hand below.
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

here = os.path.dirname(os.path.abspath(__file__))
maps = os.path.join(here, '../../geology/public/maps/globe')
W, H = 1024, 512
meta = json.load(open(maps + '.json'))
a = np.asarray(Image.open(maps + '.png').convert('RGB')).astype(np.float64)
z = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

lon = -180 + (np.arange(W) + .5) * 360 / W
lat = 90 - (np.arange(H) + .5) * 180 / H
w0, s0, e0, n0 = meta['bounds']
merc = lambda d: np.log(np.tan(np.pi / 4 + np.radians(np.clip(d, -84.9, 84.9)) / 2))
x = np.clip((lon - w0) / (e0 - w0) * meta['width'] - .5, 0, meta['width'] - 1.001)
y = np.clip((merc(n0) - merc(lat)) / (merc(n0) - merc(s0)) * meta['height'] - .5, 0, meta['height'] - 1.001)

def sample(f):
    xi, yi = x.astype(int), y.astype(int)
    fx, fy = (x - xi)[None, :], (y - yi)[:, None]
    g = lambda dy, dx: f[(yi + dy)[:, None], (xi + dx)[None, :]]
    return (g(0, 0) * (1 - fx) + g(0, 1) * fx) * (1 - fy) + (g(1, 0) * (1 - fx) + g(1, 1) * fx) * fy

shore = sample(np.clip(z, -70, 70)) / 70
LON, LAT = np.meshgrid(lon, lat)
shore = np.where(LAT < -84, 1, shore)
high = np.clip(sample(np.maximum(z, 0)), 0, 6000)

# Lakes too high above the sea to show as water: a line down the middle, and a width in degrees.
LAKES = [
    ([(-91.5, 46.9), (-88.5, 47.6), (-85.2, 47.0)], 1.5), ([(-87.4, 41.9), (-87.0, 44.0), (-85.6, 45.7)], 1.3), ([(-84, 45.9), (-82.3, 44.8), (-81.9, 43.5)], 1.5),
    ([(-83, 41.7), (-79.4, 42.7)], .8), ([(-79.4, 43.5), (-76.6, 43.7)], .7), ([(-97, 50.6), (-98.3, 53.4)], .9), ([(-124, 65.6), (-119, 66.2)], 1.3),
    ([(-116.5, 61.1), (-110.5, 62.6)], .9), ([(-111, 59.1), (-106, 59.4)], .5), ([(32, -.2), (33.8, -1.6)], 2), ([(29.4, -4), (31, -8.4)], .5), ([(34.4, -10.4), (34.9, -14)], .5),
    ([(104, 51.6), (107.5, 53), (109.7, 55.6)], .6), ([(30.8, 60.6), (32, 61.2)], 1), ([(35, 61.4), (35.8, 62.2)], .7), ([(59.5, 45), (60, 46.3)], 1),
]
big = 4
lakes = Image.new('L', (W * big, H * big), 0)
d = ImageDraw.Draw(lakes)
P = lambda p: ((p[0] + 180) / 360 * W * big, (90 - p[1]) / 180 * H * big)
for line, wide in LAKES:
    r = 1.25 * wide / 360 * W * big / 2
    d.line([P(p) for p in line], fill=255, width=int(2 * r), joint='curve')
    for p in line:
        (u, v) = P(p)
        d.ellipse([u - r, v - r, u + r, v + r], fill=255)
lakes = np.asarray(lakes.filter(ImageFilter.GaussianBlur(big * .8)).resize((W, H), Image.LANCZOS)).astype(float) / 255
shore = np.minimum(shore, 1 - 2 * np.clip(lakes * 1.15, 0, 1))

# Dry places: middle, half widths in degrees, tilt, how dry.
DRY = [
    (0, 23, 19, 8.5, 0, 1), (23, 23, 15, 8, 0, 1), (46, 23, 11, 8, -.4, 1), (57, 31, 9, 6, 0, .9), (60, 42, 13, 6, 0, .85), (70, 27, 4, 4, 0, .7), (84, 39.5, 9, 3.5, 0, 1), (105, 42.5, 12, 4.5, .15, .95),
    (88, 33.5, 12, 4, 0, .7), (75, 48, 12, 3, 0, .5), (134, -25, 13, 7.5, 0, .85), (121, -25, 8, 6, 0, .75), (20, -23, 6, 6, 0, .75), (15, -23, 2.5, 8, 0, .9), (48, 6, 5, 6, .5, .75), (-70, -23, 2.5, 8, 0, 1), (-69, -44, 4, 8, 0, .7),
    (-111, 34, 7, 5, .3, .7), (-116, 40, 5, 4.5, 0, .6), (-103, 28, 4, 5, 0, .7), (-103, 39, 5, 9, 0, .42), (-113, 28, 2.5, 5, .5, .8), (-41, -9, 4, 5, 0, .45), (36, -2, 5, 6, 0, .4), (0, 13.5, 24, 3, 0, .5), (30, 13, 12, 4, 0, .5), (75, 18, 4, 7, 0, .4), (20, -14, 14, 7, 0, .3), (-50, -14, 9, 7, 0, .25), (143, -28, 6, 7, 0, .5), (65, 34, 6, 4, 0, .6),
]
wet = np.ones((H, W))
for (cx, cy, rx, ry, tilt, dry) in DRY:
    u, v = (LON - cx) * np.cos(np.radians(cy)), LAT - cy
    rx *= np.cos(np.radians(cy))
    q = np.sqrt(((u * np.cos(tilt) + v * np.sin(tilt)) / rx) ** 2 + ((-u * np.sin(tilt) + v * np.cos(tilt)) / ry) ** 2)
    wet = np.minimum(wet, 1 - dry * np.clip((1.32 - q) / .62, 0, 1) ** .8)
wet = np.asarray(Image.fromarray((wet * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))).astype(float) / 255

land = np.asarray(Image.fromarray(((shore > -.6) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
panels = [np.clip(shore, -1, 1) * 112 + 128, np.sqrt(high / 6000) * 255, wet * 255 * land + 200 * (1 - land)]
out = np.vstack(panels).clip(0, 255).astype(np.uint8)
to = os.path.join(here, '../src/data/earth.webp')
Image.fromarray(out).convert('RGB').save(to, quality=62, method=6)
print(os.path.getsize(to), 'bytes')
