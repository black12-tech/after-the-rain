"""Offline, periodic material textures for road.js. Run with NumPy, SciPy and Pillow."""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom
from scipy.spatial import cKDTree

OUT = Path(__file__).resolve().parents[1] / 'textures'
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(24174)
N = 1536


def field(size):
    grid = rng.normal(size=(size, size)).astype('float32')
    return zoom(grid, N / size, order=1, grid_mode=True, mode='grid-wrap')


def norm(grid):
    return (grid - grid.mean()) / grid.std()


def pack(name, *bands):
    image = np.stack(bands, axis=-1)
    image = (image * 255).clip(0, 255).astype('uint8')
    Image.fromarray(image).save(OUT / name, quality=91, optimize=False, subsampling=0)


def crack(layer, origin, theta, width, count):
    for _ in range(count):
        end = (origin[0] + rng.uniform(5, 15) * math.cos(theta),
               origin[1] + rng.uniform(5, 15) * math.sin(theta))
        for x in (-N, 0, N):
            for y in (-N, 0, N):
                layer.line((origin[0]+x, origin[1]+y, end[0]+x, end[1]+y),
                           fill=rng.integers(120, 256).item(), width=max(1, round(width)))
        if width > 1.6 and rng.random() < .19:
            crack(layer, end, theta + rng.choice([-1, 1]) * .97, width * .6, rng.integers(5, 24))
        width *= .992
        origin = end
        theta += rng.normal() * .41


cracks = Image.new('L', (N, N))
for _ in range(16):
    crack(ImageDraw.Draw(cracks), rng.uniform(0, N, 2),
          rng.random() * 6.28, rng.uniform(1.4, 3.3), rng.integers(20, 75))
fracture = np.asarray(cracks, dtype='float32') / 255
fracture += gaussian_filter(fracture, 1.8, mode='wrap')
grit = field(N)
aggregate = norm(field(670) + .54 * field(340))
dirty = norm(field(7) + .84 * field(23) + .74 * field(95))
stones = np.tanh(aggregate * 1.36 + .25 * grit)
height = .6 * stones + .23 * grit - fracture + dirty * .25
albedo = (.47 + .11 * stones + .08 * grit + .085 * np.maximum(aggregate - 1., 0)
          + .035 * dirty - .44 * fracture)
nx = np.roll(height, 1, 1) - np.roll(height, -1, 1)
nz = np.roll(height, -1, 0) - np.roll(height, 1, 0)
pack('asphalt.jpg', .5 + nx * .21, .5 + nz * .21, albedo)

N = 768
basins = norm(field(5) + .8 * field(12) + .46 * field(26) + .28 * field(55)
              + .17 * field(120) + .1 * field(250) + .065 * field(500))
ruts = norm(field(18) + .82 * field(42) + .67 * field(120) + .4 * field(300))
wear = norm(field(4) + field(15) + field(66) + .9 * field(135) + field(440))
# Fatigue cracks form on random, weathered portions of the slab. Distort
# the cracked cells on several scales so they do not resemble pavers.
cells = cKDTree(rng.uniform(0, N, (1320, 2)), boxsize=N)
y, x = np.mgrid[:N, :N].astype('float32')
for axis in (x, y):
    axis += field(28) * 5 + field(73) * 2.3 + field(187) * .86 + field(550) * .43
dist = cells.query(np.stack((x, y), axis=2), k=2)[0]
fatigue = np.exp(-.48 * ((dist[:, :, 1] - dist[:, :, 0]) ** 2))
pack('basins.jpg', .5 + .17 * basins, .5 + .17 * ruts, .57 + .115 * wear - .48 * fatigue)
